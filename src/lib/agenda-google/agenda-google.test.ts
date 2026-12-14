/**
 * Agenda da equipe no Google (14/12/2026). A agenda já era usada à mão com devolutivas
 * e formações que o sistema também tem; os riscos aqui são
 * apagar ou duplicar o trabalho da equipe, e errar o dia por causa do fuso do servidor.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Timestamp } from 'firebase/firestore';
import type { Formacao, ProjetoImplatancao } from '@/lib/types';
import { eventosDoSistema } from './eventos';
import { decodificar, decodificarCampos, exigirAdministrador, lerColecao } from './firestore-servidor';
import { corpoDoEvento, eventoDoGoogle, idDoEvento } from './google';
import { planejar } from './planejar';
import { sincronizar, type Agenda } from './sincronizar';
import type { EventoDoSistema, EventoNaAgenda } from './tipos';

const HOJE = '2026-12-14';
const em = (dia: string) => {
  const [a, m, d] = dia.split('-').map(Number);
  return Timestamp.fromDate(new Date(a, m - 1, d, 12));
};

const evento = (extra: Partial<EventoDoSistema> = {}): EventoDoSistema => ({
  chave: 'formacao:1',
  titulo: 'Devolutiva 2: Araçá',
  municipio: 'Araçá',
  inicio: '2026-12-16',
  fim: '2026-12-16',
  descricao: 'x',
  ...extra,
});

const naAgenda = (extra: Partial<EventoNaAgenda> = {}): EventoNaAgenda => ({
  id: 'a',
  chave: null,
  titulo: 'Reunião',
  descricao: 'x',
  inicio: '2026-12-16',
  fim: '2026-12-16',
  diaInteiro: true,
  ...extra,
});

test('agenda: não duplica o que a equipe já digitou no mesmo dia, sem ligar para acento', () => {
  const plano = planejar([evento()], [naAgenda({ titulo: 'Araca- Devolutiva material' })], HOJE);
  assert.equal(plano.criar.length, 0);
  assert.equal(plano.deFora[0].porCausaDe, 'Araca- Devolutiva material');
});

test('agenda: outro dia, outro município ou pedaço de palavra não bloqueiam a criação', () => {
  const casos = [
    naAgenda({ titulo: 'Araçá- Devolutiva', inicio: '2026-12-17', fim: '2026-12-17' }),
    naAgenda({ titulo: 'Vila Nova - Devolutiva' }),
    naAgenda({ titulo: 'Itaverde' }),
  ];
  for (const manual of casos) assert.equal(planejar([evento()], [manual], HOJE).criar.length, 1, manual.titulo);
  assert.equal(
    planejar([evento({ municipio: 'Ita' })], [naAgenda({ titulo: 'Itaverde' })], HOJE).criar.length,
    1
  );
});

test('agenda: evento da equipe nunca é alterado nem apagado', () => {
  const plano = planejar([evento()], [naAgenda({ inicio: '2027-01-10', fim: '2027-01-10' })], HOJE);
  assert.deepEqual([plano.atualizar, plano.apagar], [[], []]);
});

test('agenda: mudar a data altera o mesmo evento; sumir do sistema apaga só o que é futuro', () => {
  const meu = naAgenda({ chave: 'formacao:1', titulo: 'Devolutiva 2: Araçá' });
  const mudado = planejar([evento({ inicio: '2026-12-20', fim: '2026-12-20' })], [meu], HOJE);
  assert.deepEqual([mudado.criar.length, mudado.atualizar[0]?.id, mudado.apagar.length], [0, 'a', 0]);

  const antigo = naAgenda({ id: 'velho', chave: 'formacao:9', inicio: '2026-11-01', fim: '2026-11-01' });
  const some = planejar([evento({ chave: 'formacao:2', municipio: 'Ipê' })], [meu, antigo], HOJE);
  assert.deepEqual(some.apagar.map((e) => e.id), ['a']);
});

test('agenda: passado não é criado; nada mudou não grava; lista vazia não apaga tudo', () => {
  assert.equal(planejar([evento({ inicio: '2026-12-13', fim: '2026-12-13' })], [], HOJE).criar.length, 0);
  const igual = planejar([evento()], [naAgenda({ chave: 'formacao:1', titulo: 'Devolutiva 2: Araçá' })], HOJE);
  assert.deepEqual([igual.criar, igual.atualizar, igual.apagar], [[], [], []]);
  assert.equal(planejar([], [naAgenda({ chave: 'formacao:1' })], HOJE).apagar.length, 0);
});

test('agenda: simular não grava; falha de um evento não derruba os outros', async () => {
  const feitos: string[] = [];
  const agenda: Agenda = {
    listar: async () => [],
    criar: async (e) => {
      if (e.chave === 'formacao:1') throw new Error('limite');
      feitos.push(e.chave);
    },
    atualizar: async () => {},
    apagar: async () => {},
  };
  const janela = { hoje: HOJE, de: '2026-01-01', ate: '2027-12-31' };
  const desejados = [evento(), evento({ chave: 'formacao:2' })];

  const simulado = await sincronizar(agenda, desejados, janela, { simular: true });
  assert.deepEqual([simulado.criados.length, feitos.length], [2, 0]);

  const real = await sincronizar(agenda, desejados, janela, { simular: false });
  assert.deepEqual([real.criados.length, real.falhas.length, feitos], [1, 1, ['formacao:2']]);
});

test('agenda: formações e marcos viram eventos, sem repetir o marco que já é formação', () => {
  const formacoes = [
    { id: 'f1', titulo: 'Devolutiva 1', municipio: 'Ipê', uf: 'PB', status: 'preparacao', dataInicio: em('2026-12-20'), dataFim: em('2026-12-21'), formadoresIds: [] },
  ] as unknown as Formacao[];
  const projetos = [
    {
      id: 'p1',
      municipio: 'Ipê',
      uf: 'PB',
      devolutivas: { d1: { formacaoId: 'f1', dataInicio: em('2026-12-20'), dataFim: em('2026-12-21') } },
      implantacoes: [{ titulo: '', dataInicio: em('2027-02-01') }, { titulo: '', dataInicio: em('2027-03-01') }],
    },
  ] as unknown as ProjetoImplatancao[];

  const eventos = eventosDoSistema({ formacoes, projetos });
  assert.deepEqual(
    eventos.map((e) => [e.chave, e.inicio, e.fim]),
    [
      ['formacao:f1', '2026-12-20', '2026-12-21'],
      ['projeto:p1:Implantação', '2027-02-01', '2027-02-01'],
      ['projeto:p1:Implantação#2', '2027-03-01', '2027-03-01'],
    ]
  );
  assert.equal(eventos[0].titulo, 'Devolutiva 1: Ipê');
});

test('agenda: data lida no servidor (UTC) fica no dia de Brasília', () => {
  // 23h de 14/12 em Brasília já é dia 15 em UTC.
  const lida = decodificar({ timestampValue: '2026-12-15T02:00:00Z' }) as { toDate: () => Date };
  assert.equal(lida.toDate().getDate(), 14);
  assert.deepEqual(decodificarCampos({ a: { integerValue: '3' }, b: { arrayValue: {} } }), { a: 3, b: [] });
});

test('agenda: evento de dia inteiro vai e volta do Google sem ganhar um dia', () => {
  const corpo = corpoDoEvento(evento({ fim: '2026-12-31', inicio: '2026-12-31' }));
  assert.equal(corpo.end?.date, '2027-01-01');
  const volta = eventoDoGoogle({ id: 'z', ...corpo });
  assert.deepEqual([volta?.inicio, volta?.fim, volta?.chave], ['2026-12-31', '2026-12-31', 'formacao:1']);
  assert.match(idDoEvento('projeto:p1:Implantação'), /^[a-v0-9]{5,}$/);
});

const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
const token = (uid: string) => `x.${Buffer.from(JSON.stringify({ user_id: uid })).toString('base64url')}.y`;

test('agenda: só administrador; sem token ou com perfil de formador é recusado', async () => {
  const perfil = (p: string) => (async () => resposta({ fields: { perfil: { stringValue: p } } })) as typeof fetch;
  await assert.rejects(exigirAdministrador(null), { status: 401 });
  await assert.rejects(exigirAdministrador(`Bearer ${token('u1')}`, perfil('formador')), { status: 403 });
  await assert.rejects(
    exigirAdministrador(`Bearer ${token('u1')}`, (async () => resposta({}, 401)) as typeof fetch),
    { status: 401 }
  );
  assert.equal(await exigirAdministrador(`Bearer ${token('u1')}`, perfil('administrador')), token('u1'));
});

test('agenda: a leitura segue todas as páginas — página perdida viraria evento apagado', async () => {
  const paginas = [
    { documents: [{ name: 'a/b/formacoes/1', fields: {} }], nextPageToken: 'p2' },
    { documents: [{ name: 'a/b/formacoes/2', fields: {} }] },
  ];
  const buscar = (async () => resposta(paginas.shift())) as typeof fetch;
  const itens = await lerColecao<{ id: string }>('formacoes', ['titulo'], 't', buscar);
  assert.deepEqual(itens.map((i) => i.id), ['1', '2']);
});

test('agenda: formação arquivada antes de acontecer (cancelada) não vai para a agenda', () => {
  const f = (id: string, status: string, dia: string) =>
    ({ id, titulo: 'Formação', municipio: 'Ipê', uf: 'PB', status, dataInicio: em(dia), dataFim: em(dia), formadoresIds: [] }) as unknown as Formacao;
  const formacoes = [
    f('cancelada', 'arquivado', '2027-01-01'),
    f('realizada-hoje', 'arquivado', HOJE),
    f('normal', 'preparacao', '2027-01-01'),
  ];
  assert.deepEqual(
    eventosDoSistema({ formacoes, projetos: [] }, HOJE).map((e) => e.chave),
    ['formacao:realizada-hoje', 'formacao:normal']
  );
});

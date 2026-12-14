/**
 * Cobrança e trava do checklist (14/12/2026). A Devolutiva 2 de Sumaré aconteceu com o
 * checklist em 0/36 e ninguém foi avisado; a partir daí a conclusão exige os 36 itens e um
 * email cobra quem é responsável pelo projeto.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHECKLIST_ITENS, bloqueioDaMudanca, mudarItem, progressoChecklist } from '@/lib/checklist-formacao';
import { meioDia } from '@/lib/agenda-google/dia';
import type { ChecklistItem, Formacao } from '@/lib/types';
import { COORDENACAO, planejarCobrancas, type Dados } from './planejar';
import { montarMensagem } from './gmail';

const AMARANTA = 'amaranta@editoralt.com.br';
const data = (dia: string) => ({ toDate: () => meioDia(dia) }) as Formacao['dataInicio'];

const completo = (fases: string[] = ['antes', 'dia', 'apos']): Record<string, ChecklistItem> =>
  Object.fromEntries(
    CHECKLIST_ITENS.filter((i) => fases.includes(i.phase)).map((i) => [i.id, { checked: true }])
  );

const formacao = (inicio: string | null, extra: Partial<Formacao> = {}): Formacao =>
  ({
    id: 'f1',
    codigo: 'SUMA-H01V',
    titulo: 'Devolutiva 2: SUMARÉ',
    municipio: 'SUMARÉ',
    uf: 'SP',
    status: 'preparacao',
    dataInicio: inicio ? data(inicio) : null,
    dataFim: inicio ? data(inicio) : null,
    projetoId: 'p1',
    ...extra,
  }) as Formacao;

const dados = (...formacoes: Formacao[]): Dados => ({
  formacoes,
  projetos: [{ id: 'p1', responsavelId: 'u1', responsavelNome: 'Amaranta' }],
  usuarios: [{ id: 'u1', nome: 'Amaranta', email: AMARANTA }],
});

const destinos = (d: Dados, hoje: string) => planejarCobrancas(d, hoje).map((e) => e.para).sort();

test('checklist incompleto não deixa concluir nem arquivar', () => {
  const f = formacao('2026-12-20', { checklist: completo(['antes', 'dia']) });
  assert.match(bloqueioDaMudanca(f, 'concluido') ?? '', /^Faltam 8 itens do checklist/);
  assert.ok(bloqueioDaMudanca(f, 'arquivado'));
  assert.equal(bloqueioDaMudanca(f, 'preparacao'), null);
});

test('"Não se aplica" conta como resolvido e libera a conclusão', () => {
  const checklist = completo();
  checklist.antes_pedirPassagens = { checked: false, naoSeAplica: true };
  const f = formacao('2026-12-20', { checklist });
  assert.equal(bloqueioDaMudanca(f, 'concluido'), null);
  assert.deepEqual(progressoChecklist(f), { feitos: 36, total: 36 });
});

test('salvar a observação não apaga o "Não se aplica"', () => {
  const atual = { checked: false, naoSeAplica: true };
  assert.deepEqual(mudarItem(atual, { observation: 'evento na cidade' }), {
    checked: false,
    naoSeAplica: true,
    observation: 'evento na cidade',
  });
  assert.equal(mudarItem(true, { observation: 'x' }).checked, true);
});

test('quem começou antes de 15/12 e quem já foi concluído não são travados', () => {
  assert.equal(bloqueioDaMudanca(formacao('2026-12-14'), 'concluido'), null);
  assert.ok(bloqueioDaMudanca(formacao('2026-12-15'), 'concluido'));
  assert.equal(bloqueioDaMudanca(formacao('2026-12-20', { status: 'concluido' }), 'arquivado'), null);
});

test('7 dias antes vai só para o responsável; na véspera, também para a coordenação', () => {
  const d = dados(formacao('2026-12-28'));
  assert.deepEqual(destinos(d, '2026-12-21'), [AMARANTA]);
  assert.deepEqual(destinos(d, '2026-12-27'), [AMARANTA, COORDENACAO].sort());
  for (const hoje of ['2026-12-20', '2026-12-22', '2026-12-28']) assert.deepEqual(destinos(d, hoje), [], hoje);
});

test('1 dia depois cobra "No dia"; 7 dias depois cobra "Após" e avisa a coordenação', () => {
  const d = dados(formacao('2026-12-20'));
  const [noDia] = planejarCobrancas(d, '2026-12-21');
  assert.match(noDia.texto, /Faltam 8 de 8 itens de "No dia do evento"/);
  assert.deepEqual(destinos(d, '2026-12-21'), [AMARANTA]);
  assert.deepEqual(destinos(d, '2026-12-27'), [AMARANTA, COORDENACAO].sort());
});

test('Sumaré (14/12) entra só no aviso de 7 dias depois, mesmo que já tenha sido concluída', () => {
  for (const status of ['preparacao', 'concluido'] as const) {
    const d = dados(formacao('2026-12-14', { status }));
    assert.deepEqual(destinos(d, '2026-12-15'), [], 'sem cobrança de "No dia"');
    const emails = planejarCobrancas(d, '2026-12-21');
    assert.deepEqual(emails.map((e) => e.para).sort(), [AMARANTA, COORDENACAO].sort());
    assert.match(emails[0].texto, /"Após o evento"/);
  }
});

test('o que terminou antes de 14/12, o arquivado, o sem data e a fase completa não geram email', () => {
  assert.deepEqual(destinos(dados(formacao('2026-12-13')), '2026-12-20'), []);
  assert.deepEqual(destinos(dados(formacao('2026-12-20', { status: 'arquivado' })), '2026-12-27'), []);
  assert.deepEqual(destinos(dados(formacao(null)), '2026-12-27'), []);
  assert.deepEqual(destinos(dados(formacao('2026-12-28', { checklist: completo(['antes']) })), '2026-12-27'), []);
});

test('sem responsável cadastrado, o aviso vai para a coordenação', () => {
  const d = dados(formacao('2026-12-28', { projetoId: undefined }));
  const emails = planejarCobrancas(d, '2026-12-21');
  assert.deepEqual(emails.map((e) => e.para), [COORDENACAO]);
  assert.match(emails[0].texto, /ninguém cadastrado no projeto/);
});

test('cada pessoa recebe um email só por dia, com todas as pendências', () => {
  const d = dados(formacao('2026-12-28'), formacao('2026-12-28', { id: 'f2', titulo: 'Simulado 1' }));
  const emails = planejarCobrancas(d, '2026-12-27');
  assert.equal(emails.length, 2);
  for (const e of emails) {
    assert.equal(e.assunto, 'Checklist pendente em 2 formações');
    assert.match(e.texto, /Simulado 1/);
  }
});

test('o email mantém os acentos e não deixa o título criar cabeçalho novo', () => {
  const bruto = montarMensagem({ para: AMARANTA, assunto: 'SUMARÉ\r\nBcc: x@y.com', texto: 'Não se aplica' });
  const mensagem = Buffer.from(bruto, 'base64url').toString();
  const [cabecalhos, corpo] = mensagem.split('\r\n\r\n');
  assert.doesNotMatch(cabecalhos, /^Bcc:/m);
  const assunto = cabecalhos.match(/^Subject: =\?UTF-8\?B\?(.*)\?=$/m)![1];
  assert.equal(Buffer.from(assunto, 'base64').toString(), 'SUMARÉ Bcc: x@y.com');
  assert.equal(Buffer.from(corpo, 'base64').toString(), 'Não se aplica');
});

// 14/12/2026: no primeiro envio, o aviso da Devolutiva 3 de Juazeiro voltou com "550 endereço
// não encontrado". O cadastro da Amaranta usa o login com sobrenome, que não tem caixa de
// email. O Gmail aceitou o envio, então o registro contou como enviado.
test('o aviso da Amaranta vai para a caixa que existe, não para o login do cadastro', () => {
  const d = dados(formacao('2026-12-28'));
  d.usuarios = [{ id: 'u1', nome: 'Amaranta', email: ' AmarantaMachado@editoralt.com.br ' }];
  assert.deepEqual(destinos(d, '2026-12-21'), [AMARANTA]);
});

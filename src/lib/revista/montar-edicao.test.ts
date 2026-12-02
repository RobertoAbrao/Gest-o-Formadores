/**
 * Revista digital do município — as regras aprovadas em 02/12/2026.
 *
 * O caso-base é Colinas do Tocantins com as datas do relatório executivo de 2026 (o
 * modelo feito à mão no Gamma). O protótipo aprovado mostrava exatamente 3 faltas —
 * foto da capa, resultado do Simulado 4 e recomendações — e um teste abaixo reproduz isso.
 *
 * Determinístico: `hoje` é fixo e as datas ficam ao meio-dia UTC (mesmo dia em Brasília).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Timestamp } from 'firebase/firestore';
import type { Anexo, Avaliacao, Formacao, ProjetoImplatancao } from '@/lib/types';
import { ESPELHO, type TipoPagina } from './espelho';
import { agruparFaltas, formacoesDoProjeto, montarEdicao, type EntradaRevista } from './montar-edicao';
import type { PaginaEdicao, RevistaRascunho } from './tipos';

const dia = (iso: string) => Timestamp.fromDate(new Date(`${iso}T12:00:00Z`));
const HOJE = new Date('2026-12-02T15:00:00Z');

const foto = (id: string, extra: Partial<Anexo> = {}): Anexo => ({
  id,
  nome: `${id}.jpg`,
  url: `data:image/jpeg;base64,${id}`,
  dataUpload: dia('2026-11-01'),
  projetoId: 'colinas',
  ...extra,
});
const ANEXOS = ['brasao', 'f-capa', 'f-impl', 'f-aval', 'f-dev1', 'f-rec', 'f-concl'].map((id) => foto(id));

function projeto(extra: Partial<ProjetoImplatancao> = {}): ProjetoImplatancao {
  return {
    id: 'colinas',
    municipio: 'Colinas do Tocantins',
    uf: 'TO',
    dataMigracao: null,
    brasaoId: 'brasao',
    qtdAlunos: 1606,
    material: 'Sabe, Lúmina',
    materiaisComprados: [
      { material: 'Sabe', anos: ['1', '2', '4', '8'], componentes: ['LP', 'MAT'] },
      { material: 'Lúmina', anos: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], componentes: [] },
    ],
    implantacoes: [
      {
        titulo: 'Implantação do Sistema',
        dataInicio: dia('2026-03-07'),
        dataFim: dia('2026-03-10'),
        detalhes: 'Matrizes, materiais e capacitação inicial.',
        formacaoId: 'form-impl',
      },
    ],
    diagnostica: { data: null },
    simulados: {
      s1: { dataInicio: dia('2026-04-13'), dataFim: dia('2026-04-17'), ok: true },
      s2: { dataInicio: dia('2026-06-08'), dataFim: dia('2026-06-12'), ok: true },
      s3: { dataInicio: dia('2026-09-14'), dataFim: dia('2026-10-16'), ok: true },
      // Sem "ok": entra porque o último dia (11/11) já passou.
      s4: { dataInicio: dia('2026-10-05'), dataFim: dia('2026-11-11') },
    },
    devolutivas: {
      d1: { dataInicio: dia('2026-09-03'), dataFim: dia('2026-09-03'), ok: true, formacaoId: 'form-dev1' },
      d2: {},
      d3: {},
      d4: {},
    },
    dataCriacao: dia('2026-02-01'),
    ...extra,
  } as ProjetoImplatancao;
}

const formacao = (id: string, participantes: number) => ({ id, participantes }) as Formacao;
const FORMACOES = [formacao('form-impl', 43), formacao('form-dev1', 58)];

let seq = 0;
/** Avaliação com dados pessoais "sentinela" — nenhum deles pode chegar à edição. */
const avaliacao = (formacaoId: string, extra: Partial<Avaliacao> = {}): Avaliacao =>
  ({
    id: `av-${++seq}`,
    formacaoId,
    formadorId: 'fmd',
    formadorNome: 'Formador Sigiloso',
    nomeCompleto: `Pessoa Sigilosa ${seq}`,
    email: `sigilo${seq}@exemplo.com`,
    observacoes: 'OBSERVACAO-SIGILOSA',
    materialAtendeExpectativa: 'Sim',
    avaliacaoRelevancia: 'Ótima',
    avaliacaoAssuntos: 'Fundamentais',
    avaliacaoOrganizacao: 'Ótima',
    avaliacaoEditora: '5',
    avaliacaoFormador: '5',
    ...extra,
  }) as Avaliacao;
const AVALIACOES = [
  avaliacao('form-impl'),
  avaliacao('form-impl'),
  avaliacao('form-impl', { materialAtendeExpectativa: 'Parcialmente', avaliacaoFormador: '4' }),
  avaliacao('form-dev1'),
  avaliacao('form-dev1'),
];

/** As páginas de Colinas e o tipo de cada uma — para preencher todos os textos do espelho. */
const PAGINAS_COLINAS: [string, TipoPagina][] = [
  ['capa', 'capa'],
  ['panorama', 'panorama'],
  ['cronograma', 'cronograma'],
  ['implantacao', 'implantacao'],
  ['avaliacao', 'avaliacao'],
  ['resultados', 'resultados'],
  ['devolutiva-d1', 'devolutiva'],
  ['diagnostico', 'diagnostico'],
  ['recomendacoes', 'recomendacoes'],
  ['conclusao', 'conclusao'],
];

const textosDe = (paginas: [string, TipoPagina][]) =>
  Object.fromEntries(
    paginas.map(([id, tipo]) => [id, Object.fromEntries(Object.keys(ESPELHO[tipo].textos).map((c) => [c, `${id}: ${c}`]))]),
  );

const autorizada = (anexoId: string, legenda?: string) => ({ anexoId, autorizada: true, legenda });

function rascunhoCompleto(): RevistaRascunho {
  return {
    textos: textosDe(PAGINAS_COLINAS),
    fotos: {
      capa: autorizada('f-capa', 'Encontro formativo com equipes gestoras e docentes.'),
      implantacao: autorizada('f-impl'),
      avaliacao: autorizada('f-aval'),
      'devolutiva-d1': autorizada('f-dev1'),
      recomendacoes: autorizada('f-rec'),
      conclusao: autorizada('f-concl'),
    },
    resultados: {
      s1: { redacao: 72, simulados: 82 },
      s2: { redacao: 60, simulados: 83 },
      s3: { redacao: 81, simulados: 87 },
      s4: { redacao: 80, simulados: 86 },
    },
    habilidades: [
      { ano: '4º ano', componente: 'Língua Portuguesa', codigo: 'EF04LP15', naoConsolidacao: 66.29 },
      { ano: '8º ano', componente: 'Matemática', codigo: 'EF08MA08', naoConsolidacao: 75 },
      { ano: '1º e 2º anos', componente: 'LP / MAT', codigo: 'Iniciais', naoConsolidacao: 37.67, ate: 38.69 },
    ],
    relatos: [
      { titulo: 'Plataforma digital', texto: 'Interface intuitiva.' },
      { titulo: 'Praticidade dos livros', texto: 'Facilita o planejamento.' },
    ],
    recomendacoes: [
      { titulo: 'Priorizar habilidades críticas', texto: 'Foco no 4º e 8º ano.' },
      { titulo: 'Ampliar oficinas práticas', texto: 'Metodologias ativas.' },
      { titulo: 'Revisar o sequenciamento', texto: 'Matriz alinhada aos capítulos.' },
      { titulo: 'Acompanhar em ciclos curtos', texto: 'Microavanços mensais.' },
    ],
  };
}

const entrada = (extra: Partial<EntradaRevista> = {}): EntradaRevista => ({
  projeto: projeto(),
  anexos: ANEXOS,
  formacoes: FORMACOES,
  avaliacoes: AVALIACOES,
  rascunho: rascunhoCompleto(),
  hoje: HOJE,
  ...extra,
});

/** A página de um tipo, já com o tipo certo para o TypeScript. */
function pagina<T extends PaginaEdicao['tipo']>(paginas: PaginaEdicao[], tipo: T) {
  const p = paginas.find((x) => x.tipo === tipo);
  assert.ok(p, `a página "${tipo}" não entrou`);
  return p as Extract<PaginaEdicao, { tipo: T }>;
}

test('Colinas em 02/12/2026, tudo preenchido: nenhuma falta e as 10 páginas na ordem do padrão', () => {
  const { edicao, faltas } = montarEdicao(entrada());
  assert.deepEqual(faltas, []);
  assert.deepEqual(
    edicao.paginas.map((p) => p.id),
    ['capa', 'panorama', 'cronograma', 'implantacao', 'avaliacao', 'resultados', 'devolutiva-d1', 'diagnostico', 'recomendacoes', 'conclusao'],
  );
  assert.equal(edicao.ciclo, 2026);
  assert.equal(edicao.emitidaEm, '2026-12-02');
});

test('cronograma: as 6 etapas no estilo da revista, 8 meses, 58 na devolutiva, ciclo concluído', () => {
  const { edicao } = montarEdicao(entrada());
  const c = pagina(edicao.paginas, 'cronograma');
  assert.deepEqual(
    c.marcos.map((m) => [m.titulo, m.periodo]),
    [
      ['Implantação do Sistema', '07–10 mar'],
      ['Simulado 1', '13–17 abr'],
      ['Simulado 2', '08–12 jun'],
      ['Devolutiva 1', '03 set'],
      ['Simulado 3', '14 set–16 out'],
      ['Simulado 4', '05 out–11 nov'],
    ],
  );
  assert.deepEqual(c.resumo, { meses: 8, simulados: 4, devolutivas: 1, participantesDevolutivas: 58 });
  assert.equal(c.situacao, 'concluido');

  const p = pagina(edicao.paginas, 'panorama');
  assert.equal(p.marcos, 6, 'o número de marcos sai da própria linha do tempo');
  assert.deepEqual(p.periodo, { inicio: '2026-03-07', fim: '2026-11-11' });
  assert.equal(p.alunos, 1606);
});

test('números calculados: participantes, avaliações e o que o município comprou', () => {
  const { edicao } = montarEdicao(entrada());
  const imp = pagina(edicao.paginas, 'implantacao');
  assert.equal(imp.participantes, 43);
  assert.equal(imp.registros, 3);
  assert.deepEqual(imp.pilares, [
    { material: 'Sabe', anos: '1º, 2º, 4º e 8º ano', componentes: 'Língua Portuguesa e Matemática' },
    { material: 'Lúmina', anos: 'Todos os anos (1º ao 9º)', componentes: '' },
  ]);

  const av = pagina(edicao.paginas, 'avaliacao');
  assert.equal(av.indicadores.respostas, 3);
  assert.equal(av.indicadores.materialAtende, 67);
  assert.equal(av.indicadores.notaFormadores, 4.7);

  const dev = pagina(edicao.paginas, 'devolutiva');
  assert.equal(dev.data, '03/09/2026');
  assert.equal(dev.participantes, 58);
  assert.equal(dev.indicadores?.respostas, 2, 'a devolutiva usa só as avaliações da formação dela');

  const diag = pagina(edicao.paginas, 'diagnostico');
  assert.deepEqual(
    diag.habilidades.map((h) => h.codigo),
    ['EF08MA08', 'EF04LP15', 'Iniciais'],
    'o mapa vem da maior para a menor não consolidação',
  );
});

test('o caso do protótipo: sem foto da capa, sem resultado do Simulado 4 e sem recomendações, são esses os avisos', () => {
  const r = rascunhoCompleto();
  delete r.fotos!.capa;
  delete r.resultados!.s4;
  delete r.recomendacoes;
  const { edicao, faltas } = montarEdicao(entrada({ rascunho: r }));

  assert.deepEqual(
    faltas.map((f) => [f.pagina, f.campo]),
    [
      ['capa', 'fotos.capa'],
      ['resultados', 'resultados.s4'],
      ['recomendacoes', 'recomendacoes.0'],
      ['recomendacoes', 'recomendacoes.1'],
      ['recomendacoes', 'recomendacoes.2'],
      ['recomendacoes', 'recomendacoes.3'],
    ],
  );
  assert.equal(faltas[1].rotulo, 'Resultado do Simulado 4 (Redação e Simulados, de 0 a 100)');
  // A prévia continua saindo, com o buraco no lugar.
  assert.deepEqual(pagina(edicao.paginas, 'resultados').aplicacoes[3], { numero: 4, redacao: null, simulados: null });
});

test('meio do ano (01/07/2026): etapa futura não aparece e não trava o compartilhamento', () => {
  // O projeto como estava em julho: Simulado 3 e Devolutiva 1 ainda sem o "ok" da equipe.
  const julho = projeto();
  julho.simulados.s3 = { ...julho.simulados.s3, ok: false };
  julho.devolutivas.d1 = { ...julho.devolutivas.d1, ok: false };
  const { edicao, faltas } = montarEdicao(entrada({ projeto: julho, hoje: new Date('2026-07-01T15:00:00Z') }));
  assert.deepEqual(faltas, []);
  assert.ok(!edicao.paginas.some((p) => p.tipo === 'devolutiva'), 'a devolutiva de setembro ainda não aconteceu');
  assert.deepEqual(pagina(edicao.paginas, 'resultados').aplicacoes.map((a) => a.numero), [1, 2]);
  const c = pagina(edicao.paginas, 'cronograma');
  assert.equal(c.situacao, 'em-andamento');
  assert.deepEqual(c.marcos.map((m) => m.titulo), ['Implantação do Sistema', 'Simulado 1', 'Simulado 2']);
  assert.deepEqual(pagina(edicao.paginas, 'capa').etapas, { realizadas: 3, planejadas: 6 });
});

test('simulado que termina hoje ainda não é cobrado; marcado como feito, conta mesmo antes da data', () => {
  const noDia = montarEdicao(entrada({ hoje: new Date('2026-11-11T15:00:00Z') }));
  assert.deepEqual(pagina(noDia.edicao.paginas, 'resultados').aplicacoes.map((a) => a.numero), [1, 2, 3]);

  const p = projeto();
  p.simulados.s4 = { ...p.simulados.s4, ok: true };
  const marcado = montarEdicao(entrada({ projeto: p, hoje: new Date('2026-10-20T15:00:00Z') }));
  assert.deepEqual(pagina(marcado.edicao.paginas, 'resultados').aplicacoes.map((a) => a.numero), [1, 2, 3, 4]);
});

test('uma página por devolutiva que aconteceu, cada uma com as avaliações da sua formação', () => {
  const p = projeto();
  p.devolutivas.d2 = { dataInicio: dia('2026-11-20'), dataFim: dia('2026-11-20'), formacaoId: 'form-dev2' };
  p.devolutivas.d3 = { dataInicio: dia('2027-03-10'), formacaoId: 'form-dev3' }; // futura
  const { edicao, faltas } = montarEdicao(
    entrada({
      projeto: p,
      formacoes: [...FORMACOES, formacao('form-dev2', 30)],
      avaliacoes: [
        ...AVALIACOES,
        avaliacao('form-dev2', { materialAtendeExpectativa: 'Não' }),
        avaliacao('form-dev2'),
      ],
    }),
  );
  const devolutivas = edicao.paginas.filter((x) => x.tipo === 'devolutiva');
  assert.deepEqual(devolutivas.map((x) => x.id), ['devolutiva-d1', 'devolutiva-d2']);
  const d2 = devolutivas[1] as Extract<PaginaEdicao, { tipo: 'devolutiva' }>;
  assert.equal(d2.participantes, 30);
  assert.equal(d2.indicadores?.materialAtende, 50);
  // A devolutiva 2 é nova: a equipe ainda precisa da foto e dos textos dela.
  assert.deepEqual(
    faltas.map((f) => f.campo),
    ['fotos.devolutiva-d2', 'textos.devolutiva-d2.manchete', 'textos.devolutiva-d2.impacto'],
  );
});

test('foto: anexo apagado, anexo que não é imagem e foto sem autorização não deixam compartilhar', () => {
  const r = rascunhoCompleto();
  r.fotos!.capa = autorizada('foi-apagado');
  r.fotos!.implantacao = autorizada('ata');
  r.fotos!.conclusao = { anexoId: 'f-concl', autorizada: false };
  const ata = foto('ata', { nome: 'ata.pdf', url: 'data:application/pdf;base64,AAAA' });
  const { faltas } = montarEdicao(entrada({ rascunho: r, anexos: [...ANEXOS, ata] }));
  assert.deepEqual(
    faltas.map((f) => [f.pagina, f.rotulo]),
    [
      ['capa', 'Foto da capa'],
      ['implantacao', 'Foto da implantação: o anexo escolhido não é uma imagem'],
      ['conclusao', 'Foto do encerramento: confirme que há autorização de uso da imagem'],
    ],
  );
});

test('a edição é pública: não leva nome, e-mail nem comentário de quem avaliou, nem o nome do formador avaliado', () => {
  const { edicao } = montarEdicao(entrada());
  const publicado = JSON.stringify(edicao);
  for (const sigilo of ['Pessoa Sigilosa', 'sigilo', 'OBSERVACAO-SIGILOSA', 'Formador Sigiloso']) {
    assert.ok(!publicado.includes(sigilo), `a edição vazou "${sigilo}"`);
  }
});

test('implantação sem nenhuma avaliação: a página de avaliação docente não entra e não vira falta', () => {
  const { edicao, faltas } = montarEdicao(entrada({ avaliacoes: AVALIACOES.filter((a) => a.formacaoId !== 'form-impl') }));
  assert.ok(!edicao.paginas.some((p) => p.tipo === 'avaliacao'));
  assert.ok(!faltas.some((f) => f.pagina === 'avaliacao'));
  assert.equal(pagina(edicao.paginas, 'implantacao').registros, 0);
});

test('a 1ª implantação acha a formação pelo campo antigo do Calendário (implantacaoFormacaoId)', () => {
  const p = projeto({ implantacaoFormacaoId: 'form-impl' });
  delete p.implantacoes![0].formacaoId;
  const { edicao } = montarEdicao(entrada({ projeto: p }));
  assert.equal(pagina(edicao.paginas, 'implantacao').participantes, 43);
  assert.equal(pagina(edicao.paginas, 'avaliacao').indicadores.respostas, 3);
});

test('valor inválido conta como não preenchido: % fora de 0–100 e linha do mapa incompleta ou com faixa invertida', () => {
  const r = rascunhoCompleto();
  r.resultados!.s1 = { redacao: 120, simulados: 82 };
  r.habilidades = [
    { ano: '4º ano', componente: 'LP', codigo: 'EF04LP15', naoConsolidacao: 66.29 },
    { ano: '8º ano', componente: 'MAT', codigo: '', naoConsolidacao: 75 },
    { ano: '', componente: '', codigo: '', naoConsolidacao: null }, // linha em branco: ignorada
    { ano: '1º ano', componente: 'LP', codigo: 'Iniciais', naoConsolidacao: 40, ate: 30 },
  ];
  const { edicao, faltas } = montarEdicao(entrada({ rascunho: r }));
  // A falta aponta a linha do formulário (a 4ª, índice 3), mesmo com a em branco antes dela.
  assert.deepEqual(faltas.map((f) => f.campo), ['resultados.s1.redacao', 'habilidades.1', 'habilidades.3']);
  assert.deepEqual(pagina(edicao.paginas, 'diagnostico').habilidades.map((h) => h.codigo), ['EF04LP15']);
});

test('cadastro incompleto também trava: brasão, quantidade de alunos e o que o município comprou', () => {
  const { faltas } = montarEdicao(entrada({ projeto: projeto({ brasaoId: undefined, qtdAlunos: 0, materiaisComprados: [] }) }));
  assert.deepEqual(faltas.map((f) => f.campo), ['cadastro.brasao', 'cadastro.qtdAlunos', 'cadastro.materiaisComprados']);
});

test('rascunho que ainda não existe: a prévia sai mesmo assim, com tudo marcado como falta', () => {
  const { edicao, faltas } = montarEdicao(entrada({ rascunho: null }));
  assert.equal(edicao.paginas.length, 10);
  assert.equal(faltas[0].pagina, 'capa');
  assert.ok(faltas.length > 30, `esperava a revista inteira por preencher, vieram ${faltas.length} faltas`);
  assert.deepEqual(pagina(edicao.paginas, 'recomendacoes').recomendacoes, [null, null, null, null]);
});

test('formações que a tela busca: as das implantações (inclusive pelo campo antigo) e as das devolutivas, sem repetir', () => {
  const p = projeto({ implantacaoFormacaoId: 'form-impl' });
  p.devolutivas.d2 = { formacaoId: 'form-dev2' };
  p.devolutivas.d3 = { formacaoId: 'form-dev1' }; // repetida de propósito
  assert.deepEqual(formacoesDoProjeto(p), ['form-impl', 'form-dev1', 'form-dev2']);
  assert.deepEqual(formacoesDoProjeto(projeto({ implantacoes: [], devolutivas: undefined } as Partial<ProjetoImplatancao>)), []);
});

test('o aviso agrupa as faltas por página, na ordem da revista', () => {
  const r = rascunhoCompleto();
  delete r.fotos!.capa;
  r.textos!.capa!.manchete = '';
  delete r.resultados!.s4;
  const { faltas } = montarEdicao(entrada({ rascunho: r }));
  assert.deepEqual(
    agruparFaltas(faltas).map((g) => [g.paginaTitulo, g.itens.map((f) => f.rotulo)]),
    [
      ['Capa', ['Foto da capa', 'Manchete']],
      ['Resultados', ['Resultado do Simulado 4 (Redação e Simulados, de 0 a 100)']],
    ],
  );
});

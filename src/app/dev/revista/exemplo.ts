/**
 * Dados FICTÍCIOS para conferir o visual da revista (rota /dev/revista, só fora da produção).
 * "Município Exemplo": nenhum dado real de município, professor ou aluno. As fotos são
 * desenhos de marcação. Passa pela MESMA `montarEdicao` da prévia de verdade.
 */
import { Timestamp } from 'firebase/firestore';
import type { Anexo, Avaliacao, Formacao, ProjetoImplatancao } from '@/lib/types';
import type { EntradaRevista } from '@/lib/revista/montar-edicao';
import type { RevistaRascunho } from '@/lib/revista/tipos';

const dia = (iso: string) => Timestamp.fromDate(new Date(`${iso}T12:00:00Z`));

/** Desenho de marcação no lugar de uma foto: um retângulo com o nome dela. */
function marcacao(texto: string, cor: string, largura = 1200, altura = 800): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cor}"/><stop offset="1" stop-color="#13234e"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<text x="50%" y="50%" fill="#fff" font-family="sans-serif" font-size="${Math.round(altura / 12)}" font-weight="700" text-anchor="middle" dominant-baseline="middle">${texto}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const anexo = (id: string, url: string): Anexo => ({ id, nome: `${id}.svg`, url, dataUpload: dia('2026-11-01'), projetoId: 'exemplo' });

const ANEXOS: Anexo[] = [
  anexo('brasao', marcacao('BRASÃO', '#08a3db', 300, 360)),
  anexo('f-capa', marcacao('Foto da capa', '#08a3db')),
  anexo('f-impl', marcacao('Foto da implantação', '#e41b2e')),
  anexo('f-aval', marcacao('Foto da formação', '#08a3db')),
  anexo('f-dev1', marcacao('Foto da devolutiva', '#e41b2e')),
  anexo('f-rec', marcacao('Foto das recomendações', '#08a3db', 900, 1100)),
  anexo('f-concl', marcacao('Foto do encerramento', '#e41b2e', 900, 1100)),
];

const PROJETO = {
  id: 'exemplo',
  municipio: 'Município Exemplo',
  uf: 'UF',
  dataMigracao: null,
  brasaoId: 'brasao',
  qtdAlunos: 2480,
  material: 'Sabe, Lúmina',
  materiaisComprados: [
    { material: 'Sabe', anos: ['1', '2', '4', '8'], componentes: ['LP', 'MAT'] },
    { material: 'Lúmina', anos: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], componentes: [] },
  ],
  implantacoes: [
    { titulo: 'Implantação do Sistema', dataInicio: dia('2026-03-09'), dataFim: dia('2026-03-12'), detalhes: 'Matrizes, materiais e capacitação inicial.', formacaoId: 'form-impl' },
  ],
  diagnostica: { data: null },
  simulados: {
    s1: { dataInicio: dia('2026-04-13'), dataFim: dia('2026-04-17'), ok: true },
    s2: { dataInicio: dia('2026-06-08'), dataFim: dia('2026-06-12'), ok: true },
    s3: { dataInicio: dia('2026-09-14'), dataFim: dia('2026-10-16'), ok: true },
    s4: { dataInicio: dia('2026-10-05'), dataFim: dia('2026-11-11') },
  },
  devolutivas: {
    d1: { dataInicio: dia('2026-09-03'), dataFim: dia('2026-09-03'), ok: true, formacaoId: 'form-dev1' },
    d2: {},
    d3: {},
    d4: {},
  },
  dataCriacao: dia('2026-02-01'),
} as unknown as ProjetoImplatancao;

const FORMACOES = [
  { id: 'form-impl', participantes: 52 },
  { id: 'form-dev1', participantes: 61 },
] as Formacao[];

/** 40 avaliações agregadas — sem nome nem e-mail (a edição nunca leva isso). */
const AVALIACOES = Array.from({ length: 40 }, (_, i) => ({
  id: `av-${i}`,
  formacaoId: i < 25 ? 'form-impl' : 'form-dev1',
  materialAtendeExpectativa: i % 9 === 0 ? 'Parcialmente' : 'Sim',
  avaliacaoRelevancia: i % 11 === 0 ? 'Regular' : i % 3 === 0 ? 'Boa' : 'Ótima',
  avaliacaoAssuntos: i % 7 === 0 ? 'Relevantes' : 'Fundamentais',
  avaliacaoOrganizacao: i % 13 === 0 ? 'Boa' : 'Ótima',
  avaliacaoEditora: i % 8 === 0 ? '4' : '5',
  avaliacaoFormador: i % 10 === 0 ? '4' : '5',
})) as unknown as Avaliacao[];

const PARAGRAFO =
  'A rede municipal manteve o calendário previsto e garantiu a participação das equipes em cada etapa. ' +
  'Os encontros formativos aproximaram o planejamento das escolas do material didático, e a leitura ' +
  'dos resultados passou a orientar as decisões de cada coordenação pedagógica.';

function rascunho(completo: boolean): RevistaRascunho {
  return {
    textos: {
      capa: {
        manchete: 'Um ano de acompanhamento que transformou dados em decisões pedagógicas',
        linhaFina: 'Calendário cumprido, formação contínua e resultados que orientam o próximo ciclo.',
        abertura: PARAGRAFO,
        avaliacaoDetalhe: 'Recuperação no 2º semestre',
        foco: 'Prioridades claras para 4º e 8º anos',
        focoDetalhe: 'Matriz de intervenção direta',
      },
      panorama: {
        manchete: 'Uma rede que cumpriu o que planejou',
        linhaFina: 'Os números do ciclo mostram adesão ampla e aprovação consistente das formações.',
        compromisso: PARAGRAFO,
        citacao: 'A formação deixou de ser um evento e virou parte da rotina das escolas.',
        citacaoAutor: 'Equipe técnica da Secretaria Municipal de Educação',
      },
      cronograma: {
        manchete: 'Calendário cumprido do início ao fim',
        linhaFina: 'Cada etapa aconteceu na janela prevista, sem perda de ritmo entre as aplicações.',
        analise: PARAGRAFO,
        ritmo: 'O intervalo entre simulados permitiu planejar a intervenção antes da aplicação seguinte.',
      },
      implantacao: {
        manchete: 'A base que sustentou o ciclo',
        texto: PARAGRAFO,
        gestao: 'O acompanhamento on-line deu à gestão uma visão semanal do andamento em cada escola.',
      },
      avaliacao: {
        manchete: 'Professores aprovam a formação e o material',
        linhaFina: 'As avaliações confirmam a utilidade prática do que foi trabalhado.',
      },
      resultados: {
        manchete: 'Redação em recuperação, simulados estáveis',
        linhaFina: 'A queda pontual da 2ª aplicação foi revertida no segundo semestre.',
        trajetoriaRedacao: PARAGRAFO,
        consistencia: 'Os simulados gerais se mantiveram acima de 80% em todas as aplicações.',
      },
      'devolutiva-d1': {
        manchete: 'A devolutiva que virou plano de ação',
        impacto: PARAGRAFO,
      },
      diagnostico: {
        manchete: 'Onde concentrar a intervenção',
        atencao: 'As maiores lacunas estão no 4º ano em Língua Portuguesa e no 8º ano em Matemática.',
        estabilidade: 'Os anos iniciais mostram resultados próximos e estáveis entre as escolas.',
        destaque: 'Duas habilidades concentram a maior parte da não consolidação.',
      },
      recomendacoes: { manchete: 'Quatro passos para o próximo ciclo' },
      conclusao: {
        manchete: 'Um ciclo concluído, uma rede mais preparada',
        texto: PARAGRAFO,
        desafio: 'O desafio agora é transformar o diagnóstico em rotina de sala de aula.',
        mensagemFinal: 'Obrigado a cada professor, coordenador e gestor que fez este ciclo acontecer.',
      },
    },
    fotos: {
      ...(completo ? { capa: { anexoId: 'f-capa', autorizada: true, legenda: 'Encontro formativo com equipes gestoras e docentes.' } } : {}),
      implantacao: { anexoId: 'f-impl', autorizada: true },
      avaliacao: { anexoId: 'f-aval', autorizada: true },
      'devolutiva-d1': { anexoId: 'f-dev1', autorizada: true },
      recomendacoes: { anexoId: 'f-rec', autorizada: true },
      conclusao: { anexoId: 'f-concl', autorizada: true },
    },
    resultados: {
      s1: { redacao: 72, simulados: 82 },
      s2: { redacao: 60, simulados: 83 },
      s3: { redacao: 81, simulados: 87 },
      ...(completo ? { s4: { redacao: 80, simulados: 86 } } : {}),
    },
    habilidades: [
      { ano: '4º ano', componente: 'Língua Portuguesa', codigo: 'EF04LP15', naoConsolidacao: 66.29 },
      { ano: '8º ano', componente: 'Matemática', codigo: 'EF08MA08', naoConsolidacao: 75 },
      { ano: '1º e 2º anos', componente: 'LP / MAT', codigo: 'Iniciais', naoConsolidacao: 37.67, ate: 38.69 },
    ],
    relatos: [
      { titulo: 'Plataforma digital', texto: 'Interface intuitiva, que facilita o acompanhamento das turmas.' },
      { titulo: 'Praticidade dos livros', texto: 'Sequência clara, que ajuda no planejamento semanal.' },
      { titulo: 'Formação prática', texto: 'Exemplos que puderam ser levados direto para a sala.' },
    ],
    recomendacoes: completo
      ? [
          { titulo: 'Priorizar habilidades críticas', texto: 'Foco no 4º e no 8º ano, com atividades dirigidas.' },
          { titulo: 'Ampliar oficinas práticas', texto: 'Metodologias ativas nas reuniões pedagógicas.' },
          { titulo: 'Revisar o sequenciamento', texto: 'Matriz alinhada aos capítulos do material.' },
          { titulo: 'Acompanhar em ciclos curtos', texto: 'Metas mensais e devolutiva a cada aplicação.' },
        ]
      : [],
  };
}

/** `completo: false` reproduz o estado do protótipo: faltam foto da capa, Simulado 4 e recomendações. */
export function entradaDeExemplo(completo: boolean): EntradaRevista {
  return {
    projeto: PROJETO,
    anexos: ANEXOS,
    formacoes: FORMACOES,
    avaliacoes: AVALIACOES,
    rascunho: rascunho(completo),
    hoje: new Date('2026-12-02T15:00:00Z'),
  };
}

export const URL_DAS_FOTOS = new Map(ANEXOS.map((a) => [a.id!, a.url]));

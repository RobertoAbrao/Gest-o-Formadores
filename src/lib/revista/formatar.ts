/**
 * Como os números e frases da revista aparecem para o município (pt-BR).
 * Funções puras: a tela só chama. Datas chegam como 'AAAA-MM-DD' (o formato da edição).
 */
import type { PaginaPanorama } from './tipos';

const INTEIRO = new Intl.NumberFormat('pt-BR');
const UMA_CASA = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const DUAS_CASAS = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** 1606 → '1.606'. */
export const numero = (n: number) => INTEIRO.format(n);

/** 97 → '97%'. */
export const percentual = (n: number) => `${INTEIRO.format(Math.round(n))}%`;

/** 4.5 → '4,5'; 5 → '5,0'. */
export const nota = (n: number) => UMA_CASA.format(n);

/** Mapa de habilidades: 66.29 → '66,29%'; faixa 37.67 a 38.69 → '37,67–38,69%'. */
export function faixaPercentual(de: number, ate?: number | null): string {
  return ate == null ? `${DUAS_CASAS.format(de)}%` : `${DUAS_CASAS.format(de)}–${DUAS_CASAS.format(ate)}%`;
}

function partes(dia: string) {
  const [ano, mes, d] = dia.split('-').map(Number);
  return { ano, mes, dia: d };
}

/** '2026-12-02' → '02/12/2026'. */
export function dataNumerica(dia: string): string {
  const p = partes(dia);
  return `${String(p.dia).padStart(2, '0')}/${String(p.mes).padStart(2, '0')}/${p.ano}`;
}

/** 'Entre 7 de março e 11 de novembro de 2026' (com o ano nas duas pontas se mudar de ano). */
export function entreDatas(inicio: string, fim: string): string {
  const i = partes(inicio);
  const f = partes(fim);
  if (inicio === fim) return `Em ${i.dia} de ${MESES[i.mes - 1]} de ${i.ano}`;
  const comecoSemAno = `${i.dia} de ${MESES[i.mes - 1]}`;
  const comeco = i.ano === f.ano ? comecoSemAno : `${comecoSemAno} de ${i.ano}`;
  return `Entre ${comeco} e ${f.dia} de ${MESES[f.mes - 1]} de ${f.ano}`;
}

/** 'a', 'a e b', 'a, b e c'. */
export function juntarComE(itens: readonly string[]): string {
  if (itens.length <= 1) return itens[0] ?? '';
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
}

/** 1 → '1 simulado'; 4 → '4 simulados'. */
export const plural = (n: number, um: string, varios: string) => `${numero(n)} ${n === 1 ? um : varios}`;

/** 'Entre 7 de março e 11 de novembro de 2026, a rede percorreu 6 marcos: 1 implantação, 4 aplicações de simulado e 1 devolutiva.' */
export function fraseContinuidade(p: Pick<PaginaPanorama, 'periodo' | 'marcos' | 'composicao'>): string | null {
  if (!p.periodo || p.marcos === 0) return null;
  const c = p.composicao;
  const partesDoCiclo = [
    c.implantacoes > 0 && plural(c.implantacoes, 'implantação', 'implantações'),
    c.simulados > 0 && plural(c.simulados, 'aplicação de simulado', 'aplicações de simulado'),
    c.devolutivas > 0 && plural(c.devolutivas, 'devolutiva', 'devolutivas'),
    c.outras > 0 && plural(c.outras, 'outra etapa', 'outras etapas'),
  ].filter((x): x is string => !!x);
  return `${entreDatas(p.periodo.inicio, p.periodo.fim)}, a rede percorreu ${plural(p.marcos, 'marco', 'marcos')}: ${juntarComE(partesDoCiclo)}.`;
}

/** Linha fina da implantação, montada dos números (a equipe não precisa escrever). */
export function linhaFinaImplantacao(participantes: number | null, registros: number): string | null {
  const avaliacoes = plural(registros, 'avaliação', 'avaliações');
  if (participantes && registros > 0) {
    return `${plural(participantes, 'profissional participou', 'profissionais participaram')} da formação de implantação, gerando ${avaliacoes}.`;
  }
  if (participantes) return `${plural(participantes, 'profissional participou', 'profissionais participaram')} da formação de implantação.`;
  if (registros > 0) return `A formação de implantação gerou ${avaliacoes}.`;
  return null;
}

/** 'Em 03/09/2026, o encontro reuniu 58 participantes.' */
export function linhaFinaDevolutiva(data: string, participantes: number | null): string {
  return participantes
    ? `Em ${data}, o encontro reuniu ${plural(participantes, 'participante', 'participantes')}.`
    : `Encontro realizado em ${data}.`;
}

/** Eixo "Adesão" da capa. */
export function textoEtapas(realizadas: number, planejadas: number): string {
  if (planejadas > 0 && realizadas === planejadas) {
    return planejadas === 1 ? 'A etapa planejada foi realizada' : `Todas as ${numero(planejadas)} etapas planejadas realizadas`;
  }
  return `${numero(realizadas)} de ${numero(planejadas)} etapas realizadas`;
}

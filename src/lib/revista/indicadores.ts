/**
 * Os números da revista que saem das avaliações dos participantes (coleção `avaliacoes`).
 *
 * Só sai daqui número agregado — nunca nome, e-mail ou texto de quem respondeu. A revista
 * é pública; as avaliações, não (só administrador lê, ver firestore.rules).
 *
 * Arredondamento "honesto": a revista não mostra 100% se alguém discordou, nem 0% se
 * alguém concordou. 199 de 200 é 99,5% — arredondar daria 100%, e a capa diria que todos
 * aprovaram. Mesma ideia na média: 4,96 com alguma nota abaixo de 5 vira 4,9, não 5,0.
 */
import type { Avaliacao } from '@/lib/types';

export interface Indicadores {
  /** Quantas avaliações entraram na conta. */
  respostas: number;
  /** % que respondeu "Sim" para "o material atende às expectativas". */
  materialAtende: number | null;
  /** % que achou a relevância para a prática "Ótima" ou "Boa". */
  relevanciaOtimaBoa: number | null;
  /** % que achou os assuntos relevantes, muito relevantes ou fundamentais. */
  conteudosRelevantes: number | null;
  /** % que achou a organização "Ótima" ou "Boa". */
  organizacaoOtimaBoa: number | null;
  /** Média da nota ao formador, de 1 a 5, com uma casa. */
  notaFormadores: number | null;
  /** Média da nota à Editora LT, de 1 a 5, com uma casa. */
  notaEditora: number | null;
}

/** Inteiro de 0 a 100; null se ninguém respondeu. */
export function percentualHonesto(sim: number, total: number): number | null {
  if (total <= 0) return null;
  const p = Math.round((100 * sim) / total);
  if (p === 100 && sim < total) return 99;
  if (p === 0 && sim > 0) return 1;
  return p;
}

/** Média com uma casa decimal, sem encostar no teto/piso se alguém ficou fora dele. */
export function mediaHonesta(valores: readonly number[], minimo = 1, maximo = 5): number | null {
  if (valores.length === 0) return null;
  const m = Math.round((valores.reduce((a, b) => a + b, 0) / valores.length) * 10) / 10;
  if (m >= maximo && valores.some((v) => v < maximo)) return Math.round((maximo - 0.1) * 10) / 10;
  if (m <= minimo && valores.some((v) => v > minimo)) return Math.round((minimo + 0.1) * 10) / 10;
  return m;
}

/**
 * Percentual entre as respostas VÁLIDAS daquela pergunta. Avaliação antiga ou incompleta
 * sem a resposta não conta nem a favor nem contra.
 */
function proporcao<T extends string>(
  avaliacoes: readonly Avaliacao[],
  ler: (a: Avaliacao) => string | undefined,
  validas: readonly T[],
  positivas: readonly T[],
): number | null {
  const respostas = avaliacoes.map(ler).filter((r): r is T => !!r && (validas as readonly string[]).includes(r));
  return percentualHonesto(respostas.filter((r) => positivas.includes(r)).length, respostas.length);
}

function notas(avaliacoes: readonly Avaliacao[], ler: (a: Avaliacao) => string | undefined): number[] {
  return avaliacoes
    .map((a) => Number(ler(a)))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 5);
}

export function calcularIndicadores(avaliacoes: readonly Avaliacao[]): Indicadores {
  return {
    respostas: avaliacoes.length,
    materialAtende: proporcao(avaliacoes, (a) => a.materialAtendeExpectativa, ['Sim', 'Não', 'Parcialmente'], ['Sim']),
    relevanciaOtimaBoa: proporcao(avaliacoes, (a) => a.avaliacaoRelevancia, ['Ótima', 'Boa', 'Ruim'], ['Ótima', 'Boa']),
    conteudosRelevantes: proporcao(
      avaliacoes,
      (a) => a.avaliacaoAssuntos,
      ['Pouco relevantes', 'Relevantes', 'Muito relevantes', 'Fundamentais'],
      ['Relevantes', 'Muito relevantes', 'Fundamentais'],
    ),
    organizacaoOtimaBoa: proporcao(avaliacoes, (a) => a.avaliacaoOrganizacao, ['Ótima', 'Boa', 'Ruim'], ['Ótima', 'Boa']),
    notaFormadores: mediaHonesta(notas(avaliacoes, (a) => a.avaliacaoFormador)),
    notaEditora: mediaHonesta(notas(avaliacoes, (a) => a.avaliacaoEditora)),
  };
}

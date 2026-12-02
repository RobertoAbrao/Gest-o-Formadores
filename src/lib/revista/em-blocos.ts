/** O Firestore aceita no máximo 30 valores num filtro `in` (consulta com mais é recusada). */
export const LIMITE_IN = 30;

/** Divide a lista em blocos de até `tamanho` itens, na ordem. Lista vazia → nenhum bloco. */
export function emBlocos<T>(itens: readonly T[], tamanho: number = LIMITE_IN): T[][] {
  if (tamanho < 1) throw new RangeError('tamanho do bloco precisa ser pelo menos 1');
  const blocos: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) blocos.push(itens.slice(i, i + tamanho));
  return blocos;
}

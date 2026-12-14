/**
 * Compara o que o sistema quer com o que está na agenda. Regras aprovadas em 14/12/2026:
 *  - evento da equipe (sem a marca do sistema) nunca é alterado nem apagado;
 *  - não cria quando a equipe já tem, no mesmo dia, um evento com o nome do município;
 *  - cria só de hoje em diante, e o que já passou nunca é apagado.
 */
import type { EventoDoSistema, EventoNaAgenda, Plano } from './tipos';

/** Sem acento, sem pontuação, com espaço nas pontas — para comparar palavra inteira. */
const normalizar = (s: string) =>
  ` ${s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;

const mudou = (atual: EventoNaAgenda, novo: EventoDoSistema) =>
  atual.titulo !== novo.titulo ||
  atual.descricao !== novo.descricao ||
  atual.inicio !== novo.inicio ||
  atual.fim !== novo.fim;

export function planejar(desejados: EventoDoSistema[], naAgenda: EventoNaAgenda[], hoje: string): Plano {
  const plano: Plano = { criar: [], atualizar: [], apagar: [], deFora: [] };
  const daEquipe = naAgenda.filter((e) => e.chave === null);

  const doSistema = new Map<string, EventoNaAgenda>();
  for (const e of naAgenda) {
    if (e.chave === null) continue;
    // Duas cópias da mesma origem: fica a primeira, a outra sai.
    if (!doSistema.has(e.chave)) doSistema.set(e.chave, e);
    else if (e.fim >= hoje) plano.apagar.push(e);
  }

  const queridas = new Set<string>();
  for (const d of desejados) {
    queridas.add(d.chave);
    const atual = doSistema.get(d.chave);
    if (atual) {
      if (mudou(atual, d)) plano.atualizar.push({ id: atual.id, evento: d });
      continue;
    }
    if (d.fim < hoje) continue;
    const municipio = normalizar(d.municipio);
    const manual =
      municipio.trim() &&
      daEquipe.find((e) => e.inicio <= d.fim && e.fim >= d.inicio && normalizar(e.titulo).includes(municipio));
    if (manual) plano.deFora.push({ titulo: d.titulo, inicio: d.inicio, porCausaDe: manual.titulo });
    else plano.criar.push(d);
  }

  // Lista vazia é quase certamente leitura que falhou, e não "apaguem tudo".
  if (desejados.length > 0) {
    for (const [chave, e] of doSistema) {
      if (!queridas.has(chave) && e.fim >= hoje) plano.apagar.push(e);
    }
  }
  return plano;
}

/**
 * O rascunho da revista (`revistaRascunhos/{projetoId}`): regras puras do formulário de
 * preenchimento (entrega 3, 02/12/2026). Sem Firestore aqui — só dados entrando e saindo.
 *
 * Gravação: só o que mudou. Duas pessoas podem preencher a mesma revista (qualquer
 * administrador edita). Se cada "Salvar" regravasse o rascunho inteiro, quem salvasse por
 * último apagaria o que a outra escreveu em outros campos. `montarAtualizacao` devolve só os
 * campos alterados, no formato do `setDoc(..., { merge: true })`, que mescla mapas aninhados.
 */
import { MAX_RELATOS, QTD_RECOMENDACOES } from './espelho';
import type { ChaveSimulado, FotoEscolhida, ItemTexto, LinhaHabilidade, ResultadoSimulado, RevistaRascunho } from './tipos';

// ---------------------------------------------------------------------------
// Percentual digitado
// ---------------------------------------------------------------------------

export interface PercentualLido {
  valor: number | null;
  erro: string | null;
}

/** "66,29", "66.29", "66,29 %" → 66.29. Vazio → sem valor e sem erro. Fora de 0–100 → erro. */
export function lerPercentual(texto: string): PercentualLido {
  const limpo = texto.trim().replace(/\s*%$/, '').trim();
  if (!limpo) return { valor: null, erro: null };
  if (!/^\d{1,3}([.,]\d+)?$/.test(limpo)) return { valor: null, erro: 'Use um número de 0 a 100 (ex.: 66,29).' };
  const valor = Number(limpo.replace(',', '.'));
  if (valor > 100) return { valor: null, erro: 'O percentual vai de 0 a 100.' };
  return { valor, erro: null };
}

/** 66.29 → "66,29" (para mostrar de volta no campo). */
export const textoDoPercentual = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','));

// ---------------------------------------------------------------------------
// Edição local (imutável): o formulário troca o rascunho inteiro a cada tecla
// ---------------------------------------------------------------------------

export function comTexto(r: RevistaRascunho, pagina: string, campo: string, valor: string): RevistaRascunho {
  return { ...r, textos: { ...r.textos, [pagina]: { ...r.textos?.[pagina], [campo]: valor } } };
}

export function comFoto(r: RevistaRascunho, pagina: string, foto: FotoEscolhida | null): RevistaRascunho {
  return { ...r, fotos: { ...r.fotos, [pagina]: foto } };
}

export function comResultado(r: RevistaRascunho, chave: ChaveSimulado, parte: keyof ResultadoSimulado, valor: number | null): RevistaRascunho {
  return { ...r, resultados: { ...r.resultados, [chave]: { ...r.resultados?.[chave], [parte]: valor } } };
}

/** Recomendações sempre com QTD_RECOMENDACOES posições (a página mostra todas, numeradas). */
export function recomendacoesDoFormulario(r: RevistaRascunho): ItemTexto[] {
  return Array.from({ length: QTD_RECOMENDACOES }, (_, i) => r.recomendacoes?.[i] ?? { titulo: '', texto: '' });
}

/** Relatos: os que existem, até MAX_RELATOS; pelo menos uma linha para começar. */
export function relatosDoFormulario(r: RevistaRascunho): ItemTexto[] {
  const relatos = (r.relatos ?? []).slice(0, MAX_RELATOS);
  return relatos.length ? relatos : [{ titulo: '', texto: '' }];
}

export const LINHA_HABILIDADE_VAZIA: LinhaHabilidade = { ano: '', componente: '', codigo: '', naoConsolidacao: null, ate: null };

export function habilidadesDoFormulario(r: RevistaRascunho): LinhaHabilidade[] {
  return r.habilidades?.length ? r.habilidades : [LINHA_HABILIDADE_VAZIA];
}

// ---------------------------------------------------------------------------
// Leitura do Firestore: o documento pode estar incompleto ou com campo de tipo errado
// ---------------------------------------------------------------------------

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Só as chaves que a revista conhece; o resto (atualizadoEm, atualizadoPor) fica de fora. */
export function rascunhoDoDocumento(dados: unknown): RevistaRascunho {
  if (!ehObjeto(dados)) return {};
  const r: RevistaRascunho = {};
  if (ehObjeto(dados.textos)) r.textos = dados.textos as RevistaRascunho['textos'];
  if (ehObjeto(dados.fotos)) r.fotos = dados.fotos as RevistaRascunho['fotos'];
  if (ehObjeto(dados.resultados)) r.resultados = dados.resultados as RevistaRascunho['resultados'];
  if (Array.isArray(dados.habilidades)) r.habilidades = dados.habilidades as LinhaHabilidade[];
  if (Array.isArray(dados.relatos)) r.relatos = dados.relatos as ItemTexto[];
  if (Array.isArray(dados.recomendacoes)) r.recomendacoes = dados.recomendacoes as ItemTexto[];
  return r;
}

// ---------------------------------------------------------------------------
// Gravação: só o que mudou, sem `undefined` (o Firestore recusa `undefined`)
// ---------------------------------------------------------------------------

const texto = (s: string | null | undefined) => (s ?? '').trim() || null;
const numeroOuNulo = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? n : null);

function foto(f: FotoEscolhida | null | undefined) {
  if (!f?.anexoId) return null;
  return { anexoId: f.anexoId, autorizada: f.autorizada === true, legenda: texto(f.legenda) };
}

function resultado(x: ResultadoSimulado | null | undefined) {
  if (!x) return null;
  const r = { redacao: numeroOuNulo(x.redacao), simulados: numeroOuNulo(x.simulados) };
  return r.redacao == null && r.simulados == null ? null : r;
}

const itens = (lista: readonly ItemTexto[] | undefined) =>
  (lista ?? []).map((i) => ({ titulo: (i?.titulo ?? '').trim(), texto: (i?.texto ?? '').trim() }));

const habilidades = (lista: readonly LinhaHabilidade[] | undefined) =>
  (lista ?? []).map((h) => ({
    ano: (h?.ano ?? '').trim(),
    componente: (h?.componente ?? '').trim(),
    codigo: (h?.codigo ?? '').trim(),
    naoConsolidacao: numeroOuNulo(h?.naoConsolidacao),
    ate: numeroOuNulo(h?.ate),
  }));

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const chaves = (...objs: (object | null | undefined)[]) => [...new Set(objs.flatMap((o) => (o ? Object.keys(o) : [])))];

/**
 * O que gravar com `setDoc(ref, atualizacao, { merge: true })`: só os campos em que `atual`
 * difere de `original` (o que foi lido do banco). `null` quando não há mudança.
 * Textos e fotos vão campo a campo; listas (habilidades, relatos, recomendações) vão inteiras.
 */
export function montarAtualizacao(original: RevistaRascunho, atual: RevistaRascunho): Record<string, unknown> | null {
  const mudancas: Record<string, unknown> = {};

  const textos: Record<string, Record<string, string | null>> = {};
  for (const pagina of chaves(original.textos, atual.textos)) {
    const antes = original.textos?.[pagina];
    const depois = atual.textos?.[pagina];
    for (const campo of chaves(antes, depois)) {
      const valor = texto(depois?.[campo]);
      if (valor !== texto(antes?.[campo])) (textos[pagina] ??= {})[campo] = valor;
    }
  }
  if (Object.keys(textos).length) mudancas.textos = textos;

  const fotos: Record<string, unknown> = {};
  for (const pagina of chaves(original.fotos, atual.fotos)) {
    const depois = foto(atual.fotos?.[pagina]);
    if (!igual(depois, foto(original.fotos?.[pagina]))) fotos[pagina] = depois;
  }
  if (Object.keys(fotos).length) mudancas.fotos = fotos;

  const resultados: Record<string, unknown> = {};
  for (const chave of chaves(original.resultados, atual.resultados) as ChaveSimulado[]) {
    const depois = resultado(atual.resultados?.[chave]);
    if (!igual(depois, resultado(original.resultados?.[chave]))) resultados[chave] = depois;
  }
  if (Object.keys(resultados).length) mudancas.resultados = resultados;

  if (!igual(habilidades(atual.habilidades), habilidades(original.habilidades))) mudancas.habilidades = habilidades(atual.habilidades);
  if (!igual(itens(atual.relatos), itens(original.relatos))) mudancas.relatos = itens(atual.relatos);
  if (!igual(itens(atual.recomendacoes), itens(original.recomendacoes))) mudancas.recomendacoes = itens(atual.recomendacoes);

  return Object.keys(mudancas).length ? mudancas : null;
}

// ---------------------------------------------------------------------------
// Do aviso de falta ao campo do formulário
// ---------------------------------------------------------------------------

/**
 * Os endereços a procurar no formulário para um `Falta.campo`, do mais exato ao mais geral:
 * 'resultados.s4.redacao' → ['resultados.s4.redacao', 'resultados.s4', 'resultados'].
 */
export function enderecosDoCampo(campo: string): string[] {
  const partes = campo.split('.');
  return partes.map((_, i) => partes.slice(0, partes.length - i).join('.'));
}

/** Itens que não se preenchem na revista, e sim no cadastro do projeto. */
export const ehDoCadastro = (campo: string) => campo.startsWith('cadastro.');

/**
 * Revista: imprimir (salvar em PDF) não pode sair em branco nem com folha a mais.
 *
 * História (02/12/2026, entrega 2 da revista): a primeira impressão da revista saiu com
 * 10 folhas TODAS EM BRANCO. O globals.css tem, para a Linha do Tempo, uma regra de
 * impressão que esconde tudo (`body * { visibility: hidden }`) menos `.printable-area`.
 * A revista herdava o "escondido". Nada pegou antes porque nenhum teste imprime a página.
 * A correção: a própria revista se declara visível na impressão, sem mexer na regra global
 * (que a Linha do Tempo ainda usa).
 *
 * No protótipo, outro tropeço da mesma área: a página com 1123px não cabia na folha A4 e
 * criava uma folha em branco a cada página — por isso a altura de 296mm com !important.
 *
 * Teste de CSS, porque é onde o defeito mora. A conferência no navegador (10 folhas, nada
 * em branco) está no REGRESSOES.md.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = process.cwd();
const ler = (caminho: string) => readFileSync(join(raiz, caminho), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** O conteúdo de cada bloco `@media print { ... }` do CSS (contando as chaves). */
function blocosDeImpressao(css: string): string[] {
  const blocos: string[] = [];
  let i = css.indexOf('@media print');
  while (i !== -1) {
    const abre = css.indexOf('{', i);
    let nivel = 0;
    let j = abre;
    for (; j < css.length; j++) {
      if (css[j] === '{') nivel++;
      else if (css[j] === '}' && --nivel === 0) break;
    }
    blocos.push(css.slice(abre + 1, j));
    i = css.indexOf('@media print', j);
  }
  return blocos;
}

/** As declarações da regra cujo seletor é exatamente `seletor`, dentro de um bloco. */
function declaracoes(bloco: string, seletor: string): string {
  const regras = [...bloco.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const achada = regras.find(([, sel]) => sel.split(',').map((x) => x.trim()).includes(seletor));
  return achada ? achada[2] : '';
}

const REVISTA = 'src/components/revista/revista.module.css';

test('Revista: a regra global ainda esconde tudo na impressão (motivo da exceção da revista)', () => {
  const global = blocosDeImpressao(ler('src/app/globals.css')).join('\n');
  // Se um dia esta regra sumir, a exceção da revista pode sair junto — o teste avisa.
  assert.match(declaracoes(global, 'body *'), /visibility:\s*hidden/);
});

test('Revista: impressão não sai em branco — a revista se declara visível', () => {
  const impressao = blocosDeImpressao(ler(REVISTA)).join('\n');
  assert.ok(impressao, 'o CSS da revista precisa ter um bloco @media print');
  assert.match(declaracoes(impressao, '.revista'), /visibility:\s*visible/, '.revista precisa de visibility: visible');
  assert.match(declaracoes(impressao, '.revista *'), /visibility:\s*visible/, 'os filhos também (.revista *)');
});

test('Revista: na impressão cada página ocupa uma folha A4, sem folha em branco entre elas', () => {
  const pagina = declaracoes(blocosDeImpressao(ler(REVISTA)).join('\n'), '.pagina');
  assert.match(pagina, /min-height:\s*296mm\s*!important/, 'altura de uma folha (menos 1mm de folga), vencendo .molduraA4 .pagina');
  assert.match(pagina, /break-after:\s*page/);
  assert.match(declaracoes(blocosDeImpressao(ler(REVISTA)).join('\n'), '.pagina:last-child'), /break-after:\s*auto/);
});

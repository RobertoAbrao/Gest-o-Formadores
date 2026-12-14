/**
 * Travas do deploy (14/12/2026). A Vercel acha o check pelo NOME do job: renomear solta a
 * trava sem erro nenhum.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const ler = (arquivo: string) => readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n');

test('deploy: o job que a Vercel espera continua se chamando exatamente "CI"', () => {
  const ci = ler('.github/workflows/ci.yml');
  assert.match(ci, /\n  ci:\n(    #.*\n)*    name: CI\n/);
});

test('versão: toda versão do package.json tem entrada no CHANGELOG', () => {
  const { version } = JSON.parse(ler('package.json'));
  assert.ok(ler('CHANGELOG.md').includes(`## ${version} `), `falta "## ${version}" no CHANGELOG.md`);
});

// 14/12/2026: a bolinha da coluna "Concluída" sumiu do Acompanhamento. A cor era escrita em
// src/lib/fase-formacao.ts, pasta que o Tailwind não lia: a classe não era gerada, sem erro nenhum.
test('visual: o Tailwind lê src/lib, onde há cores de fase e de alerta', () => {
  const config = ler('tailwind.config.ts');
  assert.match(config, /'\.\/src\/lib\/\*\*\/\*\.\{[^}]*ts[^}]*\}'/);
});

test('tarefa agendada: cada caminho do vercel.json tem a rota que o responde', () => {
  const { crons } = JSON.parse(ler('vercel.json'));
  assert.ok(crons.length > 0);
  for (const { path } of crons) assert.ok(existsSync(`src/app${path}/route.ts`), `sem rota para ${path}`);
});

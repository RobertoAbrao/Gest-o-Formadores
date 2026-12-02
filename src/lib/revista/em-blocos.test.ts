/**
 * Revista: as avaliações de um projeto com muitas formações não podem deixar de carregar.
 * O Firestore recusa `where('formacaoId', 'in', lista)` com mais de 30 valores — por isso
 * a busca (use-dados-da-revista.ts) consulta em blocos de 30.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emBlocos, LIMITE_IN } from './em-blocos';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `f${i + 1}`);

test('Revista: até 30 formações vão numa consulta só', () => {
  assert.deepEqual(emBlocos(ids(1)).map((b) => b.length), [1]);
  assert.deepEqual(emBlocos(ids(30)).map((b) => b.length), [30]);
});

test('Revista: 31 ou mais formações viram várias consultas, nenhuma acima do limite', () => {
  assert.deepEqual(emBlocos(ids(31)).map((b) => b.length), [30, 1]);
  assert.deepEqual(emBlocos(ids(65)).map((b) => b.length), [30, 30, 5]);
  assert.ok(emBlocos(ids(200)).every((b) => b.length <= LIMITE_IN));
});

test('Revista: os blocos não perdem nem repetem formação, e mantêm a ordem', () => {
  assert.deepEqual(emBlocos(ids(65)).flat(), ids(65));
});

test('Revista: projeto sem formação não faz consulta (o `in` vazio também é recusado)', () => {
  assert.deepEqual(emBlocos([]), []);
});

test('Revista: tamanho de bloco inválido é erro, não laço infinito', () => {
  assert.throws(() => emBlocos(ids(3), 0), RangeError);
});

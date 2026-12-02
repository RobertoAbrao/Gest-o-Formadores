/**
 * Datas da revista: sempre o dia de Brasília, em qualquer máquina.
 * O CI roda em UTC; se o fuso vazasse, estes testes falhariam lá e passariam aqui.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { antesDeHoje, dataCurta, diaCivil, mesesEntre, periodoCurto } from './datas';

const d = (iso: string) => new Date(iso);

test('23h de 10/03 em Brasília (02h de 11/03 em UTC) ainda é dia 10/03', () => {
  assert.equal(diaCivil(d('2026-03-11T02:00:00Z')), '2026-03-10');
  assert.equal(dataCurta(d('2026-03-11T02:00:00Z')), '10/03/2026');
});

test('etapa que termina hoje ainda não "passou"; a de ontem, sim', () => {
  const hoje = d('2026-11-11T15:00:00Z');
  assert.equal(antesDeHoje(d('2026-11-11T12:00:00Z'), hoje), false);
  assert.equal(antesDeHoje(d('2026-11-10T12:00:00Z'), hoje), true);
});

test('período no estilo da revista', () => {
  assert.equal(periodoCurto(d('2026-09-03T12:00:00Z')), '03 set');
  assert.equal(periodoCurto(d('2026-09-03T12:00:00Z'), d('2026-09-03T12:00:00Z')), '03 set');
  assert.equal(periodoCurto(d('2026-03-07T12:00:00Z'), d('2026-03-10T12:00:00Z')), '07–10 mar');
  assert.equal(periodoCurto(d('2026-09-14T12:00:00Z'), d('2026-10-16T12:00:00Z')), '14 set–16 out');
  assert.equal(periodoCurto(d('2026-12-15T12:00:00Z'), d('2027-01-20T12:00:00Z')), '15 dez 2026–20 jan 2027');
  // Fim antes do início (dado digitado errado) não inventa período ao contrário.
  assert.equal(periodoCurto(d('2026-05-10T12:00:00Z'), d('2026-05-01T12:00:00Z')), '10 mai');
});

test('meses de acompanhamento: março a novembro são 8; dentro do mesmo mês conta 1', () => {
  assert.equal(mesesEntre(d('2026-03-07T12:00:00Z'), d('2026-11-11T12:00:00Z')), 8);
  assert.equal(mesesEntre(d('2026-03-07T12:00:00Z'), d('2026-03-20T12:00:00Z')), 1);
  assert.equal(mesesEntre(d('2026-11-01T12:00:00Z'), d('2027-02-01T12:00:00Z')), 3);
});

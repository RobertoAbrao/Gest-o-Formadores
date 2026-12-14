/**
 * Calendário, "Todos os Projetos" (14/12/2026). A impressão anterior mostrava só 6 eventos por
 * mês ("+ N eventos…") e o mesmo município aparecia duas vezes por causa da grafia.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarVisaoGeral, type EventoDoCalendario } from './visao-geral';

const d = (mes: number, dia: number, ano = 2026) => new Date(ano, mes - 1, dia);
const evento = (projectName: string, inicio: Date, fim = inicio, type = 'simulado', tooltip = 'Simulado 1') => ({
  projectName,
  type,
  tooltip,
  inicio,
  fim,
}) satisfies EventoDoCalendario;

test('calendário: nenhum evento some, mesmo com muitos no mesmo mês', () => {
  const muitos = Array.from({ length: 20 }, (_, i) => evento(`Cidade ${i}`, d(5, i + 1)));
  const v = montarVisaoGeral(muitos, 2026);
  assert.equal(v.meses[0].itens.length, 20);
  assert.equal(v.linhas.flatMap((l) => l.meses[4]).length, 20);
});

test('calendário: grafias diferentes do município viram uma linha só', () => {
  const v = montarVisaoGeral(
    [evento('SENGÉS', d(2, 1)), evento('Sengés', d(3, 1)), evento('MORRO DO CHAPÉU', d(3, 2))],
    2026
  );
  assert.deepEqual(v.linhas.map((l) => l.municipio), ['Morro do Chapéu', 'Sengés']);
});

test('calendário: período que atravessa o mês aparece nos dois, com seta, e uma vez na lista', () => {
  const v = montarVisaoGeral([evento('Ipê', d(2, 25), d(3, 3))], 2026);
  assert.deepEqual([v.linhas[0].meses[1][0].dias, v.linhas[0].meses[2][0].dias], ['25–28→', '←01–03']);
  assert.deepEqual(v.meses, [
    { mes: 1, itens: [{ periodo: '25/02 a 03/03', municipio: 'Ipê', tipo: 'simulado', titulo: 'Simulado 1' }] },
  ]);
  assert.equal(v.linhas[0].meses[1][0].sigla, 'Sim 1');
});

test('calendário: só o ano da tela entra; o que vem do ano anterior é cortado em janeiro', () => {
  const v = montarVisaoGeral(
    [evento('Ipê', d(5, 1, 2025)), evento('Ipê', d(12, 20, 2025), d(1, 5)), evento('Ipê', d(5, 1, 2027))],
    2026
  );
  assert.equal(v.meses.length, 1);
  assert.equal(v.linhas[0].meses[0][0].dias, '←01–05');
});

test('calendário: sem eventos não há linhas, e "Geral" fica por último', () => {
  assert.deepEqual(montarVisaoGeral([], 2026), { linhas: [], meses: [], tipos: [] });
  const v = montarVisaoGeral([evento('Geral', d(1, 1), d(1, 1), 'feriado', ''), evento('Zebu', d(1, 2))], 2026);
  assert.deepEqual(v.linhas.map((l) => l.municipio), ['Zebu', 'Geral']);
  assert.equal(v.meses[0].itens[0].titulo, 'Feriado');
});

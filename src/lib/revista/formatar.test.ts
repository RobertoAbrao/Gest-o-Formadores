/**
 * O jeito como os números e frases aparecem na revista — em português, como o município lê.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dataNumerica,
  entreDatas,
  faixaPercentual,
  fraseContinuidade,
  juntarComE,
  linhaFinaDevolutiva,
  linhaFinaImplantacao,
  nota,
  numero,
  percentual,
  textoEtapas,
} from './formatar';

test('números em pt-BR: milhar com ponto, decimal com vírgula', () => {
  assert.equal(numero(1606), '1.606');
  assert.equal(percentual(97), '97%');
  assert.equal(nota(4.5), '4,5');
  assert.equal(nota(5), '5,0');
  assert.equal(faixaPercentual(66.29), '66,29%');
  assert.equal(faixaPercentual(75), '75,00%');
  assert.equal(faixaPercentual(37.67, 38.69), '37,67–38,69%');
});

test('datas por extenso', () => {
  assert.equal(dataNumerica('2026-12-02'), '02/12/2026');
  assert.equal(entreDatas('2026-03-07', '2026-11-11'), 'Entre 7 de março e 11 de novembro de 2026');
  assert.equal(entreDatas('2026-12-15', '2027-01-20'), 'Entre 15 de dezembro de 2026 e 20 de janeiro de 2027');
  assert.equal(entreDatas('2026-09-03', '2026-09-03'), 'Em 3 de setembro de 2026');
});

test('listas e plural', () => {
  assert.equal(juntarComE([]), '');
  assert.equal(juntarComE(['a']), 'a');
  assert.equal(juntarComE(['a', 'b', 'c']), 'a, b e c');
});

test('frase do panorama sai dos números do ciclo, no singular e no plural', () => {
  assert.equal(
    fraseContinuidade({
      periodo: { inicio: '2026-03-07', fim: '2026-11-11' },
      marcos: 6,
      composicao: { implantacoes: 1, simulados: 4, devolutivas: 1, outras: 0 },
    }),
    'Entre 7 de março e 11 de novembro de 2026, a rede percorreu 6 marcos: 1 implantação, 4 aplicações de simulado e 1 devolutiva.',
  );
  assert.equal(fraseContinuidade({ periodo: null, marcos: 0, composicao: { implantacoes: 0, simulados: 0, devolutivas: 0, outras: 0 } }), null);
});

test('linhas finas montadas dos números, sem inventar o que não há', () => {
  assert.equal(linhaFinaImplantacao(43, 98), '43 profissionais participaram da formação de implantação, gerando 98 avaliações.');
  assert.equal(linhaFinaImplantacao(1, 1), '1 profissional participou da formação de implantação, gerando 1 avaliação.');
  assert.equal(linhaFinaImplantacao(null, 12), 'A formação de implantação gerou 12 avaliações.');
  assert.equal(linhaFinaImplantacao(null, 0), null);
  assert.equal(linhaFinaDevolutiva('03/09/2026', 58), 'Em 03/09/2026, o encontro reuniu 58 participantes.');
  assert.equal(linhaFinaDevolutiva('03/09/2026', null), 'Encontro realizado em 03/09/2026.');
});

test('eixo Adesão da capa', () => {
  assert.equal(textoEtapas(6, 6), 'Todas as 6 etapas planejadas realizadas');
  assert.equal(textoEtapas(3, 6), '3 de 6 etapas realizadas');
  assert.equal(textoEtapas(1, 1), 'A etapa planejada foi realizada');
});

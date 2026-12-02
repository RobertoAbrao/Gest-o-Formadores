/**
 * Números das avaliações que vão para a revista (97%, 4,5/5…).
 * A regra que mais importa: a revista não arredonda para "todos aprovaram" quando alguém
 * não aprovou — nem para "ninguém" quando alguém aprovou.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Avaliacao } from '@/lib/types';
import { calcularIndicadores, mediaHonesta, percentualHonesto } from './indicadores';

test('percentual: 97 de 100 é 97%; ninguém respondeu é "sem dado", não 0%', () => {
  assert.equal(percentualHonesto(97, 100), 97);
  assert.equal(percentualHonesto(0, 10), 0);
  assert.equal(percentualHonesto(10, 10), 100);
  assert.equal(percentualHonesto(0, 0), null);
});

test('percentual: 199 de 200 mostra 99%, não 100%; 1 de 300 mostra 1%, não 0%', () => {
  assert.equal(percentualHonesto(199, 200), 99);
  assert.equal(percentualHonesto(1, 300), 1);
});

test('média: uma casa decimal; 4,99 com alguma nota 4 mostra 4,9, não 5,0', () => {
  assert.equal(mediaHonesta([5, 5, 4]), 4.7);
  assert.equal(mediaHonesta([...Array(99).fill(5), 4]), 4.9);
  assert.equal(mediaHonesta([5, 5, 5]), 5);
  assert.equal(mediaHonesta([...Array(99).fill(1), 2]), 1.1);
  assert.equal(mediaHonesta([]), null);
});

const avaliacao = (extra: Partial<Avaliacao>): Avaliacao =>
  ({
    id: Math.random().toString(36),
    formacaoId: 'f1',
    materialAtendeExpectativa: 'Sim',
    avaliacaoRelevancia: 'Ótima',
    avaliacaoAssuntos: 'Fundamentais',
    avaliacaoOrganizacao: 'Boa',
    avaliacaoEditora: '5',
    avaliacaoFormador: '5',
    ...extra,
  }) as Avaliacao;

test('indicadores: "Parcialmente" não conta como material que atende; "Pouco relevantes" é o único "não" dos assuntos', () => {
  const r = calcularIndicadores([
    avaliacao({}),
    avaliacao({ materialAtendeExpectativa: 'Parcialmente', avaliacaoAssuntos: 'Relevantes' }),
    avaliacao({ materialAtendeExpectativa: 'Não', avaliacaoAssuntos: 'Pouco relevantes', avaliacaoRelevancia: 'Ruim' }),
    avaliacao({ avaliacaoOrganizacao: 'Ruim', avaliacaoEditora: '3', avaliacaoFormador: '4' }),
  ]);
  assert.deepEqual(r, {
    respostas: 4,
    materialAtende: 50,
    relevanciaOtimaBoa: 75,
    conteudosRelevantes: 75,
    organizacaoOtimaBoa: 75,
    notaFormadores: 4.8,
    notaEditora: 4.5,
  });
});

test('indicadores: avaliação antiga sem a pergunta (ou com valor estranho) não entra na conta daquela pergunta', () => {
  const r = calcularIndicadores([
    avaliacao({ avaliacaoFormador: undefined }),
    avaliacao({ avaliacaoFormador: '3', materialAtendeExpectativa: 'Talvez' as Avaliacao['materialAtendeExpectativa'] }),
  ]);
  assert.equal(r.notaFormadores, 3, 'só uma nota de formador foi dada');
  assert.equal(r.materialAtende, 100, 'a resposta "Talvez" não é válida e fica de fora');
  assert.equal(r.respostas, 2);
});

test('sem avaliação nenhuma, todo indicador é "sem dado"', () => {
  assert.deepEqual(calcularIndicadores([]), {
    respostas: 0,
    materialAtende: null,
    relevanciaOtimaBoa: null,
    conteudosRelevantes: null,
    organizacaoOtimaBoa: null,
    notaFormadores: null,
    notaEditora: null,
  });
});

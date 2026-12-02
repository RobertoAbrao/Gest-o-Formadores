/**
 * Revista digital — formulário de preenchimento (entrega 3, 02/12/2026).
 *
 * O ponto mais delicado é a gravação: qualquer administrador edita a revista, e duas pessoas
 * (hoje Alessandra e Kelly) podem preencher a mesma ao mesmo tempo. Gravar o rascunho
 * inteiro faria quem salva por último apagar o que a outra escreveu — por isso só o que
 * mudou é gravado, e os testes abaixo travam isso.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarEdicao } from './montar-edicao';
import {
  comFoto,
  comResultado,
  comTexto,
  ehDoCadastro,
  enderecosDoCampo,
  habilidadesDoFormulario,
  lerPercentual,
  montarAtualizacao,
  rascunhoDoDocumento,
  recomendacoesDoFormulario,
  relatosDoFormulario,
  textoDoPercentual,
} from './rascunho';
import type { RevistaRascunho } from './tipos';

// ---------------------------------------------------------------------------
// Percentual digitado
// ---------------------------------------------------------------------------

test('Revista: percentual aceita vírgula, ponto e o sinal de %', () => {
  assert.deepEqual(lerPercentual('66,29'), { valor: 66.29, erro: null });
  assert.deepEqual(lerPercentual('66.29'), { valor: 66.29, erro: null });
  assert.deepEqual(lerPercentual(' 75 % '), { valor: 75, erro: null });
  assert.deepEqual(lerPercentual('0'), { valor: 0, erro: null });
  assert.deepEqual(lerPercentual('100'), { valor: 100, erro: null });
});

test('Revista: percentual vazio não é erro (só fica faltando)', () => {
  assert.deepEqual(lerPercentual(''), { valor: null, erro: null });
  assert.deepEqual(lerPercentual('   '), { valor: null, erro: null });
});

test('Revista: percentual fora de 0 a 100 ou que não é número mostra erro e não grava', () => {
  for (const ruim of ['100,01', '120', '-5', 'abc', '66,2,9', '1.000,5']) {
    const lido = lerPercentual(ruim);
    assert.equal(lido.valor, null, ruim);
    assert.ok(lido.erro, `"${ruim}" deveria dar erro`);
  }
});

test('Revista: o percentual salvo volta ao campo com vírgula', () => {
  assert.equal(textoDoPercentual(66.29), '66,29');
  assert.equal(textoDoPercentual(75), '75');
  assert.equal(textoDoPercentual(null), '');
  assert.equal(textoDoPercentual(undefined), '');
});

// ---------------------------------------------------------------------------
// Gravação: só o que mudou
// ---------------------------------------------------------------------------

const BANCO: RevistaRascunho = {
  textos: { capa: { manchete: 'Manchete salva', abertura: 'Abertura salva' } },
  fotos: { capa: { anexoId: 'f1', autorizada: true, legenda: 'Legenda' } },
  resultados: { s1: { redacao: 72, simulados: 82 } },
  relatos: [{ titulo: 'Plataforma', texto: 'Intuitiva' }],
};

test('Revista: salvar sem mudar nada não grava nada', () => {
  assert.equal(montarAtualizacao(BANCO, BANCO), null);
  assert.equal(montarAtualizacao({}, {}), null);
});

test('Revista: duas pessoas em campos diferentes — salvar um campo não regrava os outros', () => {
  // Kelly só mexeu na manchete. A abertura (que Alessandra pode estar mudando) não vai junto.
  const atual = comTexto(BANCO, 'capa', 'manchete', 'Manchete nova');
  assert.deepEqual(montarAtualizacao(BANCO, atual), { textos: { capa: { manchete: 'Manchete nova' } } });
});

test('Revista: apagar um texto grava vazio (null), e espaço em branco conta como vazio', () => {
  assert.deepEqual(montarAtualizacao(BANCO, comTexto(BANCO, 'capa', 'abertura', '   ')), { textos: { capa: { abertura: null } } });
  // Só espaço a mais em volta do mesmo texto não é mudança.
  assert.equal(montarAtualizacao(BANCO, comTexto(BANCO, 'capa', 'manchete', '  Manchete salva  ')), null);
});

test('Revista: texto de página nova (devolutiva-d1) grava com a chave sem ponto', () => {
  const atual = comTexto(BANCO, 'devolutiva-d1', 'impacto', 'Impacto');
  assert.deepEqual(montarAtualizacao(BANCO, atual), { textos: { 'devolutiva-d1': { impacto: 'Impacto' } } });
});

test('Revista: foto vai inteira e sem undefined (o Firestore recusa undefined)', () => {
  const atual = comFoto(BANCO, 'conclusao', { anexoId: 'f9', autorizada: false });
  assert.deepEqual(montarAtualizacao(BANCO, atual), { fotos: { conclusao: { anexoId: 'f9', autorizada: false, legenda: null } } });
  assert.deepEqual(montarAtualizacao(BANCO, comFoto(BANCO, 'capa', null)), { fotos: { capa: null } });
});

test('Revista: marcar a autorização da foto é uma mudança gravada', () => {
  const atual = comFoto(BANCO, 'capa', { anexoId: 'f1', autorizada: false, legenda: 'Legenda' });
  assert.deepEqual(montarAtualizacao(BANCO, atual), { fotos: { capa: { anexoId: 'f1', autorizada: false, legenda: 'Legenda' } } });
});

test('Revista: resultado de um simulado grava só aquele simulado', () => {
  const atual = comResultado(comResultado(BANCO, 's4', 'redacao', 80), 's4', 'simulados', 86);
  assert.deepEqual(montarAtualizacao(BANCO, atual), { resultados: { s4: { redacao: 80, simulados: 86 } } });
  // Metade preenchida também grava (a outra metade continua faltando na revista).
  assert.deepEqual(montarAtualizacao(BANCO, comResultado(BANCO, 's2', 'redacao', 60)), { resultados: { s2: { redacao: 60, simulados: null } } });
});

test('Revista: listas (relatos, recomendações, habilidades) vão inteiras quando mudam', () => {
  const relatos = [...BANCO.relatos!, { titulo: 'Livros', texto: 'Práticos' }];
  assert.deepEqual(montarAtualizacao(BANCO, { ...BANCO, relatos }), { relatos });
  const habilidades = [{ ano: '4º ano', componente: 'LP', codigo: 'EF04LP15', naoConsolidacao: 66.29 }];
  assert.deepEqual(montarAtualizacao(BANCO, { ...BANCO, habilidades }), {
    habilidades: [{ ano: '4º ano', componente: 'LP', codigo: 'EF04LP15', naoConsolidacao: 66.29, ate: null }],
  });
});

test('Revista: o que se grava, relido, monta a mesma revista que estava na tela', () => {
  const projeto = {
    id: 'p', municipio: 'Município Exemplo', uf: 'UF', brasaoId: null, qtdAlunos: 100,
    implantacoes: [], simulados: {}, devolutivas: {}, diagnostica: { data: null },
  } as unknown as Parameters<typeof montarEdicao>[0]['projeto'];
  const hoje = new Date('2026-12-02T15:00:00Z');
  const tela = comTexto(comTexto({}, 'capa', 'manchete', ' Manchete '), 'conclusao', 'texto', 'Balanço');
  const gravado = montarAtualizacao({}, tela)!;
  const relido = rascunhoDoDocumento(JSON.parse(JSON.stringify(gravado)));
  const montar = (rascunho: RevistaRascunho) => montarEdicao({ projeto, anexos: [], formacoes: [], avaliacoes: [], rascunho, hoje });
  assert.deepEqual(montar(relido), montar(tela));
});

// ---------------------------------------------------------------------------
// Leitura do documento e formulário
// ---------------------------------------------------------------------------

test('Revista: documento do banco com campo estranho ou de tipo errado não quebra o formulário', () => {
  assert.deepEqual(rascunhoDoDocumento(undefined), {});
  assert.deepEqual(rascunhoDoDocumento({ textos: 'x', relatos: {}, atualizadoPor: { nome: 'A' } }), {});
  assert.deepEqual(rascunhoDoDocumento({ relatos: [{ titulo: 'a', texto: 'b' }] }), { relatos: [{ titulo: 'a', texto: 'b' }] });
});

test('Revista: o formulário sempre mostra as 4 recomendações, e ao menos uma linha de relato e de habilidade', () => {
  assert.equal(recomendacoesDoFormulario({}).length, 4);
  assert.equal(recomendacoesDoFormulario({ recomendacoes: [{ titulo: 'a', texto: 'b' }] })[0].titulo, 'a');
  assert.equal(relatosDoFormulario({}).length, 1);
  assert.equal(habilidadesDoFormulario({}).length, 1);
});

test('Revista: do aviso de falta ao campo — procura do endereço exato ao mais geral', () => {
  assert.deepEqual(enderecosDoCampo('resultados.s4.redacao'), ['resultados.s4.redacao', 'resultados.s4', 'resultados']);
  assert.deepEqual(enderecosDoCampo('fotos.devolutiva-d1'), ['fotos.devolutiva-d1', 'fotos']);
  assert.deepEqual(enderecosDoCampo('relatos'), ['relatos']);
});

test('Revista: brasão, alunos e materiais se preenchem no cadastro do projeto, não na revista', () => {
  assert.equal(ehDoCadastro('cadastro.brasao'), true);
  assert.equal(ehDoCadastro('textos.capa.manchete'), false);
});

/**
 * Regressão — imagem aparece na Linha do Tempo, mas não no formulário para excluir
 * (achado em 02/12/2026, caso Sengés, projeto do Sabe Brasil).
 *
 * Sintoma: na Devolutiva 1 a Linha do Tempo mostrava 6 imagens; o "Cronograma de
 * Devolutivas" do formulário listava só 3 com a lixeira. As outras 3 não tinham como sair.
 *
 * Causa: o anexo nasce com `projetoId` + `etapa` na hora do upload, mas o id dele só
 * entra em `devolutivas.d1.anexosIds` quando alguém clica em Salvar no projeto — e o
 * upload nem marca o formulário como alterado, então o Salvar fica desabilitado e fechar
 * não avisa. A Linha do Tempo acha o anexo pela etapa; o formulário procurava só pelos
 * ids. Toda imagem enviada sem salvar o projeto depois ficava visível e impossível de
 * excluir pelo formulário.
 *
 * Por que nada pegou: as duas telas tinham cada uma a sua regra de "anexos da etapa", e
 * nenhum teste comparava uma com a outra. O segundo teste abaixo fecha a categoria: o
 * que a Linha do Tempo mostra numa etapa, o formulário tem de listar para excluir.
 *
 * Datas ao meio-dia UTC: o dia é o mesmo em qualquer fuso do Brasil (teste determinístico).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Timestamp } from 'firebase/firestore';
import type { Anexo, ProjetoImplatancao } from '@/lib/types';
import { buildDefaultValues } from '@/components/projetos/projeto-form-schema';
import { montarLinhaDoTempo } from './linha-do-tempo';
import { anexosDaEtapaNoFormulario } from './anexos-da-etapa';

const dia = (iso: string) => Timestamp.fromDate(new Date(`${iso}T12:00:00Z`));
const anexo = (id: string, etapa?: string): Anexo => ({
  id,
  ...(etapa ? { etapa } : {}),
  nome: `${id}.jpeg`,
  url: `data:image/jpeg;base64,${id}`,
  dataUpload: dia('2026-11-25'),
  projetoId: 'senges',
});

const projeto = (extra: Partial<ProjetoImplatancao>): ProjetoImplatancao =>
  ({ id: 'senges', municipio: 'Sengés', uf: 'PR', dataMigracao: null, ...extra }) as ProjetoImplatancao;

/** Os ids que o formulário guarda para a etapa — o mesmo caminho que `getAnexosForEtapa` lê. */
function idsNoFormulario(projetoDoBanco: ProjetoImplatancao, etapa: string): string[] {
  let valor: unknown = buildDefaultValues(projetoDoBanco);
  for (const parte of `${etapa}.anexosIds`.split('.')) valor = (valor as Record<string, unknown> | undefined)?.[parte];
  return (valor as string[] | undefined) || [];
}

const listaNoFormulario = (p: ProjetoImplatancao, anexos: Anexo[], etapa: string) =>
  anexosDaEtapaNoFormulario(anexos, etapa, idsNoFormulario(p, etapa)).map((a) => a.id);

test('Sengés 02/12/2026: imagem da Devolutiva 1 enviada sem salvar o projeto aparece no formulário para excluir', () => {
  const p = projeto({
    devolutivas: { d1: { dataInicio: dia('2026-08-03'), dataFim: dia('2026-08-03'), detalhes: 'Simulado 1 + 2', anexosIds: ['salva-1', 'salva-2', 'salva-3'] } },
  } as unknown as Partial<ProjetoImplatancao>);
  const anexos = ['salva-1', 'salva-2', 'salva-3', 'sem-salvar-1', 'sem-salvar-2', 'sem-salvar-3'].map((id) => anexo(id, 'devolutivas.d1'));

  // A Linha do Tempo já mostrava as 6 — é a referência do que existe na etapa.
  const marco = montarLinhaDoTempo(p, anexos).find((m) => m.chave === 'devolutivas.d1');
  assert.equal(marco?.anexos.length, 6);

  assert.deepEqual(listaNoFormulario(p, anexos, 'devolutivas.d1'), [
    'salva-1', 'salva-2', 'salva-3', 'sem-salvar-1', 'sem-salvar-2', 'sem-salvar-3',
  ]);
});

test('em toda etapa, o que a Linha do Tempo mostra o formulário lista para excluir', () => {
  // Uma etapa de cada tipo, com data (sem data a Linha do Tempo não mostra), e em cada
  // uma um anexo salvo no projeto e outro só com a etapa (enviado sem salvar depois).
  const p = projeto({
    implantacoes: [
      { titulo: 'Urbana', dataInicio: dia('2026-03-02'), anexosIds: ['impl0-salvo'] },
      { titulo: 'Campo', dataInicio: dia('2026-03-09'), anexosIds: [] },
    ],
    diagnostica: { data: dia('2026-04-01'), ok: true, detalhes: '', anexosIds: ['diag-salvo'] },
    simulados: Object.fromEntries([1, 2, 3, 4].map((i) => [`s${i}`, { dataInicio: dia(`2026-0${4 + i}-10`), anexosIds: [`s${i}-salvo`] }])),
    devolutivas: Object.fromEntries([1, 2, 3, 4].map((i) => [`d${i}`, { dataInicio: dia(`2026-0${4 + i}-20`), anexosIds: [`d${i}-salvo`] }])),
    eventosAdicionais: [{ titulo: 'Visita', data: dia('2026-10-05'), detalhes: '', anexosIds: ['evento-salvo'] }],
  } as unknown as Partial<ProjetoImplatancao>);

  const anexos: Anexo[] = [
    anexo('impl0-salvo', 'implantacoes.0'),
    anexo('impl0-sem-salvar', 'implantacoes.0'),
    anexo('impl0-nome-antigo', 'implantacao'), // etapa como era gravada antes de 03/2026
    anexo('impl1-sem-salvar', 'implantacoes.1'),
    anexo('diag-salvo', 'diagnostica'),
    anexo('diag-sem-salvar', 'diagnostica'),
    ...[1, 2, 3, 4].flatMap((i) => [anexo(`s${i}-salvo`, `simulados.s${i}`), anexo(`s${i}-sem-salvar`, `simulados.s${i}`)]),
    ...[1, 2, 3, 4].flatMap((i) => [anexo(`d${i}-salvo`, `devolutivas.d${i}`), anexo(`d${i}-sem-salvar`, `devolutivas.d${i}`)]),
    anexo('evento-salvo', 'eventosAdicionais.0'),
  ];

  // A Linha do Tempo chama o evento de `eventos.N`; o formulário, de `eventosAdicionais.N`.
  // Migração e marco final não têm anexo no formulário.
  const marcos = montarLinhaDoTempo(p, anexos).filter((m) => m.chave !== 'final' && m.chave !== 'migracao');
  const etapaNoFormulario = (chave: string) => chave.replace(/^eventos\./, 'eventosAdicionais.');

  // Garante que o teste não passa por vazio: todas as etapas entraram na comparação.
  assert.deepEqual(marcos.map((m) => m.chave).sort(), [
    'devolutivas.d1', 'devolutivas.d2', 'devolutivas.d3', 'devolutivas.d4',
    'diagnostica', 'eventos.0', 'implantacoes.0', 'implantacoes.1',
    'simulados.s1', 'simulados.s2', 'simulados.s3', 'simulados.s4',
  ]);

  const faltando: Record<string, string[]> = {};
  for (const marco of marcos) {
    const etapa = etapaNoFormulario(marco.chave);
    const noFormulario = new Set(listaNoFormulario(p, anexos, etapa));
    const ausentes = marco.anexos.map((a) => a.id!).filter((id) => !noFormulario.has(id));
    if (ausentes.length > 0) faltando[etapa] = ausentes;
  }
  assert.deepEqual(faltando, {}, 'imagens que aparecem na Linha do Tempo e não no formulário');
});

test('cada etapa lista só os seus anexos, uma vez cada, e o anexo antigo sem etapa continua pelo id', () => {
  const p = projeto({
    devolutivas: { d1: { dataInicio: dia('2026-08-03'), anexosIds: ['d1-salvo', 'antigo-sem-etapa'] } },
  } as unknown as Partial<ProjetoImplatancao>);
  const anexos = [
    anexo('d1-salvo', 'devolutivas.d1'), // achado pelos dois caminhos: aparece uma vez
    anexo('antigo-sem-etapa'),
    anexo('da-d2', 'devolutivas.d2'),
    anexo('do-simulado', 'simulados.s1'),
    anexo('impl1', 'implantacoes.1'),
  ];
  assert.deepEqual(listaNoFormulario(p, anexos, 'devolutivas.d1'), ['d1-salvo', 'antigo-sem-etapa']);
  assert.deepEqual(listaNoFormulario(p, anexos, 'devolutivas.d3'), []);
  // `implantacao` (nome antigo) só vale para a 1ª implantação, nunca para a 2ª.
  assert.deepEqual(anexosDaEtapaNoFormulario([anexo('x', 'implantacao')], 'implantacoes.1', []), []);
  assert.deepEqual(anexosDaEtapaNoFormulario([anexo('x', 'implantacao')], 'implantacoes.0', []).map((a) => a.id), ['x']);
  assert.deepEqual(anexosDaEtapaNoFormulario(anexos, 'devolutivas.d1', undefined), anexos.slice(0, 1));
});

import type { Anexo } from '@/lib/types';

/**
 * Anexos que o formulário do projeto lista (com a lixeira) numa etapa.
 *
 * Acha pelos dois caminhos, sem repetir — os mesmos da Linha do Tempo:
 *  - pela etapa gravada no próprio anexo (`devolutivas.d1`, `simulados.s2`...) — vale
 *    assim que o upload termina;
 *  - pelos ids em `<etapa>.anexosIds` — que só entram quando alguém clica em Salvar no
 *    projeto. Cobre também anexo antigo que não guardou a etapa.
 *
 * Até 02/12/2026 o formulário só olhava os ids: imagem enviada sem salvar o projeto
 * aparecia na Linha do Tempo e não tinha como ser excluída (caso Sengés).
 *
 * Exceções:
 *  - 1ª implantação: aceita também `implantacao`, o nome antigo da etapa (igual a
 *    `anexosDaImplantacao`, que a Linha do Tempo usa).
 *  - evento adicional: só pelos ids, como na Linha do Tempo. A etapa do evento é a
 *    posição dele na lista (`eventosAdicionais.N`), que muda quando um evento é removido.
 *
 * O teste `anexos-da-etapa.test.ts` garante que o que a Linha do Tempo mostra numa
 * etapa aparece aqui — se mudar uma das regras, o teste acusa.
 */
export function anexosDaEtapaNoFormulario(anexos: Anexo[], etapa: string, anexosIds: string[] | null | undefined): Anexo[] {
  const ids = anexosIds || [];
  const porId = (a: Anexo) => !!a.id && ids.includes(a.id);

  if (etapa.startsWith('eventosAdicionais.')) return anexos.filter(porId);

  const nomes = etapa === 'implantacao' || etapa === 'implantacoes.0' ? ['implantacoes.0', 'implantacao'] : [etapa];
  return anexos.filter((a) => (!!a.etapa && nomes.includes(a.etapa)) || porId(a));
}

/**
 * Itens do checklist de uma formação.
 *
 * Saiu de `detalhes-formacao.tsx` para o card do quadro também mostrar o progresso
 * ("Checklist 14/36") sem abrir o modal. A ordem é a combinada com os assessores.
 * Os `id`s são chaves gravadas em `formacao.checklist` — renomear um id faz o item
 * aparecer desmarcado em todas as formações.
 */

import { diaEmBrasilia } from '@/lib/agenda-google/dia';
import type { ChecklistItem, FormadorStatus, Formacao } from '@/lib/types';

export type FaseChecklist = 'antes' | 'dia' | 'apos';

export const CHECKLIST_ITENS: { id: string; label: string; phase: FaseChecklist }[] = [
    // 1. Definições Iniciais (O esqueleto do evento)
    { id: 'antes_levantarParticipantes', label: 'Levantar o quantitativo de participantes', phase: 'antes' },
    { id: 'antes_marcarData', label: 'Marcar data da formação (quantos dias são necessários)', phase: 'antes' },
    { id: 'antes_verificarLocal', label: 'Verificar o local de curso', phase: 'antes' },
    { id: 'antes_elaborarProgramacao', label: 'Elaborar a programação e a ficha de curso para o município', phase: 'antes' },
    { id: 'antes_levantarFormadores', label: 'Levantar o número de formadores necessários', phase: 'antes' },
    { id: 'antes_definirAssessor', label: 'Definir um assessor para acompanhar o evento', phase: 'antes' },
    { id: 'antes_contatoFormadores', label: 'Entrar em contato com os formadores', phase: 'antes' },
    { id: 'antes_enviarFichaCurso', label: 'Enviar ficha de curso', phase: 'antes' },
    { id: 'antes_solicitarBrindes', label: 'Solicitar brindes para a logística', phase: 'antes' },
    { id: 'antes_verificarCoffee', label: 'Verificar quem ficará responsável pelo coffee', phase: 'antes' },

    // 2. Divulgação (Com data, local e programação prontos, já pode divulgar)
    { id: 'antes_divulgarEvento', label: 'Entrar em contato com o pessoal do marketing', phase: 'antes' },

    // 3. Equipe e Logística de Viagem
    { id: 'antes_pedirPassagens', label: 'Pedir passagens', phase: 'antes' },
    { id: 'antes_pedirHospedagens', label: 'Pedir hospedagens', phase: 'antes' },
    { id: 'antes_confirmarPagamentoDiarias', label: 'Confirmar se o pagamento das diárias foi efetuado', phase: 'antes' },

    // 4. Infraestrutura Detalhada do Local
    { id: 'antes_verificarEquipamentos', label: 'Verificar os equipamentos necessários (computador, som, projetor)', phase: 'antes' },
    { id: 'antes_verificarInternet', label: 'Verificar se há internet no local', phase: 'antes' },

    // 5. Materiais de Apoio e Alinhamento Final
    { id: 'antes_atualizarApresentacaoAvaliacao', label: 'Atualizar a apresentação com o QRCode da avaliação', phase: 'antes' },
    { id: 'antes_municipioSlideAtualizado', label: 'Slide atualizado', phase: 'antes' },
    { id: 'antes_reuniaoFormadores', label: 'Fazer reunião com formadores para passar a apresentação e orientações do marketing', phase: 'antes' },
    { id: 'antes_selecionarBanners', label: 'Selecionar os banners para o evento', phase: 'antes' },

    { id: 'dia_testarSistema', label: 'Testar sistema de luz e som com a equipe técnica', phase: 'dia' },
    { id: 'dia_disponibilizarWifi', label: 'Disponibilizar acessos ao wi-fi', phase: 'dia' },
    { id: 'dia_repassarDetalhes', label: 'Repassar últimos detalhes com equipe de recepção do município', phase: 'dia' },
    { id: 'dia_registrarPresenca', label: 'Registrar presença do participante por meio do QRCode e entregar o brinde', phase: 'dia' },
    { id: 'dia_disponibilizarAgua', label: 'Disponibilizar água e copo aos formadores', phase: 'dia' },
    { id: 'dia_desenvolverMarketing', label: 'Desenvolver ações de marketing', phase: 'dia' },
    { id: 'dia_gerenciarDemandas', label: 'Acompanhar e gerenciar qualquer demanda que possa surgir', phase: 'dia' },
    { id: 'dia_organizarHorarios', label: 'Organizar e passar os horários de início, pausa do café e finalização do evento', phase: 'dia' },

    { id: 'apos_leituraAvaliacoes', label: 'Ler as avaliações do encontro', phase: 'apos' },
    { id: 'apos_solicitarRelatorio', label: 'Solicitar relatório de curso aos formadores', phase: 'apos' },
    { id: 'apos_solicitarImagens', label: 'Solicitar imagens para os formadores', phase: 'apos' },
    { id: 'apos_enviarInstrucoesNF', label: 'Enviar instruções para a nota fiscal dos formadores', phase: 'apos' },
    { id: 'apos_emailAgradecimento', label: 'Enviar e-mail de agradecimento para palestrantes, formadores e autoridades', phase: 'apos' },
    { id: 'apos_enviarFormularioMunicipio', label: 'Enviar formulário para o município avaliar a formação', phase: 'apos' },
    { id: 'apos_arquivarMateriais', label: 'Arquivar fotos, vídeos e relatórios', phase: 'apos' },
    { id: 'apos_enviarAvaliacaoIndividual', label: 'Enviar avaliação individual', phase: 'apos' },
];

type ValorDoItem = ChecklistItem | boolean | undefined;

/** Formações antigas gravaram `true`/`false`; as novas, `{ checked, observation }`. */
export function itemMarcado(valor: ValorDoItem): boolean {
  if (typeof valor === 'object' && valor !== null) return !!valor.checked;
  return !!valor;
}

export function itemNaoSeAplica(valor: ValorDoItem): boolean {
  return typeof valor === 'object' && valor !== null && !!valor.naoSeAplica;
}

/** Resolvido = feito, ou dito que não se aplica. É o que libera a conclusão e cala o aviso. */
export const itemResolvido = (valor: ValorDoItem): boolean => itemMarcado(valor) || itemNaoSeAplica(valor);

/**
 * O item como vai para o banco depois de uma mudança. O item é gravado inteiro, então o que
 * não mudou precisa ir junto: salvar a observação não pode apagar o "Não se aplica".
 */
export function mudarItem(atual: ValorDoItem, mudanca: Partial<ChecklistItem>): ChecklistItem {
  return {
    checked: itemMarcado(atual),
    observation: (typeof atual === 'object' && atual !== null && atual.observation) || '',
    naoSeAplica: itemNaoSeAplica(atual),
    ...mudanca,
  };
}

export function itensPendentes(f: Pick<Formacao, 'checklist'>, fase?: FaseChecklist) {
  return CHECKLIST_ITENS.filter((i) => (!fase || i.phase === fase) && !itemResolvido(f.checklist?.[i.id]));
}

export function progressoChecklist(
  f: Pick<Formacao, 'checklist'>,
  fase?: FaseChecklist
): { feitos: number; total: number } {
  const total = fase ? CHECKLIST_ITENS.filter((i) => i.phase === fase).length : CHECKLIST_ITENS.length;
  return { feitos: total - itensPendentes(f, fase).length, total };
}

// ---------------------------------------------------------------------------
// Trava da conclusão (14/12/2026)
// ---------------------------------------------------------------------------

/**
 * A trava e as cobranças de "antes" e "no dia" valem para formações que começam a partir
 * deste dia. As anteriores, inclusive a Devolutiva 2 de Sumaré (14/12), ficaram como estavam.
 */
export const INICIO_DA_TRAVA = '2026-12-15';

type DatasDaFormacao = Pick<Formacao, 'dataInicio' | 'dataFim'>;

/** Início e fim em `yyyy-MM-dd`. Só uma data preenchida vale para as duas. */
export function diasDaFormacao(f: DatasDaFormacao): { inicio: string; fim: string } | null {
  const inicio = f.dataInicio ?? f.dataFim;
  if (!inicio) return null;
  return { inicio: diaEmBrasilia(inicio.toDate()), fim: diaEmBrasilia((f.dataFim ?? inicio).toDate()) };
}

const ENCERRADOS: FormadorStatus[] = ['concluido', 'arquivado'];

/**
 * Por que a formação não pode ser concluída (ou arquivada) agora; `null` se pode.
 * Quem já está concluída ou arquivada não é travada de novo.
 */
export function bloqueioDaMudanca(
  f: Pick<Formacao, 'status' | 'dataInicio' | 'dataFim' | 'checklist'>,
  novoStatus: FormadorStatus
): string | null {
  if (!ENCERRADOS.includes(novoStatus) || ENCERRADOS.includes(f.status)) return null;
  const dias = diasDaFormacao(f);
  if (dias && dias.inicio < INICIO_DA_TRAVA) return null;
  const faltam = itensPendentes(f).length;
  if (faltam === 0) return null;
  return `${faltam === 1 ? 'Falta 1 item' : `Faltam ${faltam} itens`} do checklist. Marque cada um como feito ou "Não se aplica".`;
}

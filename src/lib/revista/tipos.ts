import type { TipoMarco } from '@/lib/projetos/linha-do-tempo';
import type { TextosDe } from './espelho';
import type { Indicadores } from './indicadores';

export type ChaveSimulado = 's1' | 's2' | 's3' | 's4';

// ---------------------------------------------------------------------------
// O RASCUNHO — o que a equipe preenche. Fica em `revistaRascunhos/{projetoId}`;
// qualquer administrador lê e grava (decisão de 02/12/2026).
//
// Nenhuma chave tem ponto: o Firestore lê "a.b" como subcampo num updateDoc. Por isso
// a página da devolutiva 1 é 'devolutiva-d1', não 'devolutiva.d1'.
// ---------------------------------------------------------------------------

export interface FotoEscolhida {
  /** Um dos anexos do projeto. A foto é copiada para a edição só na hora de publicar. */
  anexoId: string;
  /** Quem escolheu confirma que há autorização de uso de imagem. Sem isso, não publica. */
  autorizada: boolean;
  legenda?: string | null;
}

export interface ResultadoSimulado {
  /** % de Redação daquela aplicação, de 0 a 100 (digitado da plataforma). */
  redacao?: number | null;
  /** % dos simulados gerais (LP e MAT) daquela aplicação, de 0 a 100. */
  simulados?: number | null;
}

/** Uma linha do mapa de habilidades. */
export interface LinhaHabilidade {
  ano: string;
  componente: string;
  codigo: string;
  /** % de não consolidação, de 0 a 100. */
  naoConsolidacao: number | null;
  /** Quando a linha é uma faixa ("37,67% a 38,69%"): o fim dela. */
  ate?: number | null;
}

export interface ItemTexto {
  titulo: string;
  texto: string;
}

export interface RevistaRascunho {
  /** textos[idDaPagina][campo] — os campos de cada página estão em ESPELHO. */
  textos?: Record<string, Record<string, string | null | undefined> | undefined>;
  /** fotos[idDaPagina]. */
  fotos?: Record<string, FotoEscolhida | null | undefined>;
  resultados?: Partial<Record<ChaveSimulado, ResultadoSimulado | null>>;
  habilidades?: LinhaHabilidade[];
  relatos?: ItemTexto[];
  recomendacoes?: ItemTexto[];
}

/** Um item que impede compartilhar. `campo` diz onde preencher (caminho no rascunho ou 'cadastro.*'). */
export interface Falta {
  pagina: string;
  paginaTitulo: string;
  campo: string;
  rotulo: string;
}

// ---------------------------------------------------------------------------
// A EDIÇÃO — o que o município recebe. Só dados prontos e agregados: nenhum nome,
// e-mail ou texto de quem respondeu avaliação. É o que vai ser congelado na publicação.
// ---------------------------------------------------------------------------

export interface FotoEdicao {
  anexoId: string;
  legenda: string | null;
}

interface Base<T extends string> {
  tipo: T;
  /** Âncora da página e chave de textos/fotos no rascunho: 'capa', 'devolutiva-d1'… */
  id: string;
  titulo: string;
}

export interface PaginaCapa extends Base<'capa'> {
  municipio: string;
  uf: string;
  ciclo: number;
  brasaoAnexoId: string | null;
  alunos: number | null;
  etapas: { realizadas: number; planejadas: number };
  simulados: number;
  foto: FotoEdicao | null;
  textos: TextosDe<'capa'>;
}

export interface PaginaPanorama extends Base<'panorama'> {
  alunos: number | null;
  marcos: number;
  /** % de relevância "Ótima" ou "Boa" em todas as avaliações do projeto. */
  aprovacaoPratica: number | null;
  /** Do início da 1ª etapa ao fim da última que aconteceu, 'AAAA-MM-DD'. */
  periodo: { inicio: string; fim: string } | null;
  composicao: { implantacoes: number; simulados: number; devolutivas: number; outras: number };
  textos: TextosDe<'panorama'>;
}

export interface MarcoEdicao {
  tipo: TipoMarco;
  titulo: string;
  /** '07–10 mar'. */
  periodo: string;
  detalhes: string;
}

export interface PaginaCronograma extends Base<'cronograma'> {
  marcos: MarcoEdicao[];
  /** 'em-andamento' quando ainda há etapa planejada por acontecer. */
  situacao: 'concluido' | 'em-andamento';
  resumo: { meses: number; simulados: number; devolutivas: number; participantesDevolutivas: number | null };
  textos: TextosDe<'cronograma'>;
}

export interface PilarEdicao {
  material: string;
  anos: string;
  componentes: string;
}

export interface PaginaImplantacao extends Base<'implantacao'> {
  participantes: number | null;
  /** Quantas avaliações a formação de implantação recebeu. */
  registros: number;
  pilares: PilarEdicao[];
  foto: FotoEdicao | null;
  textos: TextosDe<'implantacao'>;
}

export interface PaginaAvaliacao extends Base<'avaliacao'> {
  indicadores: Indicadores;
  relatos: ItemTexto[];
  foto: FotoEdicao | null;
  textos: TextosDe<'avaliacao'>;
}

export interface AplicacaoEdicao {
  numero: number;
  redacao: number | null;
  simulados: number | null;
}

export interface PaginaResultados extends Base<'resultados'> {
  aplicacoes: AplicacaoEdicao[];
  textos: TextosDe<'resultados'>;
}

export interface PaginaDevolutiva extends Base<'devolutiva'> {
  numero: number;
  periodo: string;
  /** '03/09/2026' — primeiro dia. */
  data: string;
  participantes: number | null;
  /** null quando a devolutiva ainda não tem avaliação. */
  indicadores: Indicadores | null;
  foto: FotoEdicao | null;
  textos: TextosDe<'devolutiva'>;
}

export interface PaginaDiagnostico extends Base<'diagnostico'> {
  /** Da maior para a menor não consolidação. */
  habilidades: LinhaHabilidade[];
  textos: TextosDe<'diagnostico'>;
}

export interface PaginaRecomendacoes extends Base<'recomendacoes'> {
  /** Sempre QTD_RECOMENDACOES posições; null = ainda não escrita. */
  recomendacoes: (ItemTexto | null)[];
  foto: FotoEdicao | null;
  textos: TextosDe<'recomendacoes'>;
}

export interface PaginaConclusao extends Base<'conclusao'> {
  foto: FotoEdicao | null;
  textos: TextosDe<'conclusao'>;
}

export type PaginaEdicao =
  | PaginaCapa
  | PaginaPanorama
  | PaginaCronograma
  | PaginaImplantacao
  | PaginaAvaliacao
  | PaginaResultados
  | PaginaDevolutiva
  | PaginaDiagnostico
  | PaginaRecomendacoes
  | PaginaConclusao;

export interface Edicao {
  /** Versão do formato, para a página pública ler edições antigas se o formato mudar. */
  formato: 1;
  projetoId: string;
  municipio: string;
  uf: string;
  ciclo: number;
  /** Dia em que a edição foi montada, 'AAAA-MM-DD'. */
  emitidaEm: string;
  paginas: PaginaEdicao[];
}

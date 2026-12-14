import { Timestamp } from 'firebase/firestore';

export type MaterialType = 'PDF' | 'Vídeo' | 'Link Externo' | 'Documento Word' | 'Apresentação' | 'Pasta';
export type FormadorStatus = 'preparacao' | 'em-formacao' | 'pos-formacao' | 'concluido' | 'arquivado';
export type TipoDespesa = 'Alimentação' | 'Transporte' | 'Hospedagem' | 'Material Didático' | 'Outros';

export type StatusDemanda =
  | 'Pendente'
  | 'Em andamento'
  | 'Concluída'
  | 'Aguardando retorno';

export interface HistoricoItem {
  id: string;
  data: Timestamp;
  autorId: string;
  autorNome: string;
  tipo: 'comentario' | 'alteracao' | 'criacao';
  texto: string;
}

export interface Demanda {
  id: string;
  dataCriacao: Timestamp;
  dataAtualizacao: Timestamp;
  municipio: string;
  uf: string;
  demanda: string;
  status: StatusDemanda;
  responsavelNome: string;
  responsavelId: string;
  prazo?: Timestamp | null;
  historico?: HistoricoItem[];
  validado?: boolean;
  prioridade?: 'Normal' | 'Urgente';
  anexosIds?: string[];
  origem?: 'manual' | 'automatica';
  formacaoOrigemId?: string;
  projetoOrigemId?: string;
  projetoOrigemNome?: string;
  origemGatilho?: FormadorStatus;
  etapaProjeto?: string;
  sincronizadoCalendario?: boolean;
}

export interface ChecklistItem {
  checked: boolean;
  observation?: string;
  /** O item não vale para esta formação: conta como resolvido. */
  naoSeAplica?: boolean;
}

export interface Formador {
  id: string;
  nomeCompleto: string;
  email: string;
  cpf: string;
  telefone: string;
  municipiosResponsaveis: string[];
  uf: string;
  curriculo?: string;
  disciplina?: string;
  banco?: string;
  agencia?: string;
  conta?: string;
  pix?: string;
  status?: FormadorStatus;
}

export interface Assessor {
  id: string;
  nomeCompleto: string;
  email: string;
  cpf: string;
  telefone: string;
  municipiosResponsaveis: string[];
  uf: string;
  curriculo?: string;
  disciplina?: string;
  banco?: string;
  agencia?: string;
  conta?: string;
  pix?: string;
}

export interface Material {
  id: string;
  titulo: string;
  descricao: string;
  tipoMaterial: MaterialType;
  dataUpload: Timestamp;
  url: string; // URL para acesso (download, link externo, vídeo)
}

export interface Anexo {
    id?: string;
    nome: string;
    url: string;
    dataUpload: Timestamp;
    autorId?: string;
    formacaoId?: string;
    projetoId?: string;
    demandaId?: string;
    etapa?: string;
}

export interface LogisticaViagem {
  formadorId: string;
  formadorNome: string;
  // Dados do formador (para referência, podem ser preenchidos no form)
  cpf?: string;
  rg?: string;
  dataNascimento?: Timestamp | null;
  pix?: string;

  /** @deprecated Legado: saiu na reformulação da logística (11/2025). Só registros antigos têm; a tela ainda mostra. */
  localPartida?: string;

  // Transporte
  valorPassagem?: number | null;
  trecho?: string;
  dataIda?: Timestamp | null;
  dataVolta?: Timestamp | null;
  alertaLembrete?: string;
  diasLembrete?: number;

  // Hospedagem
  hotel?: string;
  checkin?: Timestamp | null;
  checkout?: Timestamp | null;
  valorDiaria?: number | null;
  
  // Remuneração
  valorAcertadoPeriodo?: number | null;
  adiantamento?: number | null;
  custosExtras?: number | null;
}

export interface Formacao {
  id:string;
  codigo: string;
  titulo: string;
  descricao: string;
  status: FormadorStatus;
  municipio: string;
  uf: string;
  participantes?: number;
  dataInicio: Timestamp | null;
  dataFim: Timestamp | null;
  formadoresIds: string[];
  formadoresNomes?: string[];
  materiaisIds: string[];
  anexos?: Anexo[];
  avaliacoesAbertas?: boolean;
  logistica?: LogisticaViagem[];
  checklist?: Record<string, ChecklistItem | boolean>;
  projetoId?: string;
  etapaCalendario?: string;
  implantacaoFormacaoId?: string;
}

export interface Despesa {
    id: string;
    formadorId: string;
    formacaoId: string;
    formadorNome?: string; // Adicionado para facilitar a exibição
    data: Timestamp;
    tipo: TipoDespesa;
    descricao: string;
    valor: number;
    comprovanteUrl?: string; // URL para o comprovante
}

export interface Lembrete {
    id: string;
    titulo: string;
    data: Timestamp;
    concluido: boolean;
    dataCriacao: Timestamp;
    /** Quem criou (desde 25/11/2026). Todo administrador vê todos os lembretes; isto diz de quem é. */
    criadoPorId?: string | null;
    criadoPorNome?: string | null;
}

export interface Avaliacao {
    id: string;
    formacaoId: string;
    formacaoTitulo?: string;
    formadorId: string;
    formadorNome: string;
    nomeCompleto: string;
    email: string;
    uf: string;
    cidade: string;
    modalidade: 'Presencial' | 'On-line';
    funcao: string;
    dataFormacao: Timestamp;
    etapaEnsino: string;
    materialTema: string[];
    avaliacaoAssuntos: 'Pouco relevantes' | 'Relevantes' | 'Muito relevantes' | 'Fundamentais';
    avaliacaoOrganizacao: 'Ótima' | 'Boa' | 'Ruim';
    avaliacaoRelevancia: 'Ótima' | 'Boa' | 'Ruim';
    materialAtendeExpectativa: 'Sim' | 'Não' | 'Parcialmente';
    motivoMaterialNaoAtende?: string;
    interesseFormacao?: string;
    avaliacaoEditora: '1' | '2' | '3' | '4' | '5';
    avaliacaoFormador?: '1' | '2' | '3' | '4' | '5';
    observacoes?: string;
    /** Item 17 do formulário. Opcional: avaliações anteriores a out/2026 não têm. */
    aceiteComunicacoes?: 'Sim' | 'Não';
    /** Mesmo dado como booleano — é por ele que a lista de e-mails filtra. */
    aceitaComunicacoes?: boolean;
    dataCriacao: Timestamp;
}

export interface AvaliacaoSecretaria {
    id: string;
    formacaoId: string;
    formacaoTitulo?: string;
    nomeCompleto: string;
    email: string;
    cidade: string;
    uf: string;
    dominioConteudo: 'Excelente' | 'Bom' | 'Regular' | 'Ruim' | 'Péssimo';
    tempoDedicado: 'Insuficiente (Faltou tempo)' | 'Adequado (Tempo ideal)' | 'Excessivo (Sobrou tempo)';
    formatoApresentacao: 'Sim, totalmente' | 'Parcialmente' | 'Não';
    sugestoesMaterial?: string;
    duvidasEsclarecidas: 'Sim' | 'Não' | 'Parcialmente';
    aplicabilidade: '1' | '2' | '3' | '4' | '5';
    percepcaoEngajamento: 'Muito alta' | 'Alta' | 'Média' | 'Baixa';
    principaisBeneficios?: string;
    organizacaoGeral: 'Excelente' | 'Bom' | 'Regular' | 'Ruim' | 'Não se aplica.';
    avaliacaoCoffeeBreak: 'Excelente' | 'Bom' | 'Regular' | 'Ruim' | 'Não se aplica.';
    comentariosFinais?: string;
    dataCriacao: Timestamp;
}


interface EtapaStatus {
  data: Timestamp | null;
  ok?: boolean;
  detalhes?: string;
  anexosIds?: string[];
}

interface PeriodoStatus {
  dataInicio?: Timestamp | null;
  dataFim?: Timestamp | null;
  ok?: boolean;
  detalhes?: string;
  anexosIds?: string[];
}

export interface DevolutivaLink {
  formacaoId?: string;
  formacaoTitulo?: string;
  dataInicio?: Timestamp | null;
  dataFim?: Timestamp | null;
  formadores?: string[];
  ok?: boolean;
  detalhes?: string;
  anexosIds?: string[];
  responsavelId?: string;
  responsavelNome?: string;
}

interface LinkReuniao {
    url: string;
    descricao: string;
}

interface Reuniao {
    data: Timestamp | null;
    links: LinkReuniao[];
}

interface EventoAdicional {
  titulo: string;
  data: Timestamp | null;
  detalhes?: string;
  anexosIds?: string[];
}

export interface ImplantacaoEntry {
  titulo?: string;
  dataInicio: Timestamp | null;
  dataFim?: Timestamp | null;
  formadores?: string[];
  detalhes?: string;
  formacaoId?: string;
  anexosIds?: string[];
}

/**
 * O que o município comprou de UM material (ex.: Sabe). Códigos e resumo em
 * `@/lib/projetos/compra-material`.
 */
export interface CompraMaterial {
  /** Nome oficial do catálogo (`@/lib/projetos/materiais`). */
  material: string;
  /** 'EI' (Educação Infantil) e '1'..'9' (ano do Fundamental). */
  anos: string[];
  /** 'LP', 'MAT', 'CN', 'CH'. */
  componentes: string[];
  livroCoordenador?: boolean;
}

export interface ProjetoImplatancao {
  id: string;
  municipio: string;
  uf: string;
  versao?: string;
  material?: string;
  /** Anos/componentes comprados de cada material marcado em `material` (campo novo em 25/11/2026). */
  materiaisComprados?: CompraMaterial[];
  brasaoId?: string;
  dossieUrl?: string;
  dataMigracao: Timestamp | null;
  anexo?: { nome: string; url: string; dataUpload: Timestamp; }; // Campo legado
  qtdAlunos?: number;
  qtdProfessores?: number;
  formacoesPendentes?: number;
  formadoresIds?: string[];

  // Novo formato: array de implantações
  implantacoes?: ImplantacaoEntry[];

  // Campos legados (mantidos para retrocompatibilidade)
  dataInicioImplantacao?: Timestamp | null;
  dataFimImplantacao?: Timestamp | null;
  implantacaoAnexosIds?: string[];
  implantacaoDetalhes?: string;
  implantacaoFormacaoId?: string;
  implantacaoFormadores?: string[];
  
  responsavelId?: string;
  responsavelNome?: string;

  diagnostica: EtapaStatus;
  simulados: {
    s1: PeriodoStatus;
    s2: PeriodoStatus;
    s3: PeriodoStatus;
    s4: PeriodoStatus;
  };
  devolutivas: {
    d1: DevolutivaLink;
    d2: DevolutivaLink;
    d3: DevolutivaLink;
    d4: DevolutivaLink;
  };

  reunioes?: Reuniao[];
  eventosAdicionais?: EventoAdicional[];

  dataCriacao: Timestamp;
}

export type AgendaRow = {
    dia: string;
    horario: string;
    area: string;
    participantes?: number;
};

export type AgendasState = {
    [formadorId: string]: AgendaRow[];
};

export type LinkOnline = {
    id?: string;
    anoArea: string;
    formadorNome: string;
    linkUrl: string;
    /** Identifica o dono do link. Fichas antigas não têm: lá o casamento era pelo nome. */
    formadorId?: string;
    /** Id do "formador a definir" (formadoresGenericos[].id) dono do link. */
    extraId?: string;
};

export interface FichaDevolutiva {
    /** Nunca foi gravado no documento; o id é o da formação (fichas_devolutivas/{formacaoId}). */
    id?: string;
    formacaoId: string;
    modalidade: 'online' | 'presencial';
    introducao: string;
    horario: string;
    endereco: string;
    agendas: AgendasState;
    agendasGenericas?: AgendasState;
    formadoresGenericos?: { id: string; nome: string }[];
    links: Omit<LinkOnline, 'id'>[];
    lastUpdated?: Timestamp;
}

export interface ResponsavelProjeto {
  nome: string;
  funcao: string;
}

export interface CronogramaAlinhamentoItem {
  evento: string;
  dataSugerida: string;
  novaData?: string;
  status?: string;
}


export interface AlinhamentoTecnico {
  id: string; // Will be the same as the projetoId
  projetoId: string;
  dataReuniao: Timestamp;
  horarioReuniao: string;
  municipio: string; // Pre-filled
  responsaveis: ResponsavelProjeto[];
  formatoAdocao: string;
  duracaoProjeto: string;
  etapasUtilizarao: string;
  qtdAlunos: number;
  qtdProfessores: number;
  motivosAdocao: string;
  expectativas: string;
  ideb: string;
  doresMunicipio: string;
  sugestoesFormacao: string;
  dataEnvio: Timestamp;
  cronograma?: CronogramaAlinhamentoItem[];
}

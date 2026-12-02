/**
 * O ESPELHO da revista: as páginas, em ordem fixa, e o que a equipe escreve em cada uma.
 *
 * É o padrão aprovado em 02/12/2026 (protótipo em prototipos/revista-digital, fora do
 * repositório). Todo município recebe estas páginas, nesta ordem; muda só o conteúdo.
 * Este arquivo é a única fonte: a montagem da edição (montar-edicao.ts) e a lista do que
 * falta leem daqui, e o formulário de preenchimento também vai ler.
 *
 * Mudar o padrão = mudar aqui. Campo novo vira automaticamente "falta" nos rascunhos
 * que não o têm, e o compartilhamento trava até alguém preencher.
 */

export const ESPELHO = {
  capa: {
    titulo: 'Capa',
    foto: 'Foto da capa',
    textos: {
      manchete: 'Manchete',
      linhaFina: 'Linha fina (frase abaixo da manchete)',
      abertura: 'Texto de abertura',
      avaliacaoDetalhe: 'Eixo Avaliação — complemento (ex.: "Recuperação no 2º semestre")',
      foco: 'Eixo Foco — título (ex.: "Prioridades claras para 4º e 8º anos")',
      focoDetalhe: 'Eixo Foco — complemento (ex.: "Matriz de intervenção direta")',
    },
  },
  panorama: {
    titulo: 'Panorama',
    foto: null,
    textos: {
      manchete: 'Manchete',
      linhaFina: 'Linha fina',
      compromisso: 'Compromisso da rede escolar',
      citacao: 'Citação em destaque',
      citacaoAutor: 'Autor da citação (cargo ou equipe; sem nome de professor)',
    },
  },
  cronograma: {
    titulo: 'Cronograma',
    foto: null,
    textos: {
      manchete: 'Manchete',
      linhaFina: 'Linha fina',
      analise: 'Análise do calendário',
      ritmo: 'Ritmo entre as etapas',
    },
  },
  implantacao: {
    titulo: 'Implantação',
    foto: 'Foto da implantação',
    textos: {
      manchete: 'Manchete',
      texto: 'Como foi a implantação',
      gestao: 'Gestão e acompanhamento on-line',
    },
  },
  avaliacao: {
    titulo: 'Avaliação docente',
    foto: 'Foto da formação',
    textos: {
      manchete: 'Manchete',
      linhaFina: 'Linha fina',
    },
  },
  resultados: {
    titulo: 'Resultados',
    foto: null,
    textos: {
      manchete: 'Manchete',
      linhaFina: 'Linha fina',
      trajetoriaRedacao: 'Trajetória da Redação',
      consistencia: 'Consistência nos simulados gerais',
    },
  },
  /** Uma página por devolutiva que já aconteceu (decisão de 02/12/2026). */
  devolutiva: {
    titulo: 'Devolutiva',
    foto: 'Foto da devolutiva',
    textos: {
      manchete: 'Manchete',
      impacto: 'Impacto na prática',
    },
  },
  diagnostico: {
    titulo: 'Diagnóstico',
    foto: null,
    textos: {
      manchete: 'Manchete',
      atencao: 'Onde estão as maiores lacunas',
      estabilidade: 'Onde a rede está mais estável',
      destaque: 'Frase de destaque',
    },
  },
  recomendacoes: {
    titulo: 'Recomendações',
    foto: 'Foto das recomendações',
    textos: {
      manchete: 'Manchete',
    },
  },
  conclusao: {
    titulo: 'Conclusão',
    foto: 'Foto do encerramento',
    textos: {
      manchete: 'Manchete',
      texto: 'Balanço do ciclo',
      desafio: 'O desafio daqui para a frente',
      mensagemFinal: 'Mensagem final',
    },
  },
} as const;

export type TipoPagina = keyof typeof ESPELHO;

/** Os textos de uma página: null = ainda não escrito (vira "falta"). */
export type TextosDe<P extends TipoPagina> = { [K in keyof (typeof ESPELHO)[P]['textos']]: string | null };

/** O padrão é sempre 4 diretrizes. */
export const QTD_RECOMENDACOES = 4;

/** Relatos dos professores na página de avaliação: pelo menos 1, no máximo 4. */
export const MAX_RELATOS = 4;

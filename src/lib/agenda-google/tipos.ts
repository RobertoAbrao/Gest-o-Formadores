/** Marca gravada em cada evento que o sistema cria. Sem ela, o evento é da equipe: não se toca. */
export const ORIGEM = 'gestao-formadores';

/** Um evento de dia inteiro que o sistema quer ver na agenda. Datas em `yyyy-MM-dd`. */
export interface EventoDoSistema {
  /** Identifica a origem (formação ou etapa de projeto) e não muda quando a data muda. */
  chave: string;
  titulo: string;
  municipio: string;
  inicio: string;
  /** Último dia, incluído. */
  fim: string;
  descricao: string;
}

export interface EventoNaAgenda {
  id: string;
  /** `null` = digitado pela equipe. */
  chave: string | null;
  titulo: string;
  descricao: string;
  inicio: string;
  fim: string;
  diaInteiro: boolean;
}

export interface Plano {
  criar: EventoDoSistema[];
  atualizar: { id: string; evento: EventoDoSistema }[];
  apagar: EventoNaAgenda[];
  /** Não criados porque a equipe já tem um evento do município naquele dia. */
  deFora: { titulo: string; inicio: string; porCausaDe: string }[];
}

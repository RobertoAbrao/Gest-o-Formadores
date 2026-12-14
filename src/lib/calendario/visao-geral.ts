/**
 * "Todos os Projetos" do /calendario: os eventos do ano em um quadro município × mês e numa
 * lista por mês. Funções puras, testadas em `visao-geral.test.ts`.
 */

export interface EventoDoCalendario {
  type: string;
  tooltip: string;
  projectName?: string;
  inicio: Date;
  fim: Date;
}

/** Um evento dentro de uma célula do quadro. */
export interface Marca {
  /** "09–11"; com seta quando o período continua no mês vizinho: "←01–03", "25–28→". */
  dias: string;
  sigla: string;
  tipo: string;
  titulo: string;
}

export interface ItemDaLista {
  /** "09/02 a 11/02" */
  periodo: string;
  municipio: string;
  tipo: string;
  titulo: string;
}

export interface VisaoGeral {
  linhas: { municipio: string; meses: Marca[][] }[];
  meses: { mes: number; itens: ItemDaLista[] }[];
  /** Os tipos que aparecem, para a legenda. */
  tipos: string[];
}

export const NOME_DO_TIPO: Record<string, { sigla: string; nome: string }> = {
  implantacao: { sigla: 'Impl', nome: 'Implantação' },
  simulado: { sigla: 'Sim', nome: 'Simulado' },
  devolutiva: { sigla: 'Dev', nome: 'Devolutiva' },
  migracao: { sigla: 'Migr', nome: 'Migração de Dados' },
  'avaliacao-diagnostica': { sigla: 'Diag', nome: 'Avaliação Diagnóstica' },
  avaliacao: { sigla: 'Aval', nome: 'Avaliação Trimestral' },
  feriado: { sigla: 'Fer', nome: 'Feriado' },
  recesso: { sigla: 'Rec', nome: 'Recesso escolar' },
  conselho: { sigla: 'Cons', nome: 'Conselho de Classe' },
  'estudo-planejamento': { sigla: 'Est', nome: 'Estudo e Planejamento' },
  'inicio-termino-aulas': { sigla: 'Aulas', nome: 'Início e término das aulas' },
  'inicio-termino-trimestre': { sigla: 'Trim', nome: 'Início e término de trimestre' },
  'continuidade-ferias': { sigla: 'Férias', nome: 'Continuidade das férias' },
  'inicio-ferias-2026': { sigla: 'Férias', nome: 'Início das férias' },
};

const GERAL = 'Geral';

const chaveDoNome = (nome: string) =>
  nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const LIGACOES = new Set(['de', 'do', 'da', 'dos', 'das', 'e']);

/** "MORRO DO CHAPÉU" → "Morro do Chapéu". Nome que já tem minúscula fica como está. */
function apresentar(nome: string): string {
  const limpo = nome.replace(/\s+/g, ' ').trim();
  if (limpo !== limpo.toLocaleUpperCase('pt-BR')) return limpo;
  return limpo
    .toLocaleLowerCase('pt-BR')
    .split(' ')
    .map((p, i) => (i > 0 && LIGACOES.has(p) ? p : p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1)))
    .join(' ');
}

const dois = (n: number) => String(n).padStart(2, '0');
const diaMes = (d: Date) => `${dois(d.getDate())}/${dois(d.getMonth() + 1)}`;
const soDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export function montarVisaoGeral(eventos: EventoDoCalendario[], ano: number): VisaoGeral {
  const inicioDoAno = new Date(ano, 0, 1);
  const fimDoAno = new Date(ano, 11, 31);

  // O mesmo município foi digitado de jeitos diferentes ("Sengés" e "SENGÉS"): vira uma linha.
  // Entre as grafias, vale a que já tem maiúsculas e minúsculas.
  const nomes = new Map<string, string>();
  for (const e of eventos) {
    const nome = e.projectName?.trim() || GERAL;
    const chave = chaveDoNome(nome);
    const atual = nomes.get(chave);
    if (!atual || (atual === atual.toLocaleUpperCase('pt-BR') && nome !== nome.toLocaleUpperCase('pt-BR'))) {
      nomes.set(chave, nome);
    }
  }

  const doAno = eventos
    .map((e) => {
      const inicio = soDia(e.inicio);
      const fim = soDia(e.fim) < inicio ? inicio : soDia(e.fim);
      const municipio = apresentar(nomes.get(chaveDoNome(e.projectName?.trim() || GERAL))!);
      const info = NOME_DO_TIPO[e.type];
      return { ...e, inicio, fim, municipio, titulo: e.tooltip?.trim() || info?.nome || 'Evento' };
    })
    .filter((e) => e.fim >= inicioDoAno && e.inicio <= fimDoAno)
    .sort((a, b) => a.inicio.getTime() - b.inicio.getTime() || a.municipio.localeCompare(b.municipio, 'pt-BR'));

  const linhas = new Map<string, Marca[][]>();
  const meses = new Map<number, ItemDaLista[]>();
  for (const e of doAno) {
    const numero = e.titulo.match(/(?:Simulado|Devolutiva)\s*(\d)/i)?.[1];
    const sigla = [NOME_DO_TIPO[e.type]?.sigla ?? 'Evento', numero].filter(Boolean).join(' ');

    if (!linhas.has(e.municipio)) linhas.set(e.municipio, Array.from({ length: 12 }, () => []));
    for (let mes = 0; mes < 12; mes++) {
      const primeiro = new Date(ano, mes, 1);
      const ultimo = new Date(ano, mes + 1, 0);
      if (e.fim < primeiro || e.inicio > ultimo) continue;
      const de = e.inicio < primeiro ? primeiro : e.inicio;
      const ate = e.fim > ultimo ? ultimo : e.fim;
      const trecho = de.getTime() === ate.getTime() ? dois(de.getDate()) : `${dois(de.getDate())}–${dois(ate.getDate())}`;
      linhas.get(e.municipio)![mes].push({
        dias: `${e.inicio < primeiro ? '←' : ''}${trecho}${e.fim > ultimo ? '→' : ''}`,
        sigla,
        tipo: e.type,
        titulo: e.titulo,
      });
    }

    const mesDaLista = (e.inicio < inicioDoAno ? inicioDoAno : e.inicio).getMonth();
    if (!meses.has(mesDaLista)) meses.set(mesDaLista, []);
    meses.get(mesDaLista)!.push({
      periodo: e.inicio.getTime() === e.fim.getTime() ? diaMes(e.inicio) : `${diaMes(e.inicio)} a ${diaMes(e.fim)}`,
      municipio: e.municipio,
      tipo: e.type,
      titulo: e.titulo,
    });
  }

  return {
    linhas: [...linhas]
      .map(([municipio, m]) => ({ municipio, meses: m }))
      .sort(
        (a, b) =>
          Number(a.municipio === GERAL) - Number(b.municipio === GERAL) || a.municipio.localeCompare(b.municipio, 'pt-BR')
      ),
    meses: [...meses].sort(([a], [b]) => a - b).map(([mes, itens]) => ({ mes, itens })),
    tipos: Object.keys(NOME_DO_TIPO).filter((t) => doAno.some((e) => e.type === t)),
  };
}

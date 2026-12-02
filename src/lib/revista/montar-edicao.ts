/**
 * Monta a revista de um projeto: a EDIÇÃO (o que o município recebe) e a lista do que
 * FALTA para poder compartilhar. A mesma função serve à prévia e à publicação — o que a
 * equipe vê na prévia é, por construção, o que vai para o município.
 *
 * Regras (aprovadas em 02/12/2026):
 * - Só entra o que JÁ ACONTECEU. Etapa futura não aparece e não trava nada — é o que
 *   permite publicar no meio do ano. Ver `etapaAconteceu`.
 * - Tudo o que entra tem de estar preenchido; cada lacuna vira uma `Falta`, e com
 *   alguma falta o botão Compartilhar fica travado (não há demanda automática).
 * - Uma página por devolutiva que aconteceu.
 * - Das avaliações, só números agregados (indicadores.ts) — a edição é pública.
 *
 * Função pura: recebe tudo pronto (inclusive `hoje`) e não lê banco nem relógio. Quem
 * chama busca projeto, anexos, formações e avaliações; os testes passam dados fixos.
 */
import type { Anexo, Avaliacao, Formacao, ProjetoImplatancao } from '@/lib/types';
import { montarLinhaDoTempo, type MarcoLinhaDoTempo, type TipoMarco } from '@/lib/projetos/linha-do-tempo';
import { implantacoesDoProjeto } from '@/lib/projetos/implantacoes';
import { COMPONENTES_COMPRA, limparCompras, resumirAnos } from '@/lib/projetos/compra-material';
import { anoCivil, antesDeHoje, dataCurta, diaCivil, mesesEntre, periodoCurto } from './datas';
import { ESPELHO, MAX_RELATOS, QTD_RECOMENDACOES, type TextosDe, type TipoPagina } from './espelho';
import { calcularIndicadores } from './indicadores';
import type {
  ChaveSimulado,
  Edicao,
  Falta,
  FotoEdicao,
  ItemTexto,
  LinhaHabilidade,
  PaginaEdicao,
  RevistaRascunho,
} from './tipos';

export interface EntradaRevista {
  projeto: ProjetoImplatancao;
  /** Anexos do projeto: as fotos que podem ir para a revista e o brasão. */
  anexos: readonly Anexo[];
  /** Formações ligadas às implantações e devolutivas (é delas o nº de participantes). */
  formacoes: readonly Formacao[];
  /** Avaliações dessas formações. Avaliação de outra formação é ignorada. */
  avaliacoes: readonly Avaliacao[];
  rascunho: RevistaRascunho | null | undefined;
  hoje: Date;
}

export interface RevistaMontada {
  edicao: Edicao;
  /** Vazia = pode compartilhar. Em ordem de página. */
  faltas: Falta[];
}

/** Etapas em que a equipe marca "ok" no projeto — e isso vale como "aconteceu". */
const TIPOS_COM_CONFIRMACAO: ReadonlySet<TipoMarco> = new Set(['simulado', 'devolutiva', 'diagnostica']);

/**
 * Uma etapa já aconteceu quando a equipe a marcou como feita (simulado, devolutiva,
 * diagnóstica) ou quando o último dia dela já passou. O próprio dia de hoje ainda não
 * conta: o resultado do simulado que termina hoje não pode ser cobrado hoje.
 */
export function etapaAconteceu(marco: MarcoLinhaDoTempo, hoje: Date): boolean {
  if (marco.chave === 'final') return false;
  if (TIPOS_COM_CONFIRMACAO.has(marco.tipo) && marco.concluido) return true;
  return antesDeHoje(marco.fim ?? marco.ordem, hoje);
}

/** Anexo que dá para mostrar como foto. Os anexos novos são data URL; os antigos podem ser link. */
export function anexoEhImagem(anexo: Anexo): boolean {
  return /^data:image\//i.test(anexo.url) || /\.(jpe?g|png|webp|gif)$/i.test(anexo.nome || '');
}

/**
 * As formações ligadas ao projeto (implantações e devolutivas), sem repetir. É o que a
 * tela busca no banco — participantes e avaliações saem delas. Mesma regra da montagem,
 * para a tela nunca buscar uma coisa e a montagem usar outra.
 */
export function formacoesDoProjeto(projeto: ProjetoImplatancao): string[] {
  const ids = [
    ...implantacoesDoProjeto(projeto).map((i) => i.formacaoId),
    ...(['d1', 'd2', 'd3', 'd4'] as const).map((k) => projeto.devolutivas?.[k]?.formacaoId),
  ];
  return [...new Set(ids.filter((id): id is string => !!id))];
}

/** Faltas agrupadas por página, na ordem da revista — para o aviso da prévia. */
export function agruparFaltas(faltas: readonly Falta[]): { pagina: string; paginaTitulo: string; itens: Falta[] }[] {
  const grupos: { pagina: string; paginaTitulo: string; itens: Falta[] }[] = [];
  for (const f of faltas) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.pagina === f.pagina) ultimo.itens.push(f);
    else grupos.push({ pagina: f.pagina, paginaTitulo: f.paginaTitulo, itens: [f] });
  }
  return grupos;
}

type Ref = { id: string; titulo: string };

/** Lê o rascunho e anota cada lacuna como Falta, na ordem em que as páginas são montadas. */
class Coleta {
  readonly faltas: Falta[] = [];

  constructor(
    private readonly rascunho: RevistaRascunho,
    private readonly anexoPorId: ReadonlyMap<string, Anexo>,
  ) {}

  falta(pagina: Ref, campo: string, rotulo: string) {
    this.faltas.push({ pagina: pagina.id, paginaTitulo: pagina.titulo, campo, rotulo });
  }

  textos<P extends TipoPagina>(pagina: Ref, tipo: P): TextosDe<P> {
    const salvos = this.rascunho.textos?.[pagina.id] ?? {};
    const lidos: Record<string, string | null> = {};
    for (const [campo, rotulo] of Object.entries(ESPELHO[tipo].textos)) {
      const valor = salvos[campo]?.trim() || null;
      lidos[campo] = valor;
      if (!valor) this.falta(pagina, `textos.${pagina.id}.${campo}`, rotulo);
    }
    return lidos as TextosDe<P>;
  }

  foto(pagina: Ref, tipo: TipoPagina): FotoEdicao | null {
    const rotulo = ESPELHO[tipo].foto ?? 'Foto';
    const campo = `fotos.${pagina.id}`;
    const escolhida = this.rascunho.fotos?.[pagina.id];
    const anexo = escolhida?.anexoId ? this.anexoPorId.get(escolhida.anexoId) : undefined;
    if (!escolhida || !anexo) {
      // Também cai aqui a foto escolhida cujo anexo foi apagado depois.
      this.falta(pagina, campo, rotulo);
      return null;
    }
    if (!anexoEhImagem(anexo)) {
      this.falta(pagina, campo, `${rotulo}: o anexo escolhido não é uma imagem`);
      return null;
    }
    if (!escolhida.autorizada) {
      this.falta(pagina, campo, `${rotulo}: confirme que há autorização de uso da imagem`);
      return null;
    }
    return { anexoId: anexo.id as string, legenda: escolhida.legenda?.trim() || null };
  }
}

const NUMERO_SIMULADO: Record<ChaveSimulado, number> = { s1: 1, s2: 2, s3: 3, s4: 4 };

/** Percentual digitado: número de 0 a 100; qualquer outra coisa conta como não preenchido. */
function percentualValido(valor: unknown): number | null {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 && valor <= 100 ? valor : null;
}

const vazio = (s: string | null | undefined) => !s || !s.trim();

/** A revista é lida pelo município: "Língua Portuguesa e Matemática", não "LP e MAT". */
const NOME_DO_COMPONENTE: ReadonlyMap<string, string> = new Map(COMPONENTES_COMPRA.map((c) => [c.codigo, c.nome]));
function nomesDosComponentes(codigos: readonly string[]): string {
  const nomes = codigos.map((c) => NOME_DO_COMPONENTE.get(c) ?? c);
  return nomes.length <= 1 ? (nomes[0] ?? '') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

/** Item com título e texto. Linha toda em branco é ignorada; meio preenchida vira falta. */
function lerItens(
  itens: readonly ItemTexto[] | undefined,
  limite: number,
): { completos: ItemTexto[]; incompletos: number[] } {
  const completos: ItemTexto[] = [];
  const incompletos: number[] = [];
  (itens ?? []).slice(0, limite).forEach((item, i) => {
    if (vazio(item?.titulo) && vazio(item?.texto)) return;
    if (vazio(item?.titulo) || vazio(item?.texto)) incompletos.push(i);
    else completos.push({ titulo: item.titulo.trim(), texto: item.texto.trim() });
  });
  return { completos, incompletos };
}

export function montarEdicao(entrada: EntradaRevista): RevistaMontada {
  const { projeto, anexos, hoje } = entrada;
  const rascunho = entrada.rascunho ?? {};
  const anexoPorId = new Map(anexos.filter((a) => a.id).map((a) => [a.id as string, a]));
  const coleta = new Coleta(rascunho, anexoPorId);

  // ---- As etapas, pela mesma regra da Linha do Tempo ----
  const planejados = montarLinhaDoTempo(projeto, [...anexos]).filter((m) => m.chave !== 'final');
  const realizados = planejados.filter((m) => etapaAconteceu(m, hoje));
  const realizadosDo = (tipo: TipoMarco) => realizados.filter((m) => m.tipo === tipo);

  const implantacoes = implantacoesDoProjeto(projeto);
  const implantacoesRealizadas = realizadosDo('implantacao')
    .map((m) => implantacoes[Number(m.chave.split('.')[1])])
    .filter(Boolean);
  const simuladosRealizados = realizadosDo('simulado').map((m) => m.chave.split('.')[1] as ChaveSimulado);
  const devolutivasRealizadas = realizadosDo('devolutiva');

  // ---- Formações, participantes e avaliações ----
  const formacaoPorId = new Map(entrada.formacoes.map((f) => [f.id, f]));
  const formacaoDaDevolutiva = (chave: string) =>
    projeto.devolutivas?.[chave.split('.')[1] as 'd1' | 'd2' | 'd3' | 'd4']?.formacaoId ?? null;
  const idsImplantacao = implantacoesRealizadas.map((i) => i.formacaoId).filter((id): id is string => !!id);
  const idsDoProjeto = formacoesDoProjeto(projeto);

  const avaliacoesDe = (ids: readonly string[]) => entrada.avaliacoes.filter((a) => ids.includes(a.formacaoId));
  const participantesDe = (ids: readonly string[]): number | null => {
    const numeros = ids
      .map((id) => formacaoPorId.get(id)?.participantes)
      .filter((n): n is number => typeof n === 'number' && n > 0);
    return numeros.length ? numeros.reduce((a, b) => a + b, 0) : null;
  };

  // ---- Números gerais ----
  const alunos = projeto.qtdAlunos && projeto.qtdAlunos > 0 ? projeto.qtdAlunos : null;
  const primeiro = realizados[0];
  const ultimoDia = realizados.reduce<Date | null>((max, m) => {
    const fim = m.fim ?? m.ordem;
    return !max || fim > max ? fim : max;
  }, null);
  const ciclo = anoCivil(primeiro?.ordem ?? hoje);

  const paginas: PaginaEdicao[] = [];
  const ref = (tipo: TipoPagina, id: string = tipo, titulo: string = ESPELHO[tipo].titulo): Ref => ({ id, titulo });

  // 1. Capa — sempre.
  {
    const r = ref('capa');
    const brasao = projeto.brasaoId ? anexoPorId.get(projeto.brasaoId) : undefined;
    const brasaoOk = !!brasao && anexoEhImagem(brasao);
    if (!brasaoOk) coleta.falta(r, 'cadastro.brasao', 'Brasão do município (no cadastro do projeto)');
    if (!alunos) coleta.falta(r, 'cadastro.qtdAlunos', 'Quantidade de alunos (no cadastro do projeto)');
    const foto = coleta.foto(r, 'capa');
    paginas.push({
      tipo: 'capa',
      ...r,
      municipio: projeto.municipio,
      uf: projeto.uf,
      ciclo,
      brasaoAnexoId: brasaoOk ? (projeto.brasaoId as string) : null,
      alunos,
      etapas: { realizadas: realizados.length, planejadas: planejados.length },
      simulados: simuladosRealizados.length,
      foto,
      textos: coleta.textos(r, 'capa'),
    });
  }

  // 2. Panorama — sempre.
  {
    const r = ref('panorama');
    paginas.push({
      tipo: 'panorama',
      ...r,
      alunos,
      marcos: realizados.length,
      aprovacaoPratica: calcularIndicadores(avaliacoesDe(idsDoProjeto)).relevanciaOtimaBoa,
      periodo: primeiro && ultimoDia ? { inicio: diaCivil(primeiro.ordem), fim: diaCivil(ultimoDia) } : null,
      composicao: {
        implantacoes: implantacoesRealizadas.length,
        simulados: simuladosRealizados.length,
        devolutivas: devolutivasRealizadas.length,
        outras: realizados.length - implantacoesRealizadas.length - simuladosRealizados.length - devolutivasRealizadas.length,
      },
      textos: coleta.textos(r, 'panorama'),
    });
  }

  // 3. Cronograma — quando alguma etapa já aconteceu.
  if (primeiro && ultimoDia) {
    const r = ref('cronograma');
    paginas.push({
      tipo: 'cronograma',
      ...r,
      marcos: realizados.map((m) => ({
        tipo: m.tipo,
        titulo: m.titulo,
        periodo: periodoCurto(m.ordem, m.fim),
        detalhes: m.descricao.detalhes.trim(),
      })),
      situacao: realizados.length === planejados.length ? 'concluido' : 'em-andamento',
      resumo: {
        meses: mesesEntre(primeiro.ordem, ultimoDia),
        simulados: simuladosRealizados.length,
        devolutivas: devolutivasRealizadas.length,
        participantesDevolutivas: participantesDe(
          devolutivasRealizadas.map((m) => formacaoDaDevolutiva(m.chave)).filter((id): id is string => !!id),
        ),
      },
      textos: coleta.textos(r, 'cronograma'),
    });
  }

  // 4. Implantação e 5. Avaliação docente — quando a implantação já aconteceu.
  if (implantacoesRealizadas.length > 0) {
    const r = ref('implantacao');
    const pilares = limparCompras(projeto.materiaisComprados, projeto.material).map((c) => ({
      material: c.material,
      anos: resumirAnos(c.anos),
      componentes: nomesDosComponentes(c.componentes),
    }));
    if (pilares.length === 0) {
      coleta.falta(r, 'cadastro.materiaisComprados', 'O que o município comprou (no cadastro do projeto)');
    }
    const avaliacoesImplantacao = avaliacoesDe(idsImplantacao);
    const foto = coleta.foto(r, 'implantacao');
    paginas.push({
      tipo: 'implantacao',
      ...r,
      participantes: participantesDe(idsImplantacao),
      registros: avaliacoesImplantacao.length,
      pilares,
      foto,
      textos: coleta.textos(r, 'implantacao'),
    });

    // Sem avaliação, a página não entra: não há o que a equipe possa preencher no lugar.
    if (avaliacoesImplantacao.length > 0) {
      const ra = ref('avaliacao');
      const { completos, incompletos } = lerItens(rascunho.relatos, MAX_RELATOS);
      incompletos.forEach((i) => coleta.falta(ra, `relatos.${i}`, `Relato ${i + 1}: falta o título ou o texto`));
      if (completos.length === 0 && incompletos.length === 0) {
        coleta.falta(ra, 'relatos', 'Pelo menos um relato dos professores');
      }
      const fotoAvaliacao = coleta.foto(ra, 'avaliacao');
      paginas.push({
        tipo: 'avaliacao',
        ...ra,
        indicadores: calcularIndicadores(avaliacoesImplantacao),
        relatos: completos,
        foto: fotoAvaliacao,
        textos: coleta.textos(ra, 'avaliacao'),
      });
    }
  }

  // 6. Resultados — quando algum simulado já aconteceu. Cada um precisa dos dois números.
  if (simuladosRealizados.length > 0) {
    const r = ref('resultados');
    const aplicacoes = simuladosRealizados.map((chave) => {
      const numero = NUMERO_SIMULADO[chave];
      const digitado = rascunho.resultados?.[chave];
      const redacao = percentualValido(digitado?.redacao);
      const simulados = percentualValido(digitado?.simulados);
      if (redacao === null && simulados === null) {
        coleta.falta(r, `resultados.${chave}`, `Resultado do Simulado ${numero} (Redação e Simulados, de 0 a 100)`);
      } else if (redacao === null) {
        coleta.falta(r, `resultados.${chave}.redacao`, `Simulado ${numero}: % de Redação (de 0 a 100)`);
      } else if (simulados === null) {
        coleta.falta(r, `resultados.${chave}.simulados`, `Simulado ${numero}: % dos Simulados (de 0 a 100)`);
      }
      return { numero, redacao, simulados };
    });
    paginas.push({ tipo: 'resultados', ...r, aplicacoes, textos: coleta.textos(r, 'resultados') });
  }

  // 7. Uma página por devolutiva que já aconteceu, na ordem das datas.
  for (const marco of devolutivasRealizadas) {
    const numero = Number(marco.chave.slice(-1));
    const r = ref('devolutiva', `devolutiva-d${numero}`, `Devolutiva ${numero}`);
    const formacaoId = formacaoDaDevolutiva(marco.chave);
    const avaliacoes = formacaoId ? avaliacoesDe([formacaoId]) : [];
    const foto = coleta.foto(r, 'devolutiva');
    paginas.push({
      tipo: 'devolutiva',
      ...r,
      numero,
      periodo: periodoCurto(marco.ordem, marco.fim),
      data: dataCurta(marco.ordem),
      participantes: formacaoId ? participantesDe([formacaoId]) : null,
      indicadores: avaliacoes.length > 0 ? calcularIndicadores(avaliacoes) : null,
      foto,
      textos: coleta.textos(r, 'devolutiva'),
    });
  }

  // 8. Diagnóstico — quando algum simulado já aconteceu (o mapa sai da plataforma).
  if (simuladosRealizados.length > 0) {
    const r = ref('diagnostico');
    // O índice da falta é o da linha no rascunho (é o que o formulário destaca), por isso
    // a linha em branco é pulada aqui dentro, sem filtrar a lista antes.
    const emBranco = (h: LinhaHabilidade | undefined) =>
      vazio(h?.ano) && vazio(h?.componente) && vazio(h?.codigo) && h?.naoConsolidacao == null;
    const linhas = rascunho.habilidades ?? [];
    const habilidades: LinhaHabilidade[] = [];
    linhas.forEach((h, i) => {
      if (emBranco(h)) return;
      const pct = percentualValido(h.naoConsolidacao);
      const ate = h.ate == null ? null : percentualValido(h.ate);
      const faixaErrada = h.ate != null && (ate === null || (pct !== null && ate < pct));
      if (vazio(h.ano) || vazio(h.componente) || vazio(h.codigo) || pct === null || faixaErrada) {
        coleta.falta(r, `habilidades.${i}`, `Mapa de habilidades, linha ${i + 1}: preencha ano, componente, código e % (de 0 a 100)`);
        return;
      }
      habilidades.push({ ano: h.ano.trim(), componente: h.componente.trim(), codigo: h.codigo.trim(), naoConsolidacao: pct, ate });
    });
    if (linhas.every(emBranco)) coleta.falta(r, 'habilidades', 'Mapa de habilidades (pelo menos uma linha)');
    habilidades.sort((a, b) => (b.naoConsolidacao ?? 0) - (a.naoConsolidacao ?? 0));
    paginas.push({ tipo: 'diagnostico', ...r, habilidades, textos: coleta.textos(r, 'diagnostico') });
  }

  // 9. Recomendações — sempre, com as 4 diretrizes.
  {
    const r = ref('recomendacoes');
    const salvas = rascunho.recomendacoes ?? [];
    const recomendacoes = Array.from({ length: QTD_RECOMENDACOES }, (_, i) => {
      const item = salvas[i];
      if (vazio(item?.titulo) || vazio(item?.texto)) {
        coleta.falta(r, `recomendacoes.${i}`, `Recomendação ${i + 1} (título e texto)`);
        return null;
      }
      return { titulo: item.titulo.trim(), texto: item.texto.trim() };
    });
    const foto = coleta.foto(r, 'recomendacoes');
    paginas.push({ tipo: 'recomendacoes', ...r, recomendacoes, foto, textos: coleta.textos(r, 'recomendacoes') });
  }

  // 10. Conclusão — sempre.
  {
    const r = ref('conclusao');
    const foto = coleta.foto(r, 'conclusao');
    paginas.push({ tipo: 'conclusao', ...r, foto, textos: coleta.textos(r, 'conclusao') });
  }

  return {
    edicao: {
      formato: 1,
      projetoId: projeto.id,
      municipio: projeto.municipio,
      uf: projeto.uf,
      ciclo,
      emitidaEm: diaCivil(hoje),
      paginas,
    },
    faltas: coleta.faltas,
  };
}

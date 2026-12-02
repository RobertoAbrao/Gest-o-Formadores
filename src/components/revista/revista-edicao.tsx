/* eslint-disable @next/next/no-img-element -- as fotos são data URL guardadas no Firestore
   (plano Spark, sem Storage); o otimizador do next/image não se aplica a elas. */
/**
 * A revista na tela: desenha uma `Edicao` (src/lib/revista) com o visual aprovado.
 *
 * O MESMO componente serve à prévia interna (com `mostrarFaltas`, cada lacuna aparece em
 * amarelo no lugar dela) e, na entrega 4, à página pública (sem faltas — só publica
 * quando não falta nada). Não busca dado nenhum: recebe a edição pronta.
 */
import { Barlow, Barlow_Condensed, Source_Serif_4 } from 'next/font/google';
import type { ReactNode } from 'react';
import { ESPELHO, type TextosDe, type TipoPagina } from '@/lib/revista/espelho';
import {
  dataNumerica,
  faixaPercentual,
  fraseContinuidade,
  linhaFinaDevolutiva,
  linhaFinaImplantacao,
  nota,
  numero,
  percentual,
  plural,
  textoEtapas,
} from '@/lib/revista/formatar';
import type {
  Edicao,
  FotoEdicao,
  PaginaAvaliacao,
  PaginaCapa,
  PaginaConclusao,
  PaginaCronograma,
  PaginaDevolutiva,
  PaginaDiagnostico,
  PaginaEdicao,
  PaginaImplantacao,
  PaginaPanorama,
  PaginaRecomendacoes,
  PaginaResultados,
} from '@/lib/revista/tipos';
import type { Indicadores } from '@/lib/revista/indicadores';
import { CORES_GRAFICO, GraficoResultados } from './grafico-resultados';
import s from './revista.module.css';

// Fontes embutidas no build (next/font): a página pública não depende do Google ao abrir.
const fonteTitulo = Barlow_Condensed({ subsets: ['latin'], weight: ['600', '700'], variable: '--fonte-titulo', display: 'swap' });
const fonteRotulo = Barlow({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--fonte-rotulo', display: 'swap' });
const fonteTexto = Source_Serif_4({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--fonte-texto', display: 'swap' });

const LOGO = '/revista/logo-editora-lt.png';

export type VistaRevista = 'a4' | 'celular';

export interface PropsRevista {
  edicao: Edicao;
  /** URL de cada foto pelo id do anexo. Na prévia vem dos anexos; na publicação, da cópia congelada. */
  urlDaFoto: (anexoId: string) => string | undefined;
  /** Prévia: mostra cada lacuna no lugar dela. A edição publicada não tem lacuna. */
  mostrarFaltas: boolean;
  vista: VistaRevista;
}

interface Ctx {
  edicao: Edicao;
  urlDaFoto: PropsRevista['urlDaFoto'];
  mostrarFaltas: boolean;
  numeroDa: (idPagina: string) => number;
}

const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

// ---------------------------------------------------------------------------
// Peças
// ---------------------------------------------------------------------------

function FaltaInline({ rotulo }: { rotulo: string }) {
  return <span className={s.faltaInline}>⚠ Falta: {rotulo}</span>;
}

/** Lê os textos de uma página: o valor, ou (na prévia) o aviso de falta com o nome do campo. */
function leitor<P extends TipoPagina>(tipo: P, textos: TextosDe<P>, ctx: Ctx) {
  const rotulos = ESPELHO[tipo].textos as Record<string, string>;
  return function ler(campo: keyof TextosDe<P> & string): ReactNode {
    const valor = textos[campo] as string | null;
    if (valor) return valor;
    return ctx.mostrarFaltas ? <FaltaInline rotulo={rotulos[campo]} /> : null;
  };
}

function Foto({ foto, rotulo, className, ctx }: { foto: FotoEdicao | null; rotulo: string; className: string; ctx: Ctx }) {
  const url = foto ? ctx.urlDaFoto(foto.anexoId) : undefined;
  if (!foto || !url) {
    return ctx.mostrarFaltas ? (
      <figure className={className}>
        <div className={s.falta}>
          <strong>⚠ Falta:</strong> {rotulo}
        </div>
      </figure>
    ) : null;
  }
  return (
    <figure className={className}>
      <img src={url} alt={foto.legenda ?? rotulo} />
      {foto.legenda && <figcaption>{foto.legenda}</figcaption>}
    </figure>
  );
}

function Pagina({ p, ctx, rodape, className, children }: { p: PaginaEdicao; ctx: Ctx; rodape?: string; className?: string; children: ReactNode }) {
  return (
    <article id={`pagina-${p.id}`} className={cx(s.pagina, className)}>
      <div className={s.corrida}>
        <span>Acompanhamento Pedagógico · {ctx.edicao.municipio}</span>
        <span>{ctx.numeroDa(p.id)}</span>
      </div>
      {children}
      <div className={s.rodape}>
        <span>{rodape ?? 'Revista de Acompanhamento Pedagógico · Editora LT'}</span>
        <span>Edição de {dataNumerica(ctx.edicao.emitidaEm)}</span>
      </div>
    </article>
  );
}

function Banda({ cor, titulo, rotulo }: { cor: 'navy' | 'red' | 'blue'; titulo: string; rotulo: string }) {
  return (
    <div className={cx(s.banda, s[cor])}>
      <h1>{titulo}</h1>
      <div className={s.lado}>
        <div className={s.rotuloBanda}>{rotulo}</div>
        <img className={s.logo} src={LOGO} alt="Editora LT" />
      </div>
    </div>
  );
}

function Kpi({ valor, rotulo, sufixo }: { valor: string; rotulo: string; sufixo?: string }) {
  return (
    <div className={s.kpi}>
      <div className={s.kpiNum}>
        {valor}
        {sufixo && <small>{sufixo}</small>}
      </div>
      <div className={s.kpiRot}>{rotulo}</div>
    </div>
  );
}

/** Os indicadores que existem (null = sem resposta àquela pergunta: não aparece). */
function KpisDeAvaliacao({ ind, quais }: { ind: Indicadores; quais: (keyof Indicadores)[] }) {
  const rotulos: Partial<Record<keyof Indicadores, string>> = {
    materialAtende: 'Material atende plenamente',
    relevanciaOtimaBoa: 'Relevância ótima ou boa',
    conteudosRelevantes: 'Conteúdos relevantes ou fundamentais',
    organizacaoOtimaBoa: 'Organização ótima ou boa',
    notaFormadores: 'Nota média dos formadores',
    notaEditora: 'Avaliação da Editora LT',
  };
  return (
    <>
      {quais.map((k) => {
        const v = ind[k];
        if (v == null) return null;
        const ehNota = k === 'notaFormadores' || k === 'notaEditora';
        return <Kpi key={k} valor={ehNota ? nota(v) : percentual(v)} sufixo={ehNota ? '/5' : undefined} rotulo={rotulos[k] ?? k} />;
      })}
    </>
  );
}

// ---------------------------------------------------------------------------
// Páginas
// ---------------------------------------------------------------------------

function Capa({ p, ctx }: { p: PaginaCapa; ctx: Ctx }) {
  const t = leitor('capa', p.textos, ctx);
  const brasao = p.brasaoAnexoId ? ctx.urlDaFoto(p.brasaoAnexoId) : undefined;
  return (
    <Pagina p={p} ctx={ctx} className={s.capa} rodape={`Secretaria Municipal de Educação de ${p.municipio} com Editora LT`}>
      <div className={cx(s.banda, s.navy)}>
        <div>
          <div className={s.sobretitulo}>Revista de Acompanhamento Pedagógico</div>
          <h1 style={{ marginTop: 8 }}>{p.municipio}</h1>
          <div className={s.edicaoCapa}>
            {p.uf} · Ciclo {p.ciclo} · Edição de {dataNumerica(ctx.edicao.emitidaEm)}
          </div>
        </div>
        <div className={s.lado}>
          {brasao ? (
            <img className={s.brasao} src={brasao} alt={`Brasão de ${p.municipio}`} />
          ) : (
            ctx.mostrarFaltas && <FaltaInline rotulo="brasão" />
          )}
          <img className={s.logo} src={LOGO} alt="Editora LT" />
        </div>
      </div>
      <div className={s.miolo}>
        <div className={s.gradeCapa}>
          <div className={s.coluna}>
            <span className={s.chip}>Síntese geral</span>
            <h2 className={s.manchete}>{t('manchete')}</h2>
            <p className={s.linhaFina}>{t('linhaFina')}</p>
            <Foto foto={p.foto} rotulo={ESPELHO.capa.foto} className={s.fotoCapa} ctx={ctx} />
            <p className={s.capitular}>{t('abertura')}</p>
          </div>
          <aside className={s.lateral}>
            <h4>Eixos do ciclo</h4>
            <div className={s.eixo}>
              <span className={s.chip}>Adesão</span>
              <div className={s.eixoTitulo}>
                {p.alunos ? `${numero(p.alunos)} estudantes atendidos em toda a rede` : ctx.mostrarFaltas && <FaltaInline rotulo="quantidade de alunos" />}
              </div>
              <div className={s.eixoSub}>{textoEtapas(p.etapas.realizadas, p.etapas.planejadas)}</div>
            </div>
            <div className={s.eixo}>
              <span className={s.chip}>Avaliação</span>
              <div className={s.eixoTitulo}>{plural(p.simulados, 'simulado aplicado', 'simulados aplicados')}</div>
              <div className={s.eixoSub}>{t('avaliacaoDetalhe')}</div>
            </div>
            <div className={s.eixo}>
              <span className={s.chip}>Foco</span>
              <div className={s.eixoTitulo}>{t('foco')}</div>
              <div className={s.eixoSub}>{t('focoDetalhe')}</div>
            </div>
            <div>
              <h4>Nesta edição</h4>
              <ol className={s.indice}>
                {ctx.edicao.paginas.slice(1).map((x, i) => (
                  <li key={x.id}>
                    <b>{String(i + 2).padStart(2, '0')}</b>
                    {x.titulo}
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </div>
    </Pagina>
  );
}

function Panorama({ p, ctx }: { p: PaginaPanorama; ctx: Ctx }) {
  const t = leitor('panorama', p.textos, ctx);
  const frase = fraseContinuidade(p);
  return (
    <Pagina p={p} ctx={ctx}>
      <div className={s.miolo}>
        <span className={cx(s.chip, s.claro)}>Panorama geral · indicadores-chave</span>
        <h2 className={s.manchete}>{t('manchete')}</h2>
        <p className={s.linhaFina}>{t('linhaFina')}</p>
        <div className={cx(s.kpis, s.kpis3)}>
          {p.alunos != null && <Kpi valor={numero(p.alunos)} rotulo="Alunos acompanhados" />}
          <Kpi valor={numero(p.marcos)} rotulo={p.marcos === 1 ? 'Marco executado' : 'Marcos executados'} />
          {p.aprovacaoPratica != null && <Kpi valor={percentual(p.aprovacaoPratica)} rotulo="Aprovação prática" />}
        </div>
        <div className={s.grade2}>
          <div>
            <h4>Compromisso da rede escolar</h4>
            <p>{t('compromisso')}</p>
          </div>
          <div>
            <h4>Continuidade pedagógica</h4>
            {frase && <p>{frase}</p>}
            <div className={s.citacao}>
              <p>{p.textos.citacao ? `“${p.textos.citacao}”` : t('citacao')}</p>
              <div className={s.assina}>{t('citacaoAutor')}</div>
            </div>
          </div>
        </div>
      </div>
    </Pagina>
  );
}

function Cronograma({ p, ctx }: { p: PaginaCronograma; ctx: Ctx }) {
  const t = leitor('cronograma', p.textos, ctx);
  const r = p.resumo;
  return (
    <Pagina p={p} ctx={ctx}>
      <Banda cor="red" titulo="Cronograma" rotulo={`Linha do tempo · ${ctx.edicao.ciclo} · marcos oficiais`} />
      <div className={s.miolo}>
        <span className={cx(s.chip, s.borda)}>Marcos temporais</span>
        <h2 className={s.manchete}>{t('manchete')}</h2>
        <p className={s.linhaFina}>{t('linhaFina')}</p>
        {/* Mais de 7 etapas não cabem lado a lado no A4: viram duas colunas verticais. */}
        <ol className={cx(s.tempo, p.marcos.length > 7 && s.tempoLongo)}>
          {p.marcos.map((m, i) => (
            <li key={i} className={s[m.tipo]}>
              <span className={s.ponto} />
              <div className={s.quando}>{m.periodo}</div>
              <div className={s.oque}>{m.titulo}</div>
              {m.detalhes && <div className={s.det}>{m.detalhes}</div>}
            </li>
          ))}
          <li className={s.fim}>
            <span className={s.ponto} />
            <div className={s.quando}>Ciclo {ctx.edicao.ciclo}</div>
            <div className={s.oque}>{p.situacao === 'concluido' ? 'Concluído' : 'Em andamento'}</div>
          </li>
        </ol>
        <div className={s.assina}>O ciclo em números</div>
        <div className={s.kpis}>
          <Kpi valor={numero(r.meses)} rotulo={r.meses === 1 ? 'Mês de acompanhamento' : 'Meses de acompanhamento'} />
          <Kpi valor={numero(r.simulados)} rotulo={r.simulados === 1 ? 'Simulado aplicado' : 'Simulados aplicados'} />
          <Kpi valor={numero(r.devolutivas)} rotulo={r.devolutivas === 1 ? 'Devolutiva presencial' : 'Devolutivas presenciais'} />
          {r.participantesDevolutivas != null && (
            <Kpi valor={numero(r.participantesDevolutivas)} rotulo={r.devolutivas === 1 ? 'Participantes na devolutiva' : 'Participantes nas devolutivas'} />
          )}
        </div>
        <div className={s.grade2}>
          <div><p>{t('analise')}</p></div>
          <div><p>{t('ritmo')}</p></div>
        </div>
      </div>
    </Pagina>
  );
}

function Implantacao({ p, ctx }: { p: PaginaImplantacao; ctx: Ctx }) {
  const t = leitor('implantacao', p.textos, ctx);
  const linhaFina = linhaFinaImplantacao(p.participantes, p.registros);
  return (
    <Pagina p={p} ctx={ctx}>
      <div className={s.miolo}>
        <span className={cx(s.chip, s.claro)}>Estruturação</span>
        <h2 className={s.manchete}>{t('manchete')}</h2>
        {linhaFina && <p className={s.linhaFina}>{linhaFina}</p>}
        <div className={s.grade2}>
          <Foto foto={p.foto} rotulo={ESPELHO.implantacao.foto} className={s.fotoM} ctx={ctx} />
          <div>
            <p>{t('texto')}</p>
            <p>{t('gestao')}</p>
          </div>
        </div>
        <h4>Pilares de atuação</h4>
        {p.pilares.length > 0 ? (
          <div className={s.cards}>
            {p.pilares.map((pilar) => (
              <div key={pilar.material} className={s.card}>
                <span className={s.cardRotulo}>{pilar.material}</span>
                <div className={s.cardTitulo}>{pilar.anos}</div>
                {pilar.componentes && <p>{pilar.componentes}</p>}
              </div>
            ))}
          </div>
        ) : (
          ctx.mostrarFaltas && <div className={s.falta}><strong>⚠ Falta:</strong> o que o município comprou (no cadastro do projeto)</div>
        )}
      </div>
    </Pagina>
  );
}

function Avaliacao({ p, ctx }: { p: PaginaAvaliacao; ctx: Ctx }) {
  const t = leitor('avaliacao', p.textos, ctx);
  return (
    <Pagina p={p} ctx={ctx}>
      <div className={s.miolo}>
        <span className={cx(s.chip, s.claro)}>Avaliação docente</span>
        <h2 className={s.manchete}>{t('manchete')}</h2>
        <p className={s.linhaFina}>{t('linhaFina')}</p>
        <div className={s.kpis}>
          <KpisDeAvaliacao ind={p.indicadores} quais={['materialAtende', 'relevanciaOtimaBoa', 'notaFormadores', 'notaEditora']} />
        </div>
        <div className={s.assina}>Base: {plural(p.indicadores.respostas, 'avaliação', 'avaliações')} dos participantes da formação</div>
        <div className={s.grade2}>
          <Foto foto={p.foto} rotulo={ESPELHO.avaliacao.foto} className={s.fotoP} ctx={ctx} />
          <div>
            <h4>Destaques dos relatos docentes</h4>
            {p.relatos.map((r, i) => (
              <p key={i}>
                <b>{r.titulo}:</b> {r.texto}
              </p>
            ))}
            {p.relatos.length === 0 && ctx.mostrarFaltas && <FaltaInline rotulo="relatos dos professores" />}
          </div>
        </div>
      </div>
    </Pagina>
  );
}

function Resultados({ p, ctx }: { p: PaginaResultados; ctx: Ctx }) {
  const t = leitor('resultados', p.textos, ctx);
  return (
    <Pagina p={p} ctx={ctx}>
      <div className={s.miolo}>
        <span className={cx(s.chip, s.claro)}>Resultados e séries históricas</span>
        <h2 className={s.manchete}>{t('manchete')}</h2>
        <p className={s.linhaFina}>{t('linhaFina')}</p>
        <div>
          <div className={s.cabecalhoGrafico}>
            <div className={s.assina}>Desempenho por aplicação (%) · Ciclo {ctx.edicao.ciclo}</div>
            <div className={s.legenda}>
              <span><i style={{ background: CORES_GRAFICO.redacao }} />Redação</span>
              <span><i style={{ background: CORES_GRAFICO.simulados }} />Simulados</span>
            </div>
          </div>
          <GraficoResultados aplicacoes={p.aplicacoes} />
        </div>
        <div className={s.grade2}>
          <div>
            <h4>Trajetória da Redação</h4>
            <p>{t('trajetoriaRedacao')}</p>
          </div>
          <div>
            <h4>Consistência nos simulados gerais</h4>
            <p>{t('consistencia')}</p>
          </div>
        </div>
      </div>
    </Pagina>
  );
}

function Devolutiva({ p, ctx }: { p: PaginaDevolutiva; ctx: Ctx }) {
  const t = leitor('devolutiva', p.textos, ctx);
  return (
    <Pagina p={p} ctx={ctx}>
      <div className={s.miolo}>
        <span className={cx(s.chip, s.claro)}>Intervenção e formação · {p.titulo}</span>
        <h2 className={s.manchete}>{t('manchete')}</h2>
        <p className={s.linhaFina}>{linhaFinaDevolutiva(p.data, p.participantes)}</p>
        <div className={s.grade2}>
          <Foto foto={p.foto} rotulo={ESPELHO.devolutiva.foto} className={s.fotoG} ctx={ctx} />
          <div className={s.coluna}>
            {p.indicadores && (
              <>
                <div className={cx(s.kpis, s.kpis2)}>
                  <KpisDeAvaliacao ind={p.indicadores} quais={['conteudosRelevantes', 'organizacaoOtimaBoa', 'materialAtende', 'notaFormadores']} />
                </div>
                <div className={s.assina}>Base: {plural(p.indicadores.respostas, 'avaliação', 'avaliações')} dos participantes</div>
              </>
            )}
            <div>
              <h4>Impacto na prática</h4>
              <p>{t('impacto')}</p>
            </div>
          </div>
        </div>
      </div>
    </Pagina>
  );
}

function Diagnostico({ p, ctx }: { p: PaginaDiagnostico; ctx: Ctx }) {
  const t = leitor('diagnostico', p.textos, ctx);
  return (
    <Pagina p={p} ctx={ctx}>
      <Banda cor="blue" titulo="Diagnóstico" rotulo="Mapa de habilidades" />
      <div className={s.miolo}>
        <span className={s.chip}>Foco de intervenção</span>
        <h2 className={s.manchete}>{t('manchete')}</h2>
        <div className={s.assina}>Não consolidação por ano e componente</div>
        {p.habilidades.length > 0 ? (
          <table className={s.tabelaHab}>
            <thead>
              <tr>
                <th>Ano</th>
                <th>Componente</th>
                <th>Código</th>
                <th className={s.colBarra} />
                <th className={s.pct}>Não consolid.</th>
              </tr>
            </thead>
            <tbody>
              {p.habilidades.map((h, i) => (
                <tr key={i}>
                  <td>{h.ano}</td>
                  <td>{h.componente}</td>
                  <td>{h.codigo}</td>
                  <td className={s.colBarra}>
                    <div className={s.barrinha}>
                      <span style={{ width: `${h.ate ?? h.naoConsolidacao ?? 0}%` }} />
                    </div>
                  </td>
                  <td className={s.pct}>{faixaPercentual(h.naoConsolidacao ?? 0, h.ate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          ctx.mostrarFaltas && <div className={s.falta}><strong>⚠ Falta:</strong> mapa de habilidades (pelo menos uma linha)</div>
        )}
        <div className={s.grade2}>
          <div>
            <h4>Maiores lacunas</h4>
            <p>{t('atencao')}</p>
          </div>
          <div>
            <h4>Onde a rede está mais estável</h4>
            <p>{t('estabilidade')}</p>
            <div className={s.destaque} style={{ marginTop: 12 }}>{t('destaque')}</div>
          </div>
        </div>
      </div>
    </Pagina>
  );
}

function Recomendacoes({ p, ctx }: { p: PaginaRecomendacoes; ctx: Ctx }) {
  const t = leitor('recomendacoes', p.textos, ctx);
  return (
    <Pagina p={p} ctx={ctx}>
      <div className={s.miolo}>
        <span className={cx(s.chip, s.claro)}>Recomendações práticas</span>
        <h2 className={s.manchete}>{t('manchete')}</h2>
        <div className={s.grade2}>
          <div className={s.recs}>
            {p.recomendacoes.map((r, i) => (
              <div key={i} className={s.rec}>
                <div className={s.recNum}>{i + 1}</div>
                <div>
                  {r ? (
                    <>
                      <div className={s.recTitulo}>{r.titulo}</div>
                      <p>{r.texto}</p>
                    </>
                  ) : (
                    ctx.mostrarFaltas && <FaltaInline rotulo={`recomendação ${i + 1}`} />
                  )}
                </div>
              </div>
            ))}
          </div>
          <Foto foto={p.foto} rotulo={ESPELHO.recomendacoes.foto} className={s.fotoG} ctx={ctx} />
        </div>
      </div>
    </Pagina>
  );
}

function Conclusao({ p, ctx }: { p: PaginaConclusao; ctx: Ctx }) {
  const t = leitor('conclusao', p.textos, ctx);
  const m = ctx.edicao.municipio;
  return (
    <Pagina p={p} ctx={ctx} rodape={`Parceria: Secretaria Municipal de Educação de ${m} & Editora LT`}>
      <Banda cor="navy" titulo="Conclusão" rotulo={`Secretaria de Educação · ${m}`} />
      <div className={s.miolo}>
        <span className={cx(s.chip, s.borda)}>Encerramento do ciclo</span>
        <h2 className={s.manchete}>{t('manchete')}</h2>
        <div className={s.grade2}>
          <div>
            <p className={s.capitular}>{t('texto')}</p>
            <p>{t('desafio')}</p>
            <div className={s.mensagem}>
              <h4>Mensagem final</h4>
              <p>{t('mensagemFinal')}</p>
            </div>
          </div>
          <Foto foto={p.foto} rotulo={ESPELHO.conclusao.foto} className={s.fotoG} ctx={ctx} />
        </div>
      </div>
    </Pagina>
  );
}

function PaginaDaEdicao({ p, ctx }: { p: PaginaEdicao; ctx: Ctx }) {
  switch (p.tipo) {
    case 'capa': return <Capa p={p} ctx={ctx} />;
    case 'panorama': return <Panorama p={p} ctx={ctx} />;
    case 'cronograma': return <Cronograma p={p} ctx={ctx} />;
    case 'implantacao': return <Implantacao p={p} ctx={ctx} />;
    case 'avaliacao': return <Avaliacao p={p} ctx={ctx} />;
    case 'resultados': return <Resultados p={p} ctx={ctx} />;
    case 'devolutiva': return <Devolutiva p={p} ctx={ctx} />;
    case 'diagnostico': return <Diagnostico p={p} ctx={ctx} />;
    case 'recomendacoes': return <Recomendacoes p={p} ctx={ctx} />;
    case 'conclusao': return <Conclusao p={p} ctx={ctx} />;
  }
}

export function RevistaEdicao({ edicao, urlDaFoto, mostrarFaltas, vista }: PropsRevista) {
  const ctx: Ctx = {
    edicao,
    urlDaFoto,
    mostrarFaltas,
    numeroDa: (id) => edicao.paginas.findIndex((p) => p.id === id) + 1,
  };
  // A moldura fica POR FORA: a largura dela é o que a container query de .revista enxerga.
  return (
    <div className={cx(vista === 'a4' ? s.molduraA4 : s.molduraCelular, fonteTitulo.variable, fonteRotulo.variable, fonteTexto.variable)}>
      <div className={s.revista}>
        {edicao.paginas.map((p) => (
          <PaginaDaEdicao key={p.id} p={p} ctx={ctx} />
        ))}
      </div>
    </div>
  );
}

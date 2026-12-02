/**
 * Gráfico "Desempenho por aplicação": barras agrupadas (Redação × Simulados), um eixo
 * de 0 a 100. Cores da marca validadas com o validador da skill dataviz em 02/12/2026
 * (azul #08a3db × vermelho #e41b2e sobre o creme: passa em daltonismo; o azul tem
 * contraste baixo com o fundo, por isso a tabela com todos os números vem logo abaixo).
 *
 * Desenhado em DUAS larguras (celular e A4) e o CSS mostra a que cabe: assim a impressão
 * não depende da largura da tela. No protótipo, desenhar uma vez e esticar fez o gráfico
 * crescer na impressão e empurrar o rodapé para uma 11ª página.
 */
import type { AplicacaoEdicao } from '@/lib/revista/tipos';
import { percentual } from '@/lib/revista/formatar';
import s from './revista.module.css';

const AZUL = '#08a3db';
const VERMELHO = '#e41b2e';
const TINTA = '#1d2433';
const SUAVE = '#5b6475';

function barra(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

function Svg({ aplicacoes, largura, altura, className }: { aplicacoes: AplicacaoEdicao[]; largura: number; altura: number; className: string }) {
  const m = { l: 34, r: 8, t: 18, b: 30 };
  const ih = altura - m.t - m.b;
  const iw = largura - m.l - m.r;
  const y = (v: number) => m.t + ih - (v / 100) * ih;
  const grupo = iw / Math.max(aplicacoes.length, 1);
  const bw = Math.min(40, grupo / 2 - 8);
  const curto = grupo < 110;
  const ultimo = aplicacoes.length - 1;
  const menorRedacao = aplicacoes.reduce<number | null>(
    (min, a, i) => (a.redacao != null && (min === null || a.redacao < (aplicacoes[min].redacao ?? Infinity)) ? i : min),
    null,
  );

  return (
    <svg
      className={className}
      viewBox={`0 0 ${largura} ${altura}`}
      role="img"
      aria-label="Desempenho de Redação e Simulados por aplicação"
      style={{ fontFamily: 'var(--fonte-rotulo), sans-serif' }}
    >
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={m.l} x2={largura - m.r} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#9aa1ad' : '#eceef2'} />
          <text x={m.l - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill={SUAVE}>{v}</text>
        </g>
      ))}
      {aplicacoes.map((a, i) => {
        const cx = m.l + grupo * i + grupo / 2;
        const x1 = cx - bw - 1;
        const x2 = cx + 1;
        const rotulo = `${a.numero}ª${curto ? '' : ' aplicação'}`;
        const falta = a.redacao == null || a.simulados == null;
        return (
          <g key={a.numero}>
            <text x={cx} y={altura - 8} textAnchor="middle" fontSize={12} fontWeight={600} fill={TINTA}>{rotulo}</text>
            {falta ? (
              <>
                <rect x={x1} y={y(100)} width={bw * 2 + 2} height={ih} fill="#fff8e1" stroke="#c98a00" strokeDasharray="5 4" strokeWidth={1.5} />
                <text x={cx} y={y(50)} textAnchor="middle" fontSize={13} fontWeight={700} fill="#6b4a00">⚠ falta</text>
              </>
            ) : (
              <>
                {([['Redação', a.redacao!, x1, AZUL], ['Simulados', a.simulados!, x2, VERMELHO]] as const).map(([nome, v, x, cor]) => (
                  <g key={nome}>
                    <path d={barra(x, y(v), bw, y(0) - y(v), 4)} fill={cor} />
                    {/* Alvo maior que a barra, com a dica nativa do navegador. */}
                    <rect x={x - 4} y={m.t} width={bw + 8} height={ih} fill="transparent">
                      <title>{`${nome} · ${a.numero}ª aplicação: ${percentual(v)}`}</title>
                    </rect>
                  </g>
                ))}
                {/* Rótulos seletivos: o ponto mais baixo da Redação e a última aplicação. */}
                {(i === menorRedacao || i === ultimo) && (
                  <text x={x1 + bw / 2} y={y(a.redacao!) - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill={TINTA}>{percentual(a.redacao!)}</text>
                )}
                {i === ultimo && (
                  <text x={x2 + bw / 2} y={y(a.simulados!) - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill={TINTA}>{percentual(a.simulados!)}</text>
                )}
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function GraficoResultados({ aplicacoes }: { aplicacoes: AplicacaoEdicao[] }) {
  const celula = (chave: number, v: number | null) =>
    v == null ? <td key={chave} className={s.vazio}>falta</td> : <td key={chave}>{percentual(v)}</td>;
  return (
    <div className={s.grafico}>
      <Svg aplicacoes={aplicacoes} largura={330} altura={220} className={s.gEstreito} />
      <Svg aplicacoes={aplicacoes} largura={698} altura={260} className={s.gLargo} />
      <table className={s.tabelaGraf}>
        <thead>
          <tr>
            <th>Aplicação</th>
            {aplicacoes.map((a) => <th key={a.numero}>{a.numero}ª</th>)}
          </tr>
        </thead>
        <tbody>
          <tr><td>Redação</td>{aplicacoes.map((a) => celula(a.numero, a.redacao))}</tr>
          <tr><td>Simulados</td>{aplicacoes.map((a) => celula(a.numero, a.simulados))}</tr>
        </tbody>
      </table>
    </div>
  );
}

export const CORES_GRAFICO = { redacao: AZUL, simulados: VERMELHO };

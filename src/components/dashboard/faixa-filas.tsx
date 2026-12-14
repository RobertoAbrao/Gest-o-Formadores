'use client';

import Link from 'next/link';
import { AlertCircle, ArrowRight, ArrowUpRight, CalendarX, Clock, UserRound, type LucideIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { classeDoCartao, FILEIRA_DE_CARTOES, MioloDoCartao, type TomDoCartao } from '@/components/layout/cartao-resumo';
import { cn } from '@/lib/utils';

export interface FilaDaFaixa {
  id: string;
  rotulo: string;
  dica: string;
  /** Cor do número quando há algo na fila. */
  tom: string;
  /** `null` = não deu para carregar: mostra "—", porque um 0 falso é pior que um erro. */
  n: number | null;
  /** Fila de formação: abre o /quadro já filtrado. Sem `href`, filtra a própria tela. */
  href?: string;
  /** Rótulo pequeno acima da primeira fila de um grupo ("Demandas"). */
  grupo?: string;
}

const VISUAL: Record<string, { Icone: LucideIcon; tom: TomDoCartao }> = {
  atrasadas: { Icone: Clock, tom: 'vermelho' },
  'em-breve': { Icone: ArrowRight, tom: 'ambar' },
  'sem-formador': { Icone: UserRound, tom: 'azul' },
  'dem-vencidas': { Icone: CalendarX, tom: 'vermelho' },
  'dem-sem-prazo': { Icone: AlertCircle, tom: 'verde' },
};

/**
 * Contadores clicáveis no topo do Dashboard, no mesmo desenho da BarraFilas do
 * /quadro: no celular rolam de lado; a partir do `sm` viram grade.
 */
export function FaixaFilas({
  filas,
  ativa,
  carregando,
  onFiltrar,
}: {
  filas: FilaDaFaixa[];
  ativa: string | null;
  carregando: boolean;
  onFiltrar: (id: string | null) => void;
}) {
  return (
    <div className={FILEIRA_DE_CARTOES}>
      {filas.map((fila) => {
        if (carregando) {
          return (
            <div key={fila.id} className="min-h-[5.5rem] min-w-[10rem] shrink-0 rounded-xl border bg-card p-4 sm:min-w-0">
              <Skeleton className="h-6 w-8" />
              <Skeleton className="mt-2 h-3 w-24" />
            </div>
          );
        }

        const ativaAgora = ativa === fila.id;
        const { Icone, tom } = VISUAL[fila.id] ?? VISUAL['sem-formador'];
        const classe = cn(classeDoCartao(tom, true), ativaAgora && 'border-primary bg-primary/5 ring-1 ring-primary');
        const conteudo = (
          <>
            {fila.href && <ArrowUpRight className="absolute right-2 top-2 h-3.5 w-3.5 text-muted-foreground" aria-hidden />}
            <MioloDoCartao Icone={Icone} tom={tom} valor={fila.n === null ? '—' : fila.n} rotulo={fila.rotulo} />
          </>
        );

        return (
          <Tooltip key={fila.id}>
            <TooltipTrigger asChild>
              {fila.href ? (
                <Link href={fila.href} className={classe}>
                  {conteudo}
                </Link>
              ) : (
                <button type="button" aria-pressed={ativaAgora} onClick={() => onFiltrar(ativaAgora ? null : fila.id)} className={classe}>
                  {conteudo}
                </button>
              )}
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              {fila.dica}
              <span className="mt-1 block text-muted-foreground">
                {fila.href ? 'Abre o Acompanhamento já filtrado.' : ativaAgora ? 'Clique para remover o filtro.' : 'Clique para filtrar a lista.'}
              </span>
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

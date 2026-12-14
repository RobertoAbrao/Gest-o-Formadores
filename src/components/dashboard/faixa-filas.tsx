'use client';

import Link from 'next/link';
import { AlertCircle, ArrowRight, ArrowUpRight, CalendarX, Clock, UserRound, type LucideIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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

const VERMELHO = 'bg-destructive/10 text-destructive';
const ICONES: Record<string, { Icone: LucideIcon; cor: string }> = {
  atrasadas: { Icone: Clock, cor: VERMELHO },
  'em-breve': { Icone: ArrowRight, cor: 'bg-amber-100 text-amber-800' },
  'sem-formador': { Icone: UserRound, cor: 'bg-blue-50 text-blue-800' },
  'dem-vencidas': { Icone: CalendarX, cor: VERMELHO },
  'dem-sem-prazo': { Icone: AlertCircle, cor: 'bg-emerald-50 text-emerald-700' },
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
    <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:px-0 xl:grid-cols-5">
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
        const classe = cn(
          'relative flex min-h-[5.5rem] min-w-[10rem] shrink-0 snap-start items-start gap-3 rounded-xl border bg-card p-3 text-left shadow-sm transition-all sm:min-w-0 sm:p-4',
          'hover:-translate-y-px hover:border-primary/30 hover:shadow-md',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          ativaAgora && 'border-primary bg-primary/5 ring-1 ring-primary'
        );
        const { Icone, cor } = ICONES[fila.id] ?? ICONES['sem-formador'];
        const conteudo = (
          <>
            {fila.href && <ArrowUpRight className="absolute right-2 top-2 h-3.5 w-3.5 text-muted-foreground" aria-hidden />}
            <span aria-hidden className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]', cor)}>
              <Icone className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0">
              <span className={cn('block text-2xl font-extrabold leading-none tabular-nums', !fila.n && 'text-muted-foreground/40')}>
                {fila.n === null ? '—' : fila.n}
              </span>
              <span className="mt-1.5 block text-xs leading-snug text-muted-foreground">{fila.rotulo}</span>
            </span>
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

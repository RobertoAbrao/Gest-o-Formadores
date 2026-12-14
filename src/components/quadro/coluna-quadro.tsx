'use client';

import { useState, type ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { FASES, type FaseFormacao } from '@/lib/fase-formacao';
import { cn } from '@/lib/utils';

/** Poucos de saída, para o quadro caber na tela; o resto entra no "Ver outras" (Concluída cresce sem parar). */
const PRIMEIRAS = 5;
const PAGINA = 25;

export function ColunaQuadro<T>({
  fase,
  itens,
  total,
  filtrando,
  renderCard,
  className,
}: {
  fase: FaseFormacao;
  itens: T[];
  /** Quantos há na coluna sem filtro — para mostrar "3/9" quando há fila ou busca. */
  total: number;
  filtrando: boolean;
  renderCard: (item: T) => ReactNode;
  className?: string;
}) {
  const [extra, setExtra] = useState(0);
  const config = FASES[fase];
  const visiveis = itens.slice(0, (filtrando ? PAGINA : PRIMEIRAS) + extra);
  const restantes = itens.length - visiveis.length;
  const pede = fase === 'encerrada' && itens.length > 0;

  return (
    <section aria-label={config.titulo} className={cn('flex min-w-0 flex-col overflow-hidden rounded-xl border bg-secondary/60', className)}>
      <div className="flex min-h-[52px] items-center gap-2 border-b bg-card px-3 py-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex min-w-0 items-center gap-2">
              <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', config.ponto)} />
              <h2 className="truncate text-xs font-extrabold tracking-wide">{config.titulo}</h2>
              <span
                className={cn(
                  'flex h-6 min-w-6 shrink-0 items-center justify-center rounded-lg border bg-background px-1.5 text-[11px] font-extrabold tabular-nums text-muted-foreground',
                  pede && 'border-destructive/20 bg-destructive/5 text-destructive'
                )}
              >
                {itens.length}
                {filtrando && total !== itens.length && <span className="font-normal">/{total}</span>}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent>{config.dica}</TooltipContent>
        </Tooltip>
      </div>

      <div className="flex flex-col gap-2 p-2">
        {itens.length === 0 ? (
          <p className="rounded-[10px] border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
            {filtrando ? 'Nada aqui com este filtro.' : 'Nenhuma formação nesta fase.'}
          </p>
        ) : (
          visiveis.map((item) => renderCard(item))
        )}
        {(restantes > 0 || extra > 0) && (
          <button
            type="button"
            onClick={() => setExtra((e) => (restantes > 0 ? e + PAGINA : 0))}
            className="min-h-9 w-full rounded-lg border border-dashed border-[#c9d1df] bg-card/50 text-xs font-bold text-[#607292] hover:border-[#8fa3cc] hover:bg-card"
          >
            {restantes === 0 ? 'Mostrar menos' : restantes === 1 ? 'Ver mais 1 formação' : `Ver outras ${restantes} formações`}
          </button>
        )}
      </div>
    </section>
  );
}

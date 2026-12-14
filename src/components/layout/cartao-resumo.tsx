/** Cartão de resumo (número + rótulo) do Dashboard, do Acompanhamento e das demais telas. */
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type TomDoCartao = 'vermelho' | 'ambar' | 'azul' | 'verde' | 'neutro';

const TONS: Record<TomDoCartao, { barra: string; icone: string }> = {
  vermelho: { barra: 'before:bg-[#e36b70]', icone: 'bg-destructive/10 text-destructive' },
  ambar: { barra: 'before:bg-[#e0ab39]', icone: 'bg-amber-100 text-amber-800' },
  azul: { barra: 'before:bg-[#6281ca]', icone: 'bg-blue-50 text-blue-800' },
  verde: { barra: 'before:bg-emerald-500', icone: 'bg-emerald-50 text-emerald-700' },
  neutro: { barra: 'before:bg-[#cfdaef]', icone: 'bg-muted text-[#5b6e94]' },
};

/** A fileira dos cartões: rola de lado no celular, vira grade a partir do sm. */
export const FILEIRA_DE_CARTOES =
  '-mx-4 flex snap-x gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:px-0 xl:grid-cols-5';

export const classeDoCartao = (tom: TomDoCartao, clicavel = false) =>
  cn(
    'relative flex min-h-[5.5rem] min-w-[10rem] shrink-0 snap-start items-center gap-3 overflow-hidden rounded-xl border bg-card p-3 text-left shadow-sm sm:min-w-0 sm:p-4',
    "before:absolute before:bottom-3.5 before:left-0 before:top-3.5 before:w-[3px] before:rounded-r before:content-['']",
    TONS[tom].barra,
    clicavel &&
      'transition-all hover:-translate-y-px hover:border-primary/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
  );

export function MioloDoCartao({
  Icone,
  tom,
  valor,
  rotulo,
}: {
  Icone: LucideIcon;
  tom: TomDoCartao;
  valor: ReactNode;
  rotulo: ReactNode;
}) {
  return (
    <>
      <span aria-hidden className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]', TONS[tom].icone)}>
        <Icone className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0">
        <span className={cn('block text-2xl font-extrabold leading-none tabular-nums', !valor && 'text-muted-foreground/40')}>{valor}</span>
        <span className="mt-1.5 block text-xs leading-snug text-muted-foreground">{rotulo}</span>
      </span>
    </>
  );
}

/** O cartão que só informa (não filtra nem navega). */
export function CartaoResumo(props: { Icone: LucideIcon; tom: TomDoCartao; valor: ReactNode; rotulo: ReactNode }) {
  return (
    <div className={classeDoCartao(props.tom)}>
      <MioloDoCartao {...props} />
    </div>
  );
}

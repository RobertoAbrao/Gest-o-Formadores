'use client';

/** O topo do Dashboard e a moldura de "Precisa de você" (repaginação de 14/12/2026). */
import type { ReactNode } from 'react';
import { Clock, Info, X } from 'lucide-react';

export function CabecalhoDoDashboard({
  data,
  pendentes,
  children,
}: {
  /** "segunda-feira, 14 de dezembro de 2026" */
  data: string;
  /** `null` enquanto carrega. */
  pendentes: number | null;
  /** Os botões à direita. */
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-headline text-3xl font-bold leading-tight tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {data.charAt(0).toUpperCase() + data.slice(1)}
          {pendentes !== null && (
            <>
              {' · '}
              <strong className="text-foreground">
                {pendentes === 0
                  ? 'nada pendente para hoje'
                  : `${pendentes} ${pendentes === 1 ? 'item precisa' : 'itens precisam'} de você hoje`}
              </strong>
            </>
          )}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </div>
  );
}

export function PainelDoDia({
  filtro,
  onLimparFiltro,
  rodape,
  children,
}: {
  filtro?: string;
  onLimparFiltro: () => void;
  /** As faixas recolhíveis ("Sem prazo", "Ontem"). */
  rodape?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby="precisa-de-voce" className="overflow-hidden rounded-2xl border bg-card shadow-[0_8px_28px_rgba(28,43,72,0.055)]">
      <div className="p-3 sm:p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="precisa-de-voce" className="text-lg font-bold tracking-tight">
              Precisa de você
            </h2>
            <p className="text-xs text-muted-foreground">Uma visão priorizada para você decidir o próximo passo.</p>
          </div>
          {filtro ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary py-0.5 pl-3 pr-1 text-sm font-semibold">
              Filtrando: {filtro}
              <button type="button" aria-label="Limpar filtro" onClick={onLimparFiltro} className="rounded-full p-0.5 hover:bg-primary/10">
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden /> Atualiza sozinho
            </span>
          )}
        </div>
        {children}
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-background px-3 py-2.5 text-[11px] text-muted-foreground">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          As tarefas estão ordenadas pela data. Use “Concluir” somente após confirmar que a atividade foi finalizada.
        </p>
      </div>
      {rodape}
    </section>
  );
}

'use client';

import { ArrowRight, CalendarX2, Clock, MessageSquare, Search, UserRound, CalendarOff, X, type LucideIcon } from 'lucide-react';
import { classeDoCartao, FILEIRA_DE_CARTOES, MioloDoCartao, type TomDoCartao } from '@/components/layout/cartao-resumo';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { PendenciaProjeto } from '@/lib/alertas';
import { cn } from '@/lib/utils';
import { FILAS, type FilaId } from './quadro-modelo';

const VISUAL: Record<FilaId, { Icone: LucideIcon; tom: TomDoCartao }> = {
  atrasadas: { Icone: Clock, tom: 'vermelho' },
  'em-breve': { Icone: ArrowRight, tom: 'ambar' },
  'sem-formador': { Icone: UserRound, tom: 'neutro' },
  'sem-data': { Icone: CalendarOff, tom: 'neutro' },
  'avaliacao-aberta': { Icone: MessageSquare, tom: 'azul' },
};

/** Os dois filtros mais usados, à mão junto da busca; os demais são os cartões. */
const ATALHOS: { id: FilaId | null; rotulo: string }[] = [
  { id: null, rotulo: 'Todas' },
  { id: 'atrasadas', rotulo: 'Atrasadas' },
  { id: 'sem-formador', rotulo: 'Sem formador' },
];

/**
 * Filas (cartões que também são filtros) + painel de busca, no modelo aprovado em 14/12/2026.
 * As etapas de projeto sem data ficam num botão à parte: não são formações, então
 * não filtram o quadro — só listam o que falta agendar.
 */
export function BarraFilas({
  contagem,
  filaAtiva,
  onFila,
  busca,
  onBusca,
  pendencias,
}: {
  contagem: Record<FilaId, number>;
  filaAtiva: FilaId | null;
  onFila: (id: FilaId | null) => void;
  busca: string;
  onBusca: (v: string) => void;
  pendencias: PendenciaProjeto[];
}) {
  return (
    <div className="space-y-3">
      <div className={FILEIRA_DE_CARTOES}>
        {FILAS.map((fila) => {
          const ativa = filaAtiva === fila.id;
          const { Icone, tom } = VISUAL[fila.id];
          return (
            <Tooltip key={fila.id}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-pressed={ativa}
                  onClick={() => onFila(ativa ? null : fila.id)}
                  className={cn(classeDoCartao(tom, true), ativa && 'border-primary bg-primary/5 ring-1 ring-primary')}
                >
                  <MioloDoCartao Icone={Icone} tom={tom} valor={contagem[fila.id] ?? 0} rotulo={fila.rotulo} />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                {fila.dica}
                <span className="mt-1 block text-muted-foreground">
                  {ativa ? 'Clique para remover o filtro.' : 'Clique para filtrar o quadro.'}
                </span>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2.5 shadow-sm">
        <div className="relative min-w-[12rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busca}
            onChange={(e) => onBusca(e.target.value)}
            placeholder="Buscar formação, município, código ou formador"
            aria-label="Buscar formações"
            className="h-10 border-transparent bg-background pl-9 pr-9"
          />
          {busca && (
            <button
              type="button"
              onClick={() => onBusca('')}
              aria-label="Limpar busca"
              className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div role="group" aria-label="Filtrar formações" className="flex items-center gap-1 rounded-[10px] bg-muted p-1">
          {ATALHOS.map((a) => (
            <button
              key={a.rotulo}
              type="button"
              aria-pressed={filaAtiva === a.id}
              onClick={() => onFila(a.id)}
              className={cn(
                'h-8 whitespace-nowrap rounded-[7px] px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground',
                filaAtiva === a.id && 'bg-card text-foreground shadow-sm'
              )}
            >
              {a.rotulo}
            </button>
          ))}
        </div>

        {pendencias.length > 0 && (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-[10px] border border-[#f0dfad] bg-[#fffaf0] px-3 text-xs text-[#7a5b16] hover:border-[#e0c673]"
              >
                <CalendarX2 className="h-4 w-4" aria-hidden />
                <span>
                  <strong>{pendencias.length}</strong> {pendencias.length === 1 ? 'etapa sem data' : 'etapas sem data'}
                </span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="max-h-80 w-80 overflow-y-auto">
              <p className="mb-1 text-sm font-medium">Falta agendar</p>
              <p className="mb-2 text-xs text-muted-foreground">Etapa de projeto sem data não vira formação, por isso não aparece no quadro.</p>
              <ul className="space-y-1 text-xs">
                {pendencias.map((pd, i) => (
                  <li key={pd.projetoId + pd.etapa + i} className="flex justify-between gap-2">
                    <span className="text-muted-foreground">{pd.projetoNome}</span>
                    <span>
                      {pd.etapa} <span className="text-muted-foreground">({pd.texto})</span>
                    </span>
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  );
}

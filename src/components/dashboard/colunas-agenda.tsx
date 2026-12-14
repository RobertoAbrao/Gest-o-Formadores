'use client';

import { useState } from 'react';
import type { AgendaAgrupada, ItemAgenda } from '@/lib/dashboard/agenda';
import { cn } from '@/lib/utils';
import { ItemDaAgenda, type AcoesDoItem } from './item-agenda';

type Coluna = 'atrasado' | 'hoje' | 'proximos';

const COLUNAS: { id: Coluna; titulo: string; curto: string; vazio: string; borda: string; texto: string }[] = [
  { id: 'atrasado', titulo: 'Atrasados', curto: 'Atrasado', vazio: 'Tudo em dia: nada atrasado.', borda: 'md:border-t-destructive', texto: 'text-destructive' },
  { id: 'hoje', titulo: 'Hoje', curto: 'Hoje', vazio: 'Nada para hoje.', borda: 'md:border-t-amber-400', texto: 'text-amber-700' },
  { id: 'proximos', titulo: 'Próximos 7 dias', curto: '7 dias', vazio: 'Nada nos próximos 7 dias.', borda: 'md:border-t-[#7890cb]', texto: 'text-[#3559a8]' },
];

/** Até 5 por coluna; o resto atrás de "Ver mais" — sem rolagem dentro da coluna. */
const TETO = 5;

/**
 * Atrasados numa coluna larga; Hoje e Próximos 7 dias empilhados ao lado (no tablet, onde não
 * cabem duas colunas, Hoje e Próximos vêm por cima). O "Hoje" fica sempre no topo, não importa quantos atrasados existam (pedido de 25/11/2026). No celular, uma coluna
 * por vez, escolhida por abas com a contagem à vista, como o /quadro.
 */
export function ColunasAgenda({ grupos, filtrando, acoes }: { grupos: AgendaAgrupada; filtrando: boolean; acoes: AcoesDoItem }) {
  const [mais, setMais] = useState<Partial<Record<Coluna, boolean>>>({});
  const [abaEscolhida, setAbaEscolhida] = useState<Coluna | null>(null);

  // Com uma fila filtrando, "Próximos" mostra também o que vem depois dos 7 dias.
  const adiante = filtrando ? grupos.adiante : [];
  const total = (c: Coluna) => grupos[c].length + (c === 'proximos' ? adiante.length : 0);

  // Celular: abre na coluna que pede ação; com filtro, pula para uma que tenha itens.
  const padrao: Coluna = total('atrasado') > 0 ? 'atrasado' : total('hoje') > 0 ? 'hoje' : 'proximos';
  let aba = abaEscolhida ?? padrao;
  if (filtrando && total(aba) === 0) aba = COLUNAS.find((c) => total(c.id) > 0)?.id ?? aba;

  const lista = (itens: ItemAgenda[]) => (
    <ul>
      {itens.map((i) => (
        <ItemDaAgenda key={i.chave} item={i} acoes={acoes} />
      ))}
    </ul>
  );

  const cartao = (c: (typeof COLUNAS)[number]) => {
    const itens = grupos[c.id];
    const aberta = !!mais[c.id];
    const vazia = itens.length === 0 && (c.id !== 'proximos' || adiante.length === 0);
    const visiveis = aberta ? itens : itens.slice(0, TETO);
    return (
      <section
        aria-label={c.titulo}
        className={cn('min-w-0 md:rounded-xl md:border md:border-t-[3px] md:bg-card md:p-4', c.borda, aba !== c.id && 'hidden md:block')}
      >
        <div className="mb-1 hidden items-center justify-between gap-2 md:flex">
          <h3 className={cn('flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider', c.texto)}>
            {c.titulo}
            <span className="rounded-full bg-muted px-2 py-0.5 tabular-nums tracking-normal text-foreground">{total(c.id)}</span>
          </h3>
          {c.id === 'atrasado' && itens.length > 1 && <span className="text-[11px] text-muted-foreground">Mais antigos primeiro</span>}
        </div>

        {vazia ? <p className="px-0.5 py-4 text-sm text-muted-foreground">{c.vazio}</p> : lista(visiveis)}

        {itens.length > TETO && (
          <div className="mt-1 flex items-center justify-between gap-3 border-t pt-2">
            <button
              type="button"
              aria-expanded={aberta}
              onClick={() => setMais((m) => ({ ...m, [c.id]: !aberta }))}
              className="py-1 text-xs font-bold text-[#3559a8] hover:underline"
            >
              {aberta ? 'Mostrar menos ↑' : `Ver mais (${itens.length - TETO}) →`}
            </button>
            <span className="text-[11px] text-muted-foreground">
              Exibindo {visiveis.length} de {itens.length}
            </span>
          </div>
        )}

        {c.id === 'proximos' && adiante.length > 0 && (
          <>
            <p className="px-0.5 pb-0.5 pt-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Depois de 7 dias</p>
            {lista(adiante)}
          </>
        )}
      </section>
    );
  };

  return (
    <>
      <div role="tablist" aria-label="Colunas" className="mb-1 flex gap-1 rounded-lg bg-muted p-1 md:hidden">
        {COLUNAS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={aba === c.id}
            onClick={() => setAbaEscolhida(c.id)}
            className={cn(
              'flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md text-sm font-semibold text-muted-foreground transition-colors',
              aba === c.id && 'bg-background text-foreground shadow-sm'
            )}
          >
            {c.curto}
            <span className={cn('tabular-nums', c.id === 'atrasado' && total(c.id) > 0 && 'text-destructive')}>{total(c.id)}</span>
          </button>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        {cartao(COLUNAS[0])}
        {/* `contents` no celular: a escondida não deixa espaço vazio. */}
        <div className="contents md:order-first md:grid md:grid-cols-2 md:items-start md:gap-4 lg:order-none lg:grid-cols-1">
          {cartao(COLUNAS[1])}
          {cartao(COLUNAS[2])}
        </div>
      </div>
    </>
  );
}

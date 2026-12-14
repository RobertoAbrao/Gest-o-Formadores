'use client';

import Link from 'next/link';
import {
  Archive,
  CheckCircle,
  Copy,
  Loader2,
  Megaphone,
  MoreHorizontal,
  Pencil,
  QrCode,
  Share,
  Trash2,
} from 'lucide-react';
import { differenceInCalendarDays, startOfToday } from 'date-fns';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { bloqueioDaMudanca, progressoChecklist } from '@/lib/checklist-formacao';
import { cn } from '@/lib/utils';
import { formadoresCurto, periodoCurto, tituloDaFormacao, type ContextoCard } from './quadro-modelo';

const BORDA_POR_GRAVIDADE = {
  atrasado: 'border-t-[#df6a6d]',
  atencao: 'border-t-[#e1b44d]',
  incompleto: 'border-t-border',
} as const;

const SELO = {
  atrasado: 'border-[#f0c6c7] bg-[#fff4f3] text-[#b84c51]',
  atencao: 'border-[#f0e0b7] bg-[#fffaf0] text-[#8c6418]',
  neutro: 'border-[#e0e6f1] bg-[#f5f7fb] text-[#657695]',
} as const;

const CORES_DO_AVATAR = ['bg-[#dbe5fa] text-[#435884]', 'bg-[#f7e6d9] text-[#875b3d]', 'bg-[#dff0e8] text-[#397057]'];

const iniciais = (nome: string) => {
  const partes = nome.trim().split(/\s+/);
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
};

/** O que o selo diz quando nenhum alerta tem o que dizer. */
function situacao({ formacao: f, fase }: ContextoCard): string {
  if (fase === 'concluida') return 'Concluída';
  if (fase === 'acontecendo') return 'Acontecendo';
  const inicio = (f.dataInicio ?? f.dataFim)?.toDate();
  if (!inicio) return 'Sem data';
  const faltam = differenceInCalendarDays(inicio, startOfToday());
  return faltam === 1 ? 'Começa em 1 dia' : `Começa em ${faltam} dias`;
}

/**
 * Card de uma formação no quadro.
 *
 * Linha 1: o selo (o que exige atenção, em texto e não só cor) e o menu ⋯.
 * Linha 2: título — é um <button>, e é ele que abre pelo teclado.
 * Linha 3: código · município · período.
 * Linha 4: formadores, ou o aviso de que não há nenhum.
 * Linha 5: progresso do checklist.
 * Rodapé: a única ação que a coluna pede (Abrir, Concluir ou Arquivar).
 *
 * O card inteiro abre o detalhe no clique do mouse, mas NÃO escuta teclado: um
 * onKeyDown aqui receberia o Enter dado dentro do menu ⋯ (eventos React sobem pelo
 * portal do Radix) e abriria o detalhe junto com a ação. Por isso o teclado entra
 * pelo título, e cada botão interno para a propagação do clique.
 */
export function CardFormacao({
  contexto,
  ocupado,
  onAbrir,
  onEditar,
  onConcluir,
  onArquivar,
  onExcluir,
  onCopiarLink,
  onQRCode,
}: {
  contexto: ContextoCard;
  ocupado: boolean;
  onAbrir: () => void;
  onEditar: () => void;
  onConcluir: () => void;
  onArquivar: () => void;
  onExcluir: () => void;
  onCopiarLink: () => void;
  onQRCode: () => void;
}) {
  const { formacao: f, fase, alertas } = contexto;
  const titulo = tituloDaFormacao(f);
  const periodo = periodoCurto(f);
  const formadores = formadoresCurto(f);
  const checklist = progressoChecklist(f);
  const pct = checklist.total ? Math.round((checklist.feitos / checklist.total) * 100) : 0;
  const nomes = (f.formadoresNomes || []).filter(Boolean);
  const semFormador = alertas.some((a) => a.motivo === 'sem-formadores');
  const selos = alertas.filter((a) => a.motivo !== 'sem-formadores');

  // O topo do card acompanha o alerta mais grave.
  const pior = alertas.find((a) => a.gravidade === 'atrasado') ?? alertas.find((a) => a.gravidade === 'atencao');
  const parar = (e: React.SyntheticEvent) => e.stopPropagation();
  const acionar = (acao: () => void) => (e: React.SyntheticEvent) => {
    e.stopPropagation();
    acao();
  };

  return (
    <div
      onClick={onAbrir}
      className={cn(
        'group cursor-pointer rounded-[11px] border border-t-2 bg-card p-3 shadow-sm transition-all hover:-translate-y-px hover:shadow-md',
        pior ? BORDA_POR_GRAVIDADE[pior.gravidade] : fase === 'concluida' ? 'border-t-[#8a9dc7]' : ''
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="flex min-w-0 flex-wrap gap-1">
          {(selos.length ? selos : [{ motivo: 'situacao', gravidade: 'neutro' as const, texto: situacao(contexto) }]).map((a) => (
            <span
              key={a.motivo}
              className={cn(
                'inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold leading-tight',
                SELO[a.gravidade as keyof typeof SELO] ?? SELO.neutro
              )}
            >
              {a.texto}
            </span>
          ))}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={parar}>
            <Button variant="ghost" size="icon" className="-mr-1.5 -mt-1.5 h-10 w-10 shrink-0 text-muted-foreground lg:h-8 lg:w-8" aria-label={`Mais ações: ${titulo}`}>
              {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
            </Button>
          </DropdownMenuTrigger>
          {/* O conteúdo vai para um portal, mas o clique ainda sobe pela árvore React até o card. */}
          <DropdownMenuContent align="end" onClick={parar} className="w-60">
            <DropdownMenuItem onClick={onEditar}>
              <Pencil className="mr-2 h-4 w-4" />
              Editar
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/ficha/${f.id}`} target="_blank" rel="noopener">
                <Megaphone className="mr-2 h-4 w-4" />
                Gerar ficha de divulgação
              </Link>
            </DropdownMenuItem>
            {f.avaliacoesAbertas ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Share className="mr-2 h-4 w-4" />
                  Compartilhar avaliação
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent onClick={parar}>
                    <DropdownMenuItem onClick={onCopiarLink}>
                      <Copy className="mr-2 h-4 w-4" />
                      Copiar link do formulário
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onQRCode}>
                      <QrCode className="mr-2 h-4 w-4" />
                      Gerar QR Code
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
            ) : (
              // Fechada, o formulário recusa quem chega pelo link — não adianta entregá-lo.
              <DropdownMenuItem disabled className="flex-col items-start gap-0">
                <span className="flex items-center">
                  <Share className="mr-2 h-4 w-4" />
                  Compartilhar avaliação
                </span>
                <span className="pl-6 text-[11px]">Avaliação fechada: abra no detalhe, aba Avaliações</span>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={onExcluir}>
              <Trash2 className="mr-2 h-4 w-4" />
              Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <button
        type="button"
        onClick={acionar(onAbrir)}
        className="mt-1.5 line-clamp-2 rounded-sm text-left text-[13px] font-bold leading-snug hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {titulo}
      </button>

      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted-foreground">
        <span className="font-bold text-[#586d97]">{f.codigo}</span>
        {f.municipio && (
          <>
            <span aria-hidden>·</span>
            <span>
              {f.municipio}/{f.uf}
            </span>
          </>
        )}
        {periodo && (
          <>
            <span aria-hidden>·</span>
            <span>{periodo}</span>
          </>
        )}
      </p>

      {semFormador ? (
        <p className="mt-2 text-[11px] font-bold text-destructive">Ainda sem formador atribuído</p>
      ) : (
        formadores && (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            {nomes.length > 0 && (
              <span aria-hidden className="flex pl-1">
                {nomes.slice(0, 2).map((n, i) => (
                  <span key={i} className={cn('-ml-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-card text-[8px] font-extrabold', CORES_DO_AVATAR[i])}>
                    {iniciais(n)}
                  </span>
                ))}
              </span>
            )}
            <span className="truncate">{formadores}</span>
          </p>
        )
      )}

      <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground" title="Itens do checklist marcados">
        <span>Checklist</span>
        <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-[#e7ecf7]">
          <div className="h-full rounded-full bg-[#819be1]" style={{ width: `${pct}%` }} />
        </div>
        <span className="tabular-nums">
          {checklist.feitos}/{checklist.total}
        </span>
      </div>

      {fase === 'encerrada' && bloqueioDaMudanca(f, 'concluido') ? (
        <Button size="sm" variant="outline" className="mt-2.5 h-10 w-full text-xs font-bold lg:h-8" onClick={acionar(onAbrir)}>
          Completar o checklist para concluir
        </Button>
      ) : fase === 'encerrada' ? (
        <Button size="sm" className="mt-2.5 h-10 w-full border border-[#ebc957] text-xs font-bold lg:h-8" disabled={ocupado} onClick={acionar(onConcluir)}>
          {ocupado ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5" />}
          Concluir
        </Button>
      ) : fase === 'concluida' ? (
        <Button size="sm" variant="secondary" className="mt-2.5 h-10 w-full text-xs font-bold lg:h-8" disabled={ocupado} onClick={acionar(onArquivar)}>
          {ocupado ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Archive className="h-3.5 w-3.5" />}
          Arquivar
        </Button>
      ) : fase === 'acontecendo' ? (
        <Button size="sm" className="mt-2.5 h-10 w-full border border-[#ebc957] text-xs font-bold lg:h-8" onClick={acionar(onAbrir)}>
          Abrir acompanhamento
        </Button>
      ) : null}
    </div>
  );
}

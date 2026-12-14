'use client';

import { MessageSquare, MessageSquareText } from 'lucide-react';
import { AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { CHECKLIST_ITENS, itemMarcado, itemNaoSeAplica, progressoChecklist, type FaseChecklist } from '@/lib/checklist-formacao';
import { cn } from '@/lib/utils';
import type { Formacao } from '@/lib/types';

/**
 * Uma fase do checklist (antes / no dia / após).
 *
 * Fica fora do DetalhesFormacao de propósito: declarado dentro do render, virava um
 * componente novo a cada render, o React o desmontava e remontava a cada clique, e
 * o checkbox perdia o foco.
 */
export function FaseDoChecklist({
    titulo,
    fase,
    formacao,
    desabilitado,
    onMarcar,
    onNaoSeAplica,
    onObservacao,
}: {
    titulo: string;
    fase: FaseChecklist;
    formacao: Pick<Formacao, 'checklist'>;
    desabilitado: boolean;
    onMarcar: (itemId: string, checked: boolean) => void;
    onNaoSeAplica: (itemId: string, naoSeAplica: boolean) => void;
    onObservacao: (itemId: string) => void;
}) {
    const items = CHECKLIST_ITENS.filter(item => item.phase === fase);
    const { feitos, total } = progressoChecklist(formacao, fase);
    const progress = total > 0 ? (feitos / total) * 100 : 0;

    return (
        <AccordionItem value={fase}>
            <AccordionTrigger>
                <div className='flex flex-col items-start gap-2'>
                    <span className='font-semibold text-base'>{titulo}</span>
                    <div className='flex items-center gap-2'>
                        <Progress value={progress} className="w-32 h-2" />
                        <span className='text-xs text-muted-foreground'>{feitos} de {total}</span>
                    </div>
                </div>
            </AccordionTrigger>
            <AccordionContent>
                <div className="space-y-1 pl-1">
                    {items.map(item => {
                        const valor = formacao.checklist?.[item.id];
                        const dispensado = itemNaoSeAplica(valor);
                        const observacao = typeof valor === 'object' && valor !== null ? valor.observation : '';

                        return (
                            <div key={item.id} className="flex min-h-10 items-center gap-3">
                                <Checkbox
                                    id={item.id}
                                    checked={!dispensado && itemMarcado(valor)}
                                    onCheckedChange={(checked) => onMarcar(item.id, !!checked)}
                                    disabled={desabilitado || dispensado}
                                />
                                <label
                                    htmlFor={item.id}
                                    className={cn(
                                        'flex-grow text-sm font-normal leading-snug peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
                                        dispensado && 'text-muted-foreground line-through'
                                    )}
                                >
                                    {item.label}
                                </label>
                                <Button
                                    size="sm"
                                    variant={dispensado ? 'secondary' : 'ghost'}
                                    className="h-9 shrink-0 px-2 text-xs text-muted-foreground"
                                    onClick={() => onNaoSeAplica(item.id, !dispensado)}
                                    disabled={desabilitado}
                                    aria-pressed={dispensado}
                                    aria-label={`Não se aplica: ${item.label}`}
                                >
                                    Não se aplica
                                </Button>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-9 w-9 shrink-0 text-muted-foreground"
                                    onClick={() => onObservacao(item.id)}
                                    disabled={desabilitado}
                                    aria-label={observacao ? 'Ver observação' : 'Adicionar observação'}
                                >
                                    {observacao ? <MessageSquareText className="h-4 w-4 text-primary" /> : <MessageSquare className="h-4 w-4" />}
                                </Button>
                            </div>
                        );
                    })}
                </div>
            </AccordionContent>
        </AccordionItem>
    );
}

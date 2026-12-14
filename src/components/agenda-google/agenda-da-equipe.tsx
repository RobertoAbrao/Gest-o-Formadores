'use client';

import { useEffect, useState } from 'react';
import { addMonths, endOfMonth, format, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Eye, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { chamarAgenda } from '@/lib/agenda-google/cliente';
import { meioDia } from '@/lib/agenda-google/dia';
import type { Relatorio } from '@/lib/agenda-google/sincronizar';

interface EventoDaEquipe {
  id: string;
  titulo: string;
  inicio: string;
  fim: string;
}

const dia = (d: string) => format(meioDia(d), 'dd/MM');

/** Os eventos digitados pela equipe no Google (só leitura) e o envio manual do sistema. */
export function AgendaDaEquipe() {
  const [mes, setMes] = useState(() => startOfMonth(new Date()));
  const [eventos, setEventos] = useState<EventoDaEquipe[] | null>(null);
  const [configurada, setConfigurada] = useState(true);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState<'simular' | 'enviar' | null>(null);
  const [relatorio, setRelatorio] = useState<Relatorio | null>(null);

  useEffect(() => {
    let atual = true;
    setEventos(null);
    setErro('');
    const de = format(mes, 'yyyy-MM-dd');
    const ate = format(endOfMonth(mes), 'yyyy-MM-dd');
    chamarAgenda<{ configurada: boolean; eventos: EventoDaEquipe[] }>(`?de=${de}&ate=${ate}`)
      .then((r) => {
        if (!atual) return;
        setConfigurada(r.configurada);
        setEventos(r.eventos);
      })
      .catch((e: Error) => atual && setErro(e.message));
    return () => {
      atual = false;
    };
  }, [mes]);

  const enviar = async (simular: boolean) => {
    setEnviando(simular ? 'simular' : 'enviar');
    setErro('');
    setRelatorio(null);
    try {
      const r = await chamarAgenda<{ relatorio?: Relatorio }>('', {
        method: 'POST',
        body: JSON.stringify({ simular }),
      });
      setRelatorio(r.relatorio ?? null);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setEnviando(null);
    }
  };

  if (!configurada) {
    return (
      <Card className="mt-4">
        <CardContent className="p-4 text-sm text-muted-foreground">
          A agenda do Google não está configurada neste ambiente.
        </CardContent>
      </Card>
    );
  }

  const grupos = relatorio
    ? [
        { titulo: relatorio.simulado ? 'Seriam criados' : 'Criados', itens: relatorio.criados },
        { titulo: relatorio.simulado ? 'Seriam alterados' : 'Alterados', itens: relatorio.atualizados },
        { titulo: relatorio.simulado ? 'Seriam apagados' : 'Apagados', itens: relatorio.apagados },
      ]
    : [];

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-lg">Agenda da equipe no Google</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Mês anterior" onClick={() => setMes((m) => addMonths(m, -1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-36 text-center text-sm font-medium capitalize">
            {format(mes, 'MMMM yyyy', { locale: ptBR })}
          </span>
          <Button variant="outline" size="icon" aria-label="Próximo mês" onClick={() => setMes((m) => addMonths(m, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={() => enviar(true)} disabled={!!enviando}>
            {enviando === 'simular' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Eye className="mr-2 h-4 w-4" />}
            Ver o que mudaria
          </Button>
          <Button onClick={() => enviar(false)} disabled={!!enviando}>
            {enviando === 'enviar' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Atualizar agora
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {erro && <p className="text-sm text-destructive">{erro}</p>}

        {relatorio && (
          <div className="space-y-3 rounded-md border p-3 text-sm">
            <p className="font-medium">
              {relatorio.simulado ? 'Simulação: nada foi gravado.' : 'Agenda atualizada.'}
            </p>
            {grupos.map((g) => (
              <details key={g.titulo}>
                <summary className="cursor-pointer">
                  {g.titulo}: {g.itens.length}
                </summary>
                <ul className="mt-1 max-h-48 overflow-y-auto pl-4 text-muted-foreground">
                  {g.itens.map((i, n) => (
                    <li key={n}>
                      {dia(i.inicio)} · {i.titulo}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
            <details>
              <summary className="cursor-pointer">
                Ficaram de fora (a equipe já tem evento no dia): {relatorio.deFora.length}
              </summary>
              <ul className="mt-1 max-h-48 overflow-y-auto pl-4 text-muted-foreground">
                {relatorio.deFora.map((i, n) => (
                  <li key={n}>
                    {dia(i.inicio)} · {i.titulo} (já há &quot;{i.porCausaDe}&quot;)
                  </li>
                ))}
              </ul>
            </details>
            {relatorio.falhas.length > 0 && (
              <p className="text-destructive">Falharam: {relatorio.falhas.join('; ')}</p>
            )}
          </div>
        )}

        {!eventos && !erro && <Loader2 className="mx-auto h-5 w-5 animate-spin" />}
        {eventos?.length === 0 && <p className="text-sm text-muted-foreground">Nenhum evento da equipe neste mês.</p>}
        {!!eventos?.length && (
          <ul className="max-h-64 space-y-1 overflow-y-auto text-sm">
            {eventos.map((e) => (
              <li key={e.id} className="flex gap-3">
                <span className="w-24 shrink-0 font-medium tabular-nums">
                  {dia(e.inicio)}
                  {e.fim !== e.inicio && `–${dia(e.fim)}`}
                </span>
                <span>{e.titulo}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

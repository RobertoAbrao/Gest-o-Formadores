import { useMemo, type CSSProperties } from 'react';
import AppLogo from '@/components/AppLogo';
import { montarVisaoGeral, NOME_DO_TIPO, type EventoDoCalendario } from '@/lib/calendario/visao-geral';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MESES_LONGOS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

/**
 * Tela e papel são o mesmo desenho: o quadro na primeira folha, a lista nas seguintes.
 * `printable-area` é a regra global de impressão (só este bloco sai no papel).
 */
export function VisaoGeralDoAno({
  eventos,
  ano,
  cores,
}: {
  eventos: EventoDoCalendario[];
  ano: number;
  cores: Record<string, CSSProperties>;
}) {
  const visao = useMemo(() => montarVisaoGeral(eventos, ano), [eventos, ano]);
  const cor = (tipo: string): CSSProperties => cores[tipo] ?? { backgroundColor: '#e5e7eb' };

  if (visao.linhas.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum evento em {ano}.</p>;
  }

  const cabecalho = (
    <header className="mb-3 hidden items-center justify-between border-b-2 pb-2 print:flex">
      <AppLogo />
      <p className="text-base font-bold">Calendário {ano} · Todos os Projetos</p>
    </header>
  );

  const legenda = (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs print:text-[9px]">
      {visao.tipos.map((tipo) => (
        <li key={tipo} className="flex items-center gap-1">
          <span className="rounded px-1 font-semibold" style={cor(tipo)}>
            {NOME_DO_TIPO[tipo].sigla}
          </span>
          {NOME_DO_TIPO[tipo].nome}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="printable-area visao-geral space-y-6 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
      {/* Só existe enquanto esta visão está na tela: não muda o papel das outras. */}
      <style>{'@media print { @page { size: A4 landscape; margin: 8mm; } .visao-geral { padding: 0 !important; } }'}</style>

      <section className="space-y-3 rounded-lg border bg-card p-4 print:border-0 print:p-0">
        {cabecalho}
        <h2 className="text-lg font-semibold print:hidden">O ano por município</h2>
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[960px] table-fixed border-collapse text-xs print:min-w-0 print:text-[8px]">
            <thead className="print:table-header-group">
              <tr>
                <th className="w-[13%] border bg-muted p-1 text-left">Município</th>
                {MESES.map((m) => (
                  <th key={m} className="border bg-muted p-1">
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visao.linhas.map((linha) => (
                <tr key={linha.municipio} className="break-inside-avoid">
                  <th className="border p-1 text-left align-top font-semibold">{linha.municipio}</th>
                  {linha.meses.map((marcas, mes) => (
                    <td key={mes} className="border p-0.5 align-top">
                      {marcas.map((m, i) => (
                        <div key={i} title={m.titulo} className="mb-0.5 rounded px-1 leading-tight" style={cor(m.tipo)}>
                          <span className="block whitespace-nowrap font-bold tabular-nums">{m.dias}</span>
                          <span className="block whitespace-nowrap">{m.sigla}</span>
                        </div>
                      ))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {legenda}
      </section>

      <section className="space-y-3 rounded-lg border bg-card p-4 print:break-before-page print:border-0 print:p-0">
        {cabecalho}
        <h2 className="text-lg font-semibold print:text-sm">Datas por mês</h2>
        <div className="gap-6 md:columns-2 print:columns-3">
          {visao.meses.map(({ mes, itens }) => (
            <div key={mes} className="mb-4 break-inside-avoid print:mb-2">
              <h3 className="border-b-2 pb-1 text-sm font-bold uppercase print:text-[11px]">{MESES_LONGOS[mes]}</h3>
              <table className="w-full text-sm print:text-[10px]">
                <tbody>
                  {itens.map((item, i) => (
                    <tr key={i} className="border-b align-top">
                      <td className="w-[7.5rem] whitespace-nowrap print:w-[5.5rem] py-1 pr-2 print:py-0.5 tabular-nums">{item.periodo}</td>
                      <td className="w-[32%] py-1 pr-2 print:py-0.5 font-semibold">{item.municipio}</td>
                      <td className="py-1 print:py-0.5">
                        <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle" style={cor(item.tipo)} />
                        {item.titulo}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

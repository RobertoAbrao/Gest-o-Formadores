/**
 * Dias de calendário no fuso de Brasília. O servidor da Vercel roda em UTC: sem isto, uma
 * data gravada às 23h de um dia viraria o dia seguinte na agenda.
 */
const FORMATO = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** O dia (`yyyy-MM-dd`) que esse instante é em Brasília. */
export const diaEmBrasilia = (instante: Date): string => FORMATO.format(instante);

/**
 * Meio-dia, no fuso da máquina, do dia `yyyy-MM-dd`. Meio-dia porque assim as contas com
 * datas (`getDate`, `format`) devolvem o mesmo dia em qualquer fuso.
 */
export function meioDia(dia: string): Date {
  const [ano, mes, d] = dia.split('-').map(Number);
  return new Date(ano, mes - 1, d, 12);
}

/** `dia` + n dias, sempre em `yyyy-MM-dd`. */
export function somarDias(dia: string, n: number): string {
  const [ano, mes, d] = dia.split('-').map(Number);
  return new Date(Date.UTC(ano, mes - 1, d + n)).toISOString().slice(0, 10);
}

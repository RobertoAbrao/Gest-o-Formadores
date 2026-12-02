/**
 * Datas da revista, sempre pelo DIA CIVIL de Brasília.
 *
 * Por que não `toLocaleDateString()` puro: ele usa o fuso da máquina. O navegador da
 * equipe está em Brasília, mas o CI e a Vercel rodam em UTC — e uma etapa gravada às
 * 22h de 10/03 em Brasília já é 11/03 em UTC. Fixando o fuso aqui, "o Simulado 4 já
 * terminou?" tem a mesma resposta em qualquer máquina.
 */

const FUSO = 'America/Sao_Paulo';

/** 'en-CA' formata como AAAA-MM-DD, que também ordena certo como texto. */
const FORMATO_DIA = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** O dia em Brasília, como 'AAAA-MM-DD'. */
export function diaCivil(data: Date): string {
  return FORMATO_DIA.format(data);
}

function partes(data: Date) {
  const [ano, mes, dia] = diaCivil(data).split('-').map(Number);
  return { ano, mes, dia };
}

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** A data caiu num dia ANTERIOR a hoje (o próprio dia de hoje ainda não conta como passado). */
export function antesDeHoje(data: Date, hoje: Date): boolean {
  return diaCivil(data) < diaCivil(hoje);
}

export function anoCivil(data: Date): number {
  return partes(data).ano;
}

/** '03/09/2026'. */
export function dataCurta(data: Date): string {
  const p = partes(data);
  return `${doisDigitos(p.dia)}/${doisDigitos(p.mes)}/${p.ano}`;
}

/**
 * Período no estilo da revista: '03 set', '07–10 mar', '14 set–16 out',
 * e com o ano só quando atravessa o ano: '15 dez 2026–20 jan 2027'.
 */
export function periodoCurto(inicio: Date, fim?: Date | null): string {
  const i = partes(inicio);
  const diaMes = (p: { dia: number; mes: number }) => `${doisDigitos(p.dia)} ${MESES[p.mes - 1]}`;
  if (!fim || diaCivil(fim) <= diaCivil(inicio)) return diaMes(i);
  const f = partes(fim);
  if (i.ano !== f.ano) return `${diaMes(i)} ${i.ano}–${diaMes(f)} ${f.ano}`;
  if (i.mes === f.mes) return `${doisDigitos(i.dia)}–${diaMes(f)}`;
  return `${diaMes(i)}–${diaMes(f)}`;
}

/** Meses de calendário entre duas datas, no mínimo 1 (mar→nov = 8). */
export function mesesEntre(inicio: Date, fim: Date): number {
  const i = partes(inicio);
  const f = partes(fim);
  return Math.max(1, (f.ano - i.ano) * 12 + (f.mes - i.mes));
}

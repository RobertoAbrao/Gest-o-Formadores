/**
 * O que o sistema publica na agenda da equipe: as formações e os marcos de projeto
 * (migração, implantação, simulados, devolutivas). Demandas, lembretes e avisos de
 * logística ficam de fora (decisão de 14/12/2026).
 *
 * Funções puras: o navegador usa para saber se algo mudou, o servidor para gravar.
 */
import { format } from 'date-fns';
import { montarAgenda } from '@/lib/dashboard/agenda';
import { tituloDaFormacao } from '@/components/quadro/quadro-modelo';
import type { Formacao, ProjetoImplatancao } from '@/lib/types';
import { diaEmBrasilia, somarDias } from './dia';
import type { EventoDoSistema } from './tipos';

/** Teto de duração: um ano digitado errado não pode pintar a agenda inteira. */
const MAXIMO_DE_DIAS = 62;

const AVISO = 'Criado pelo Gestão Formadores. Para mudar a data, altere no sistema.';

const paraDia = (t: unknown): string | null => {
  const toDate = (t as { toDate?: () => Date } | null | undefined)?.toDate;
  return typeof toDate === 'function' ? format((t as { toDate: () => Date }).toDate(), 'yyyy-MM-dd') : null;
};

const localDe = (o: { municipio?: string; uf?: string }) =>
  o.municipio ? (o.uf ? `${o.municipio}/${o.uf}` : o.municipio) : '';

function eventoDaFormacao(f: Formacao, hoje: string): EventoDoSistema | null {
  const inicio = paraDia(f.dataInicio) ?? paraDia(f.dataFim);
  if (!inicio) return null;
  // Arquivada antes de acontecer = cancelada. As demais arquivadas continuam: senão o evento
  // de hoje sumiria da agenda só porque alguém arquivou a formação no fim do dia.
  if (f.status === 'arquivado' && inicio > hoje) return null;
  let fim = paraDia(f.dataFim) ?? inicio;
  if (fim < inicio) fim = inicio;
  const teto = somarDias(inicio, MAXIMO_DE_DIAS);
  if (fim > teto) fim = teto;

  const titulo = tituloDaFormacao(f);
  const temMunicipio = !!f.municipio && titulo.toLowerCase().includes(f.municipio.toLowerCase());
  return {
    chave: `formacao:${f.id}`,
    titulo: temMunicipio || !f.municipio ? titulo : `${titulo} — ${localDe(f)}`,
    municipio: f.municipio || '',
    inicio,
    fim,
    descricao: AVISO,
  };
}

export function eventosDoSistema(
  entrada: { formacoes: Formacao[]; projetos: ProjetoImplatancao[] },
  hoje: string = diaEmBrasilia(new Date())
): EventoDoSistema[] {
  const eventos = entrada.formacoes
    .map((f) => eventoDaFormacao(f, hoje))
    .filter((e): e is EventoDoSistema => e !== null);

  // Os marcos vêm da mesma regra do Dashboard, que já não repete o marco que virou formação.
  // A data de referência não muda quais marcos existem, só os textos da tela.
  const marcos = montarAgenda({ ...entrada, demandas: [], lembretes: [] }, new Date())
    .filter((i) => i.tipo === 'projeto' && i.data)
    .sort((a, b) => a.chave.localeCompare(b.chave) || a.data!.getTime() - b.data!.getTime());

  const projetos = new Map(entrada.projetos.map((p) => [p.id, p]));
  const vezes = new Map<string, number>();
  for (const m of marcos) {
    // Duas implantações sem título têm o mesmo rótulo: a segunda ganha "#2".
    const n = (vezes.get(m.chave) ?? 0) + 1;
    vezes.set(m.chave, n);
    const dia = format(m.data!, 'yyyy-MM-dd');
    eventos.push({
      chave: n === 1 ? m.chave : `${m.chave}#${n}`,
      titulo: m.titulo,
      municipio: projetos.get(m.projetoId!)?.municipio || '',
      inicio: dia,
      fim: dia,
      descricao: AVISO,
    });
  }
  return eventos;
}

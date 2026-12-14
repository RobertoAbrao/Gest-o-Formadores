/**
 * Agenda da equipe no Google (14/12/2026).
 *  GET  ?de=yyyy-MM-dd&ate=yyyy-MM-dd  → eventos digitados pela equipe, para o /calendario.
 *  POST { simular?: boolean }          → leva formações e marcos de projeto para a agenda.
 */
import { NextRequest, NextResponse } from 'next/server';
import { diaEmBrasilia, somarDias } from '@/lib/agenda-google/dia';
import { eventosDoSistema } from '@/lib/agenda-google/eventos';
import { ErroDeAcesso, exigirAdministrador, lerColecao } from '@/lib/agenda-google/firestore-servidor';
import { agendaDoGoogle } from '@/lib/agenda-google/google';
import { sincronizar } from '@/lib/agenda-google/sincronizar';
import type { Formacao, ProjetoImplatancao } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const CAMPOS_FORMACAO = ['titulo', 'municipio', 'uf', 'status', 'dataInicio', 'dataFim', 'projetoId', 'etapaCalendario'];
const CAMPOS_PROJETO = [
  'municipio',
  'uf',
  'versao',
  'dataMigracao',
  'implantacoes',
  'dataInicioImplantacao',
  'dataFimImplantacao',
  'dataImplantacao',
  'implantacaoDetalhes',
  'implantacaoFormacaoId',
  'simulados',
  'devolutivas',
];

const DIA = /^\d{4}-\d{2}-\d{2}$/;

function responderErro(erro: unknown) {
  if (erro instanceof ErroDeAcesso) return NextResponse.json({ erro: erro.message }, { status: erro.status });
  console.error('Agenda do Google:', erro instanceof Error ? erro.message : erro);
  return NextResponse.json({ erro: 'Não foi possível falar com o Google Agenda.' }, { status: 502 });
}

export async function GET(req: NextRequest) {
  try {
    await exigirAdministrador(req.headers.get('authorization'));
    const de = req.nextUrl.searchParams.get('de') ?? '';
    const ate = req.nextUrl.searchParams.get('ate') ?? '';
    if (!DIA.test(de) || !DIA.test(ate) || ate < de) {
      return NextResponse.json({ erro: 'Período inválido.' }, { status: 400 });
    }
    const agenda = agendaDoGoogle();
    if (!agenda) return NextResponse.json({ configurada: false, eventos: [] });

    const eventos = (await agenda.listar(de, ate))
      .filter((e) => e.chave === null)
      .map(({ id, titulo, inicio, fim }) => ({ id, titulo, inicio, fim }));
    return NextResponse.json({ configurada: true, eventos });
  } catch (erro) {
    return responderErro(erro);
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = await exigirAdministrador(req.headers.get('authorization'));
    const agenda = agendaDoGoogle();
    if (!agenda) return NextResponse.json({ configurada: false });

    const corpo = await req.json().catch(() => ({}));
    // Na máquina de quem desenvolve, nada é gravado na agenda de verdade.
    const simular = corpo?.simular === true || process.env.GOOGLE_AGENDA_SOMENTE_SIMULAR === '1';

    const [formacoes, projetos] = await Promise.all([
      lerColecao<Formacao>('formacoes', CAMPOS_FORMACAO, token),
      lerColecao<ProjetoImplatancao>('projetos', CAMPOS_PROJETO, token),
    ]);
    const hoje = diaEmBrasilia(new Date());
    const relatorio = await sincronizar(
      agenda,
      eventosDoSistema({ formacoes, projetos }, hoje),
      { hoje, de: somarDias(hoje, -400), ate: somarDias(hoje, 730) },
      { simular }
    );
    return NextResponse.json({ configurada: true, relatorio });
  } catch (erro) {
    return responderErro(erro);
  }
}

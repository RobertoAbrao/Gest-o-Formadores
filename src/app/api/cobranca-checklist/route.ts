/**
 * Cobrança diária do checklist (14/12/2026). Chamada pela tarefa agendada da Vercel
 * (vercel.json, 11:00 UTC = 08:00 em Brasília), que manda `Authorization: Bearer $CRON_SECRET`.
 *
 * Ninguém está logado nessa hora, então o banco é lido com a conta de serviço
 * (`FIREBASE_SERVICE_ACCOUNT`), que ignora as regras do Firestore. Aqui só se lê.
 */
import { google } from 'googleapis';
import { NextRequest, NextResponse } from 'next/server';
import { diaEmBrasilia } from '@/lib/agenda-google/dia';
import { lerColecao } from '@/lib/agenda-google/firestore-servidor';
import { lerChaveDeServico } from '@/lib/cobranca/chave';
import { enviadorDoGmail } from '@/lib/cobranca/gmail';
import { planejarCobrancas, type Dados } from '@/lib/cobranca/planejar';
import type { Formacao } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const CAMPOS_FORMACAO = [
  'titulo',
  'codigo',
  'municipio',
  'uf',
  'status',
  'dataInicio',
  'dataFim',
  'projetoId',
  'checklist',
];

async function lerDados(chave: string): Promise<Dados> {
  const auth = new google.auth.GoogleAuth({
    credentials: lerChaveDeServico(chave),
    scopes: ['https://www.googleapis.com/auth/datastore'],
  });
  const token = await auth.getAccessToken();
  if (!token) throw new Error('A conta de serviço não devolveu token.');
  const [formacoes, projetos, usuarios] = await Promise.all([
    lerColecao<Formacao>('formacoes', CAMPOS_FORMACAO, token),
    lerColecao<Dados['projetos'][number]>('projetos', ['responsavelId', 'responsavelNome'], token),
    lerColecao<Dados['usuarios'][number]>('usuarios', ['nome', 'email'], token),
  ]);
  return { formacoes, projetos, usuarios };
}

export async function GET(req: NextRequest) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || req.headers.get('authorization') !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: 'Não autorizado.' }, { status: 401 });
  }
  const chave = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!chave) {
    console.error('cobranca-checklist: falta FIREBASE_SERVICE_ACCOUNT');
    return NextResponse.json({ erro: 'Falta FIREBASE_SERVICE_ACCOUNT.' }, { status: 503 });
  }

  try {
    const dados = await lerDados(chave);
    const emails = planejarCobrancas(dados, diaEmBrasilia(new Date()));
    const enviar = enviadorDoGmail();
    const resumo = { formacoes: dados.formacoes.length, planejados: emails.length, enviados: 0, falhas: 0 };

    if (enviar) {
      for (const email of emails) {
        try {
          await enviar(email);
          resumo.enviados++;
        } catch (erro) {
          resumo.falhas++;
          console.error('cobranca-checklist: envio falhou:', erro instanceof Error ? erro.message : erro);
        }
      }
    }

    console.log('cobranca-checklist:', JSON.stringify({ ...resumo, envioConfigurado: !!enviar }));
    return NextResponse.json(resumo, { status: !enviar ? 503 : resumo.falhas ? 502 : 200 });
  } catch (erro) {
    console.error('cobranca-checklist:', erro instanceof Error ? erro.message : erro);
    return NextResponse.json({ erro: 'Não foi possível preparar a cobrança.' }, { status: 502 });
  }
}

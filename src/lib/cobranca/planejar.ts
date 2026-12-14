/**
 * Cobrança do checklist por email (14/12/2026): quem recebe o quê em um dia.
 *
 * Funções puras, sem banco nem Google: a rota lê os dados, chama isto e envia o resultado.
 * Cada aviso sai num dia exato, então não é preciso guardar o que já foi enviado. Em troca,
 * um dia sem a tarefa agendada é um aviso perdido.
 */
import { somarDias } from '@/lib/agenda-google/dia';
import {
  CHECKLIST_ITENS,
  INICIO_DA_TRAVA,
  diasDaFormacao,
  itensPendentes,
  type FaseChecklist,
} from '@/lib/checklist-formacao';
import type { Formacao, ProjetoImplatancao } from '@/lib/types';
import { tituloDaFormacao } from '@/components/quadro/quadro-modelo';

/** Recebe o aviso quando a cobrança sobe de nível e quando não há responsável cadastrado. */
export const COORDENACAO = 'irene@editoralt.com.br';

/** "Após o evento" vale para o que termina a partir deste dia: inclui Sumaré (14/12). */
export const INICIO_DO_AVISO_APOS = '2026-12-14';

export const APP = 'https://gest-o-formadores.vercel.app';

/**
 * Logins que não têm caixa de email: o aviso vai para o endereço ao lado. Criar o apelido no
 * Google Workspace dispensa a linha.
 */
const CAIXA_DO_LOGIN: Record<string, string> = {
  'amarantamachado@editoralt.com.br': 'amaranta@editoralt.com.br',
};

interface Regra {
  fase: FaseChecklist;
  referencia: 'inicio' | 'fim';
  /** Dias somados à referência: negativo é antes. */
  dias: number;
  avisaCoordenacao: boolean;
  quando: string;
}

export const REGRAS: Regra[] = [
  { fase: 'antes', referencia: 'inicio', dias: -7, avisaCoordenacao: false, quando: 'Começa em 7 dias' },
  { fase: 'antes', referencia: 'inicio', dias: -1, avisaCoordenacao: true, quando: 'Começa amanhã' },
  { fase: 'dia', referencia: 'fim', dias: 1, avisaCoordenacao: false, quando: 'Terminou ontem' },
  { fase: 'apos', referencia: 'fim', dias: 7, avisaCoordenacao: true, quando: 'Terminou há 7 dias' },
];

const NOME_DA_FASE: Record<FaseChecklist, string> = {
  antes: 'Antes do evento',
  dia: 'No dia do evento',
  apos: 'Após o evento',
};

export interface Usuario {
  id: string;
  nome?: string;
  email?: string;
}

export interface Dados {
  formacoes: Formacao[];
  projetos: Pick<ProjetoImplatancao, 'id' | 'responsavelId' | 'responsavelNome'>[];
  usuarios: Usuario[];
}

export interface Email {
  para: string;
  assunto: string;
  texto: string;
}

interface Pendencia {
  titulo: string;
  bloco: string;
}

const dataCurta = (dia: string) => dia.split('-').reverse().join('/');

/** No máximo um email por pessoa, com todas as pendências do dia juntas. */
export function planejarCobrancas({ formacoes, projetos, usuarios }: Dados, hoje: string): Email[] {
  const projetoPorId = new Map(projetos.map((p) => [p.id, p]));
  const usuarioPorId = new Map(usuarios.map((u) => [u.id, u]));
  const porPessoa = new Map<string, Pendencia[]>();

  for (const f of formacoes) {
    // Arquivada saiu do quadro por decisão de alguém. Concluída sem o checklist só existe
    // nas formações anteriores à trava, e essas ainda devem o "Após o evento".
    if (f.status === 'arquivado') continue;
    const dias = diasDaFormacao(f);
    if (!dias) continue;

    for (const regra of REGRAS) {
      const referencia = dias[regra.referencia];
      if (somarDias(referencia, regra.dias) !== hoje) continue;
      const vale = regra.fase === 'apos' ? dias.fim >= INICIO_DO_AVISO_APOS : dias.inicio >= INICIO_DA_TRAVA;
      if (!vale) continue;
      const faltam = itensPendentes(f, regra.fase);
      if (faltam.length === 0) continue;

      const projeto = f.projetoId ? projetoPorId.get(f.projetoId) : undefined;
      const responsavel = projeto?.responsavelId ? usuarioPorId.get(projeto.responsavelId) : undefined;
      const login = responsavel?.email?.trim().toLowerCase();
      const emailDoResponsavel = login && (CAIXA_DO_LOGIN[login] ?? login);
      const nome = projeto?.responsavelNome || responsavel?.nome;

      const titulo = tituloDaFormacao(f);
      const total = CHECKLIST_ITENS.filter((i) => i.phase === regra.fase).length;
      const bloco = [
        `${titulo} — ${f.municipio}/${f.uf}${f.codigo ? ` (${f.codigo})` : ''}`,
        `${regra.quando} (${dataCurta(referencia)}). Responsável: ${nome || 'ninguém cadastrado no projeto'}.`,
        `Faltam ${faltam.length} de ${total} itens de "${NOME_DA_FASE[regra.fase]}":`,
        ...faltam.map((i) => `  - ${i.label}`),
      ].join('\n');

      const destinos = new Set<string>([emailDoResponsavel || COORDENACAO]);
      if (regra.avisaCoordenacao) destinos.add(COORDENACAO);
      for (const para of destinos) {
        porPessoa.set(para, [...(porPessoa.get(para) ?? []), { titulo, bloco }]);
      }
    }
  }

  return [...porPessoa].map(([para, pendencias]) => ({
    para,
    assunto:
      pendencias.length === 1
        ? `Checklist pendente: ${pendencias[0].titulo}`
        : `Checklist pendente em ${pendencias.length} formações`,
    texto: [
      'Olá!',
      pendencias.length === 1
        ? 'Esta formação está com o checklist incompleto:'
        : 'Estas formações estão com o checklist incompleto:',
      ...pendencias.map((p) => p.bloco),
      `Abra o Acompanhamento e marque cada item como feito ou "Não se aplica":\n${APP}/quadro`,
      'Aviso automático do Gestão Pedagógica.',
    ].join('\n\n'),
  }));
}

'use client';

// Só no `next dev`: o Dashboard repaginado com dados inventados, sem login, para conferir o visual.
import { useMemo } from 'react';
import { Timestamp } from 'firebase/firestore';
import { BookCopy, CalendarDays, ClipboardList, KanbanSquare, LayoutDashboard, Mail, Plus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ColunasAgenda } from '@/components/dashboard/colunas-agenda';
import { FaixaFilas } from '@/components/dashboard/faixa-filas';
import { CabecalhoDoDashboard, PainelDoDia } from '@/components/dashboard/painel';
import { Casca } from '@/components/layout/casca';
import { agruparAgenda, montarAgenda } from '@/lib/dashboard/agenda';
import type { Formacao } from '@/lib/types';

const HOJE = new Date(2026, 11, 14, 12);
const nada = () => {};

const em = (dias: number) => Timestamp.fromDate(new Date(2026, 11, 14 + dias, 12));
const formacao = (titulo: string, municipio: string, uf: string, inicio: number, fim = inicio) =>
  ({ id: `${titulo}-${municipio}`, titulo, municipio, uf, status: 'preparacao', dataInicio: em(inicio), dataFim: em(fim), formadoresIds: ['x'] }) as unknown as Formacao;

const FORMACOES = [
  ...[280, 133, 80, 70, 68, 52, 41].map((d, i) => formacao(`${i % 2 ? 'Devolutiva' : 'Implantação'} ${1 + (i % 3)}`, ['Vila Nova', 'Ipê', 'Campo Belo', 'Araçá'][i % 4], 'PR', -d)),
  formacao('Devolutiva 2', 'Itaverde', 'SP', -1, 0),
  formacao('Devolutiva 3', 'Morro Alto', 'BA', 1),
  formacao('Devolutiva 2', 'Rio Manso', 'BA', 2),
  formacao('Devolutiva 2', 'Lagoa Serena', 'PR', 3),
];

const MENU = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/formadores', label: 'Formadores', icon: Users },
  { href: '/materiais', label: 'Materiais', icon: BookCopy },
  { href: '/quadro', label: 'Acompanhamento', icon: KanbanSquare },
  { href: '/projetos', label: 'Projetos', icon: ClipboardList },
  { href: '/calendario', label: 'Calendário', icon: CalendarDays },
  { href: '/avaliacoes', label: 'E-mails das Avaliações', icon: Mail },
];

export default function ExemploDashboard() {
  const grupos = useMemo(
    () => agruparAgenda(montarAgenda({ formacoes: FORMACOES, demandas: [], projetos: [], lembretes: [] }, HOJE)),
    []
  );
  const acoes = { ocupado: null, onAbrir: nada, onConcluirFormacao: nada, onArquivarFormacao: nada, onMarcarFeito: nada };
  const filas = [
    { id: 'atrasadas', rotulo: 'Falta concluir', dica: '', tom: '', n: 7 },
    { id: 'em-breve', rotulo: 'Começam em 7 dias', dica: '', tom: '', n: 3 },
    { id: 'sem-formador', rotulo: 'Sem formador', dica: '', tom: '', n: 1 },
    { id: 'dem-vencidas', rotulo: 'Demandas vencidas', dica: '', tom: '', n: 7 },
    { id: 'dem-sem-prazo', rotulo: 'Demandas sem prazo', dica: '', tom: '', n: 0 },
  ];

  return (
    <Casca links={MENU} usuario={{ nome: 'Pessoa de Exemplo', perfil: 'administrador' }} caminho="/dashboard" onSair={nada} onPerfil={nada}>
      <TooltipProvider>
        <div className="flex flex-col gap-5 py-6">
          <CabecalhoDoDashboard data="segunda-feira, 14 de dezembro de 2026" pendentes={8}>
            <Button className="h-10 bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Lembrete</span>
            </Button>
            <Button variant="outline" className="h-10">
              <CalendarDays className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Mês</span>
            </Button>
          </CabecalhoDoDashboard>
          <FaixaFilas filas={filas} ativa={null} carregando={false} onFiltrar={nada} />
          <PainelDoDia onLimparFiltro={nada}>
            <ColunasAgenda grupos={grupos} filtrando={false} acoes={acoes} />
          </PainelDoDia>
        </div>
      </TooltipProvider>
    </Casca>
  );
}

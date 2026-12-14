
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  BookCopy,
  User as UserIcon,
  Loader2,
  KanbanSquare,
  Mail,
  Archive,
  DollarSign,
  ClipboardList,
  Sheet as SheetIcon,
  CalendarDays,
  GanttChartSquare,
} from 'lucide-react';

import { Casca } from '@/components/layout/casca';
import { useAuth } from '@/hooks/use-auth';
import { SincronizadorAgenda } from '@/components/agenda-google/sincronizador';
import { usePathname } from 'next/navigation';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const navLinks =
    user.perfil === 'administrador'
      ? [
          { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          // Saíram do menu (só do menu: as rotas continuam no ar pelo endereço direto e os
          // dados ficam no banco — para trazer de volta, é só readicionar aqui):
          //  - Diário de Bordo (/diario): saiu em 10/11/2026, quando as demandas iam para o
          //    Slack. O Slack saiu do projeto em 25/11/2026 e o Diário segue fora por decisão
          //    do usuário; as demandas vencidas e sem prazo aparecem no Dashboard.
          //  - Visão Gerencial (/gerencia), Assessores (/assessores), Cards de Divulgação
          //    (/cards), PowerBI (/powerbi) e Assistente (/agente).
          { href: '/formadores', label: 'Formadores', icon: Users },
          { href: '/materiais', label: 'Materiais', icon: BookCopy },
          { href: '/quadro', label: 'Acompanhamento', icon: KanbanSquare },
          { href: '/projetos', label: 'Projetos', icon: ClipboardList },
          { href: '/planilha', label: 'Planilha Projetos', icon: SheetIcon },
          { href: '/arquivados', label: 'Arquivados', icon: Archive },
          { href: '/calendario', label: 'Calendário', icon: CalendarDays },
          { href: '/avaliacoes', label: 'E-mails das Avaliações', icon: Mail },
        ]
      : [
          { href: '/materiais', label: 'Materiais', icon: BookCopy },
          { href: '/despesas', label: 'Relatório de Despesas', icon: DollarSign },
          { href: '/perfil', label: 'Meu Perfil', icon: UserIcon },
        ];
        
  // Telas em tela cheia, sem menu lateral (o login acima continua valendo para elas):
  // o visualizador de material e a ficha de divulgação, que o quadro abre numa aba própria.
  if (pathname.startsWith('/materiais/') || pathname.startsWith('/ficha/')) {
    return <>{children}</>;
  }

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <Casca links={navLinks} usuario={user} caminho={pathname} onSair={handleLogout} onPerfil={() => router.push('/perfil')}>
      {user.perfil === 'administrador' && <SincronizadorAgenda />}
      {children}
    </Casca>
  );
}

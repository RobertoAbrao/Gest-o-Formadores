
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  BookCopy,
  User as UserIcon,
  LogOut,
  Loader2,
  PanelLeft,
  KanbanSquare,
  Mail,
  Archive,
  DollarSign,
  ClipboardList,
  Sheet as SheetIcon,
  CalendarDays,
  GanttChartSquare,
} from 'lucide-react';

import AppLogo from '@/components/AppLogo';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useAuth } from '@/hooks/use-auth';
import { SincronizadorAgenda } from '@/components/agenda-google/sincronizador';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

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
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      {user.perfil === 'administrador' && <SincronizadorAgenda />}
      <SidebarNav links={navLinks} user={user} onLogout={handleLogout} />
      <div className="flex flex-col">
        <header className="flex h-14 items-center justify-between gap-4 border-b border-primary/50 bg-primary px-4 lg:h-[60px] lg:px-6">
          <MobileNav links={navLinks} user={user} onLogout={handleLogout} />
          <div className="w-full flex-1">
            {/* Can add a search bar here if needed */}
          </div>
          <UserMenu user={user} onLogout={handleLogout} router={router}/>
        </header>
        <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 bg-background">{children}</main>
      </div>
    </div>
  );
}

const SidebarNav = ({ links, user, onLogout }: { links: any[], user: any, onLogout: () => void }) => {
    const pathname = usePathname();
  return (
    <div className="hidden border-r border-primary/50 bg-primary text-primary-foreground md:block">
      <div className="flex h-full max-h-screen flex-col gap-2">
        <div className="flex h-14 items-center border-b border-primary/50 px-4 lg:h-[60px] lg:px-6">
            <AppLogo iconClassName="h-6 w-6" textClassName="text-xl text-primary-foreground" />
        </div>
        <div className="flex-1">
          <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 transition-all',
                  pathname.startsWith(link.href) && link.href !== '/'
                    ? 'bg-accent text-accent-foreground font-semibold'
                    : 'text-primary-foreground/80 hover:bg-primary/90'
                )}
              >
                <link.icon className="h-4 w-4" />
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-auto p-4">
          {/* O botão de Sair foi removido daqui para evitar redundância, pois já existe no menu do usuário. */}
        </div>
      </div>
    </div>
  );
};

const MobileNav = ({ links, user, onLogout }: { links: any[], user: any, onLogout: () => void }) => {
    const pathname = usePathname();
    return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="shrink-0 md:hidden hover:bg-primary/90 text-primary-foreground hover:text-primary-foreground">
          <PanelLeft className="h-5 w-5" />
          <span className="sr-only">Toggle navigation menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex flex-col bg-primary text-primary-foreground border-primary/50">
        <SheetHeader>
            <SheetTitle className="sr-only">Menu de Navegação</SheetTitle>
            <SheetDescription className="sr-only">Navegue pelas seções do aplicativo.</SheetDescription>
        </SheetHeader>
        <nav className="grid gap-2 text-lg font-medium">
          <Link href="/dashboard" className="mb-4">
             <AppLogo iconClassName="h-6 w-6" textClassName="text-xl text-primary-foreground" />
          </Link>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'flex items-center gap-4 rounded-xl px-3 py-2 transition-all',
                pathname.startsWith(link.href) && link.href !== '/'
                  ? 'bg-accent text-accent-foreground font-semibold'
                  : 'text-primary-foreground/80 hover:bg-primary/90'
              )}
            >
              <link.icon className="h-5 w-5" />
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto">
            <Button size="sm" className="w-full bg-primary/90 text-primary-foreground hover:bg-primary" onClick={onLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                Sair
            </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

const UserMenu = ({ user, onLogout, router }: { user: any, onLogout: () => void, router: any }) => {
    const getInitials = (name: string) => {
        if (!name) return 'U';
        return name.split(' ').map(n => n[0]).join('').toUpperCase();
    }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full hover:bg-primary/90">
          <Avatar>
            <AvatarImage src={undefined} alt={user.nome || 'User'} />
            <AvatarFallback className="bg-destructive/80 text-destructive-foreground">{getInitials(user.nome)}</AvatarFallback>
          </Avatar>
          <span className="sr-only">Toggle user menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{user.nome}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push('/perfil')}>
            Meu Perfil
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onLogout}>Sair</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

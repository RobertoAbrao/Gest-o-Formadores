'use client';

/**
 * A moldura de todas as telas logadas (repaginação de 14/12/2026): menu lateral marinho com o
 * item atual em amarelo e o usuário no rodapé. No celular, barra fina com o menu em gaveta.
 */
import Link from 'next/link';
import { ChevronUp, LogOut, PanelLeft, User, type LucideIcon } from 'lucide-react';

import AppLogo from '@/components/AppLogo';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

export interface LinkDoMenu {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface UsuarioDaCasca {
  nome: string | null;
  perfil: 'administrador' | 'formador';
}

interface Props {
  links: LinkDoMenu[];
  usuario: UsuarioDaCasca;
  /** O endereço atual, para marcar o item do menu. */
  caminho: string;
  onSair: () => void;
  onPerfil: () => void;
  children: React.ReactNode;
}

const iniciais = (nome: string | null) =>
  (nome || 'U')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export function Casca({ children, ...menu }: Props) {
  return (
    <div className="min-h-screen w-full md:grid md:grid-cols-[232px_minmax(0,1fr)] lg:grid-cols-[248px_minmax(0,1fr)] print:block print:min-h-0">
      <aside
        aria-label="Navegação principal"
        className="sticky top-0 hidden h-screen flex-col bg-gradient-to-b from-sidebar to-[#202e50] px-4 py-5 text-sidebar-foreground md:flex print:!hidden"
      >
        <Menu {...menu} />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex h-14 items-center gap-3 bg-sidebar px-3 text-sidebar-foreground md:hidden print:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="hover:bg-sidebar-accent hover:text-white">
                <PanelLeft className="h-5 w-5" />
                <span className="sr-only">Abrir menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-72 flex-col border-sidebar-border bg-sidebar px-4 py-5 text-sidebar-foreground">
              <SheetHeader className="sr-only">
                <SheetTitle>Menu de Navegação</SheetTitle>
                <SheetDescription>Navegue pelas seções do aplicativo.</SheetDescription>
              </SheetHeader>
              <Menu {...menu} />
            </SheetContent>
          </Sheet>
          <AppLogo iconClassName="h-7 w-7" textClassName="text-lg text-white" />
        </header>
        <main className="min-w-0 flex-1 px-4 sm:px-6 lg:px-9 print:p-0">{children}</main>
      </div>
    </div>
  );
}

function Menu({ links, usuario, caminho, onSair, onPerfil }: Omit<Props, 'children'>) {
  return (
    <>
      <div className="px-2 pb-7">
        <AppLogo iconClassName="h-9 w-9 rounded-lg bg-white p-0.5" textClassName="text-lg text-white" />
      </div>
      <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-sidebar-foreground/60">Menu principal</p>
      <nav className="grid gap-1 overflow-y-auto">
        {links.map((link) => {
          const ativo = caminho.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={ativo ? 'page' : undefined}
              className={cn(
                'flex min-h-[42px] items-center gap-3 rounded-[10px] px-3 text-sm transition-colors',
                ativo ? 'bg-sidebar-primary font-bold text-sidebar-primary-foreground' : 'hover:bg-white/10 hover:text-white'
              )}
            >
              <link.icon className="h-[18px] w-[18px] shrink-0" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-white/10 pt-3">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-[10px] p-2 text-left hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-[#e56a7c] text-xs font-bold text-white">{iniciais(usuario.nome)}</AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-xs text-white">{usuario.nome || 'Usuário'}</strong>
              <span className="block text-xs capitalize text-sidebar-foreground/70">{usuario.perfil}</span>
            </span>
            <ChevronUp className="h-4 w-4 opacity-60" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-52">
            <DropdownMenuLabel>{usuario.nome}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onPerfil}>
              <User className="mr-2 h-4 w-4" /> Meu Perfil
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onSair}>
              <LogOut className="mr-2 h-4 w-4" /> Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

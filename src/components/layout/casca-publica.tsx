/** A moldura das telas sem login (entrada, formulários públicos e privacidade). */
import type { ReactNode } from 'react';
import AppLogo from '@/components/AppLogo';

export function CascaPublica({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-16 shrink-0 items-center bg-gradient-to-r from-sidebar to-[#202e50] px-4 sm:px-8">
        <AppLogo iconClassName="h-9 w-9 rounded-lg bg-white p-0.5" textClassName="text-lg text-white" />
      </header>
      <main className="flex flex-1 flex-col items-center px-4 py-8">{children}</main>
    </div>
  );
}

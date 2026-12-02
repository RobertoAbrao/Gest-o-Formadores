/**
 * /dev/revista — conferência visual da revista com dados FICTÍCIOS (exemplo.ts), sem login:
 *
 *   /dev/revista?vista=a4|celular&estado=ok|falta
 *
 * NÃO EXISTE EM PRODUÇÃO: a extensão `.dev.tsx` só vira página no `next dev` (ver
 * next.config.ts). O teste de fumaça do CI confere que a produção responde 404.
 */
import { Suspense } from 'react';
import { RevistaDeExemploCliente } from './exemplo-cliente';

export default function RevistaDeExemplo() {
  return (
    <Suspense>
      <RevistaDeExemploCliente />
    </Suspense>
  );
}

'use client';

import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { RevistaEdicao } from '@/components/revista/revista-edicao';
import { montarEdicao } from '@/lib/revista/montar-edicao';
import { entradaDeExemplo, URL_DAS_FOTOS } from './exemplo';

/** Lê ?vista e ?estado no navegador: assim a página do servidor fica estática (ver page.tsx). */
export function RevistaDeExemploCliente() {
  const params = useSearchParams();
  const vista = params.get('vista') === 'celular' ? 'celular' : 'a4';
  const completo = params.get('estado') !== 'falta';
  const { edicao, faltas } = useMemo(() => montarEdicao(entradaDeExemplo(completo)), [completo]);

  return (
    <main className="dev-palco" style={{ background: '#e9ebef', minHeight: '100vh', padding: '24px 12px' }}>
      {/* Na impressão fica só a revista, como ficará na página pública (entrega 4). */}
      <style>{`@page { size: A4; margin: 0 } @media print { .dev-topo { display: none } .dev-palco { padding: 0 !important; background: #fff !important } }`}</style>
      <p className="dev-topo" data-faltas={faltas.length} style={{ textAlign: 'center', font: '13px sans-serif', margin: '0 0 16px' }}>
        Exemplo fictício · {faltas.length} {faltas.length === 1 ? 'falta' : 'faltas'}
      </p>
      <RevistaEdicao edicao={edicao} urlDaFoto={(id) => URL_DAS_FOTOS.get(id)} mostrarFaltas vista={vista} />
    </main>
  );
}

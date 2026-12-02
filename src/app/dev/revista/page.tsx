/**
 * /dev/revista — conferência visual da revista com dados FICTÍCIOS (exemplo.ts).
 * Não existe em produção: lá devolve 404. Serve para o teste visual com o Chrome sem login.
 *
 *   /dev/revista?vista=a4|celular&estado=ok|falta
 */
import { notFound } from 'next/navigation';
import { RevistaEdicao } from '@/components/revista/revista-edicao';
import { montarEdicao } from '@/lib/revista/montar-edicao';
import { entradaDeExemplo, URL_DAS_FOTOS } from './exemplo';

export const dynamic = 'force-dynamic';

export default async function RevistaDeExemplo({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  const { vista, estado } = await searchParams;
  const { edicao, faltas } = montarEdicao(entradaDeExemplo(estado !== 'falta'));

  return (
    <main className="dev-palco" style={{ background: '#e9ebef', minHeight: '100vh', padding: '24px 12px' }}>
      {/* Na impressão fica só a revista, como ficará na página pública (entrega 4). */}
      <style>{`@page { size: A4; margin: 0 } @media print { .dev-topo { display: none } .dev-palco { padding: 0 !important; background: #fff !important } }`}</style>
      <p className="dev-topo" data-faltas={faltas.length} style={{ textAlign: 'center', font: '13px sans-serif', margin: '0 0 16px' }}>
        Exemplo fictício · {faltas.length} {faltas.length === 1 ? 'falta' : 'faltas'}
      </p>
      <RevistaEdicao edicao={edicao} urlDaFoto={(id) => URL_DAS_FOTOS.get(id)} mostrarFaltas vista={vista === 'celular' ? 'celular' : 'a4'} />
    </main>
  );
}

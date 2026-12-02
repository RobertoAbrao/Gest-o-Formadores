'use client';

import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { FormularioRevista } from '@/components/revista/formulario-revista';
import { RevistaEdicao } from '@/components/revista/revista-edicao';
import { montarEdicao } from '@/lib/revista/montar-edicao';
import { montarAtualizacao } from '@/lib/revista/rascunho';
import type { RevistaRascunho } from '@/lib/revista/tipos';
import { entradaDeExemplo, URL_DAS_FOTOS } from './exemplo';

/**
 * Lê ?vista, ?estado e ?editar no navegador. Com ?editar=1 mostra o painel de preenchimento
 * com o rascunho fictício (Salvar não grava nada: aqui não há banco).
 * ?abrir=<página> abre uma seção do painel (ex.: abrir=diagnostico).
 */
export function RevistaDeExemploCliente() {
  const params = useSearchParams();
  const vista = params.get('vista') === 'celular' ? 'celular' : 'a4';
  const completo = params.get('estado') !== 'falta';
  const editar = params.get('editar') === '1';
  const entrada = useMemo(() => entradaDeExemplo(completo), [completo]);
  const [salvo, setSalvo] = useState<RevistaRascunho>(() => entrada.rascunho ?? {});
  const [rascunho, setRascunho] = useState<RevistaRascunho>(() => entrada.rascunho ?? {});
  const [aberta, setAberta] = useState(params.get('abrir') ?? 'capa');
  const { edicao, faltas } = useMemo(() => montarEdicao({ ...entrada, rascunho }), [entrada, rascunho]);

  return (
    <main className="dev-palco" style={{ background: '#e9ebef', minHeight: '100vh', padding: '24px 12px', paddingRight: editar ? 472 : 12 }}>
      {/* Na impressão fica só a revista, como ficará na página pública (entrega 4). */}
      <style>{`@page { size: A4; margin: 0 } @media print { .dev-topo { display: none } .dev-palco { padding: 0 !important; background: #fff !important } }`}</style>
      <p className="dev-topo" data-faltas={faltas.length} style={{ textAlign: 'center', font: '13px sans-serif', margin: '0 0 16px' }}>
        Exemplo fictício · {faltas.length} {faltas.length === 1 ? 'falta' : 'faltas'}
      </p>
      <RevistaEdicao edicao={edicao} urlDaFoto={(id) => URL_DAS_FOTOS.get(id)} mostrarFaltas vista={vista} />
      {editar && (
        <div className="fixed inset-y-0 right-0 z-40 w-[460px] border-l shadow-2xl">
          <FormularioRevista
            edicao={edicao}
            faltas={faltas}
            rascunho={rascunho}
            onChange={setRascunho}
            anexos={entrada.anexos}
            brasaoId={entrada.projeto.brasaoId}
            aberta={aberta}
            onAbrir={setAberta}
            foco={null}
            salvar={{ alterado: montarAtualizacao(salvo, rascunho) !== null, salvando: false, erro: null, bloqueado: null, ultimaAlteracao: null }}
            onSalvar={() => setSalvo(rascunho)}
            onDescartar={() => setRascunho(salvo)}
            onFechar={() => undefined}
          />
        </div>
      )}
    </main>
  );
}

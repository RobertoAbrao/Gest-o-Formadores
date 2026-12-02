'use client';

/**
 * Prévia e preenchimento da revista do município (entregas 2 e 3 da revista digital, 02/12/2026).
 *
 * A revista é montada AGORA pelas mesmas regras da publicação (`montarEdicao`), com o
 * rascunho que está sendo digitado: cada lacuna aparece em amarelo no lugar dela e na
 * lista do topo; clicar num item abre o preenchimento no campo certo. Compartilhar fica
 * travado enquanto faltar algo — e, por ora, sempre: publicar é a entrega 4.
 * A Linha do Tempo (/projeto-relatorio) continua como está, ao lado desta tela.
 */
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Loader2, PencilLine, RefreshCw, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormularioRevista } from '@/components/revista/formulario-revista';
import { RevistaEdicao, type VistaRevista } from '@/components/revista/revista-edicao';
import { useAuth } from '@/hooks/use-auth';
import { useDadosDaRevista } from '@/hooks/use-dados-da-revista';
import { useRascunhoDaRevista } from '@/hooks/use-rascunho-da-revista';
import { agruparFaltas, montarEdicao } from '@/lib/revista/montar-edicao';
import type { Falta } from '@/lib/revista/tipos';
import { cn } from '@/lib/utils';

export default function PreviaDaRevistaPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const { estado, tentarDeNovo } = useDadosDaRevista(id);
  const usuario = useMemo(() => (user ? { uid: user.uid, nome: user.nome } : null), [user]);
  const rascunho = useRascunhoDaRevista(id, usuario);
  const [vista, setVista] = useState<VistaRevista>('a4');
  const [editando, setEditando] = useState(false);
  const [aberta, setAberta] = useState('capa');
  const [foco, setFoco] = useState<{ campo: string; vez: number } | null>(null);

  // Mesma regra da tela de Projetos: só administrador (as avaliações e os anexos são só dele).
  useEffect(() => {
    if (user && user.perfil !== 'administrador') router.replace('/materiais');
  }, [user, router]);

  const montada = useMemo(() => {
    if (estado.situacao !== 'pronto') return null;
    const { projeto, anexos, formacoes, avaliacoes } = estado.dados;
    const { edicao, faltas } = montarEdicao({ projeto, anexos, formacoes, avaliacoes, rascunho: rascunho.rascunho, hoje: new Date() });
    const fotos = new Map(anexos.map((a) => [a.id, a.url]));
    return { edicao, faltas, grupos: agruparFaltas(faltas), urlDaFoto: (anexoId: string) => fotos.get(anexoId) };
  }, [estado, rascunho.rascunho]);

  /** Do aviso ao campo: abre o preenchimento na página do item e põe o cursor nele. */
  const irParaOCampo = useCallback((f: Falta) => {
    setEditando(true);
    setAberta(f.pagina);
    setFoco((atual) => ({ campo: f.campo, vez: (atual?.vez ?? 0) + 1 }));
    document.getElementById(`pagina-${f.pagina}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  if (estado.situacao === 'carregando') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" /> Montando a revista…
      </div>
    );
  }

  if (estado.situacao === 'erro' || !montada) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-destructive">{estado.situacao === 'erro' ? estado.mensagem : 'Não foi possível montar a revista.'}</p>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/projetos"><ArrowLeft className="mr-2 h-4 w-4" />Voltar</Link>
          </Button>
          <Button onClick={tentarDeNovo}><RefreshCw className="mr-2 h-4 w-4" />Tentar de novo</Button>
        </div>
      </div>
    );
  }

  const { edicao, faltas, grupos, urlDaFoto } = montada;
  const pronta = faltas.length === 0;
  const qtdFaltas = faltas.length === 1 ? 'Falta 1 item' : `Faltam ${faltas.length} itens`;

  return (
    <div className={cn('min-h-screen bg-[#f3f4f6]', editando && 'lg:pr-[460px]')}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link href="/projetos"><ArrowLeft className="mr-2 h-4 w-4" />Voltar</Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              Revista · {edicao.municipio} ({edicao.uf})
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', pronta ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900')}>
                {pronta ? 'Pronta' : 'Rascunho'}
              </span>
              {rascunho.alterado && <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-900">Alterações não salvas</span>}
            </div>
            <div className="text-xs text-muted-foreground">Ciclo {edicao.ciclo} · o que já aconteceu entra sozinho; o resto a equipe preenche</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Ver como" className="inline-flex rounded-md border bg-white p-0.5">
            {(['a4', 'celular'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={vista === v}
                onClick={() => setVista(v)}
                className={cn('rounded px-3 py-1 text-sm font-medium', vista === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
              >
                {v === 'a4' ? 'Folha A4' : 'Celular'}
              </button>
            ))}
          </div>
          <Button variant={editando ? 'secondary' : 'outline'} onClick={() => setEditando((e) => !e)} aria-pressed={editando}>
            <PencilLine className="mr-2 h-4 w-4" />Preencher dados
          </Button>
          <span className="text-xs text-muted-foreground">{pronta ? 'Compartilhar chega na próxima etapa' : `${qtdFaltas} para compartilhar`}</span>
          {/* Travado: com falta não se compartilha (decisão de 02/12/2026); sem falta, a publicação é a entrega 4. */}
          <Button disabled><Share2 className="mr-2 h-4 w-4" />Compartilhar</Button>
        </div>
      </header>

      {rascunho.bloqueado && rascunho.situacao !== 'carregando' && (
        <section className="mx-auto mt-4 max-w-[840px] rounded-lg border border-amber-300 bg-amber-50 px-5 py-3 text-sm text-amber-950">
          {rascunho.bloqueado}
        </section>
      )}

      {pronta ? (
        <section className="mx-auto mt-4 max-w-[840px] rounded-lg border border-emerald-300 bg-emerald-50 px-5 py-4 text-sm text-emerald-900">
          <h2 className="mb-1 font-bold">✓ Tudo preenchido — pronta para compartilhar</h2>
          O município vai receber exatamente o que aparece abaixo{rascunho.alterado ? ', depois que você salvar' : ''}.
        </section>
      ) : (
        <section className="mx-auto mt-4 max-w-[840px] rounded-lg border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-950">
          <h2 className="mb-2 font-bold">⚠ {qtdFaltas} para compartilhar</h2>
          <ul className="list-disc space-y-1 pl-5">
            {grupos.map((g) => (
              <li key={g.pagina}>
                <b>{g.paginaTitulo}:</b>{' '}
                {g.itens.map((f, i) => (
                  <span key={f.campo + i}>
                    {i > 0 && '; '}
                    <button type="button" onClick={() => irParaOCampo(f)} className="underline decoration-amber-400 underline-offset-2 hover:decoration-amber-900">
                      {f.rotulo}
                    </button>
                  </span>
                ))}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs opacity-90">
            Clique num item para preenchê-lo. Só conta como falta o que já aconteceu: etapa futura (um simulado que ainda
            não foi aplicado, por exemplo) não entra na revista nem trava o compartilhamento.
          </p>
        </section>
      )}

      <main className="px-3 py-6 sm:px-6">
        <RevistaEdicao edicao={edicao} urlDaFoto={urlDaFoto} mostrarFaltas vista={vista} />
      </main>

      {editando && (
        <div className="fixed inset-y-0 right-0 z-40 w-full border-l shadow-2xl sm:w-[460px]">
          <FormularioRevista
            key={rascunho.versao}
            edicao={edicao}
            faltas={faltas}
            rascunho={rascunho.rascunho}
            onChange={rascunho.mudar}
            anexos={estado.dados.anexos}
            brasaoId={estado.dados.projeto.brasaoId}
            aberta={aberta}
            onAbrir={setAberta}
            foco={foco}
            salvar={{
              alterado: rascunho.alterado,
              salvando: rascunho.salvando,
              erro: rascunho.erro,
              bloqueado: rascunho.bloqueado,
              ultimaAlteracao: rascunho.ultima,
            }}
            onSalvar={rascunho.salvar}
            onDescartar={rascunho.descartar}
            onFechar={() => setEditando(false)}
          />
        </div>
      )}
    </div>
  );
}

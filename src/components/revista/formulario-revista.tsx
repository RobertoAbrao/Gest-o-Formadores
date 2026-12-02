'use client';
/* eslint-disable @next/next/no-img-element -- miniaturas dos anexos, que são data URL do Firestore (plano Spark, sem Storage). */

/**
 * Formulário de preenchimento da revista (entrega 3, 02/12/2026).
 *
 * Um painel ao lado da prévia: uma seção por página da edição, com os textos (os campos
 * vêm do ESPELHO), a foto (escolhida entre os anexos de imagem do projeto, com a
 * confirmação de autorização de uso) e os dados que a equipe copia da plataforma
 * (resultados dos simulados, mapa de habilidades), além de relatos e recomendações.
 *
 * Cada campo tem o endereço do aviso de falta (`id="campo:textos.capa.manchete"`): clicar
 * num item que falta abre a seção e põe o cursor no campo certo.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Check, Loader2, Plus, Trash2, X } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Anexo } from '@/lib/types';
import { ESPELHO, MAX_RELATOS } from '@/lib/revista/espelho';
import { anexoEhImagem } from '@/lib/revista/montar-edicao';
import {
  comFoto,
  comResultado,
  comTexto,
  ehDoCadastro,
  enderecosDoCampo,
  habilidadesDoFormulario,
  LINHA_HABILIDADE_VAZIA,
  lerPercentual,
  recomendacoesDoFormulario,
  relatosDoFormulario,
  textoDoPercentual,
} from '@/lib/revista/rascunho';
import type { ChaveSimulado, Edicao, Falta, ItemTexto, LinhaHabilidade, PaginaEdicao, RevistaRascunho } from '@/lib/revista/tipos';
import { cn } from '@/lib/utils';

/** Campos de uma linha só; os outros são parágrafos (caixa maior). */
const CAMPOS_CURTOS = new Set(['manchete', 'linhaFina', 'citacaoAutor', 'avaliacaoDetalhe', 'foco', 'focoDetalhe', 'destaque']);

export interface EstadoDoSalvar {
  alterado: boolean;
  salvando: boolean;
  erro: string | null;
  /** Sem a regra do Firestore, não dá para gravar: o motivo aparece no lugar do botão. */
  bloqueado: string | null;
  ultimaAlteracao: { quando: Date; quem: string | null } | null;
}

export interface PropsFormulario {
  edicao: Edicao;
  faltas: readonly Falta[];
  rascunho: RevistaRascunho;
  onChange: (r: RevistaRascunho) => void;
  anexos: readonly Anexo[];
  /** O brasão é anexo do projeto, mas tem lugar próprio na capa: não aparece como foto. */
  brasaoId?: string | null;
  /** A seção aberta (id da página). */
  aberta: string;
  onAbrir: (pagina: string) => void;
  /** Campo para pôr o cursor (vem do clique num aviso). `vez` muda a cada clique. */
  foco: { campo: string; vez: number } | null;
  salvar: EstadoDoSalvar;
  onSalvar: () => void;
  onDescartar: () => void;
  onFechar: () => void;
}

const idDoCampo = (endereco: string) => `campo:${endereco}`;

// ---------------------------------------------------------------------------
// Campos
// ---------------------------------------------------------------------------

function Campo({ endereco, rotulo, children, dica }: { endereco: string; rotulo: string; children: ReactNode; dica?: string }) {
  return (
    <div id={idDoCampo(endereco)} className="space-y-1.5 scroll-mt-24">
      <Label className="text-[13px]">{rotulo}</Label>
      {children}
      {dica && <p className="text-xs text-muted-foreground">{dica}</p>}
    </div>
  );
}

/** Percentual digitado com vírgula; o rascunho guarda o número (ou null, se vazio ou inválido). */
function CampoPercentual({ valor, onValor, rotulo, placeholder }: { valor: number | null | undefined; onValor: (n: number | null) => void; rotulo: string; placeholder?: string }) {
  const [texto, setTexto] = useState(() => textoDoPercentual(valor));
  const [erro, setErro] = useState<string | null>(null);
  return (
    <div className="space-y-1">
      <div className="relative">
        <Input
          inputMode="decimal"
          aria-label={rotulo}
          aria-invalid={!!erro}
          value={texto}
          placeholder={placeholder ?? '0 a 100'}
          className={cn('pr-7', erro && 'border-destructive')}
          onChange={(e) => {
            setTexto(e.target.value);
            const lido = lerPercentual(e.target.value);
            setErro(lido.erro);
            onValor(lido.valor);
          }}
        />
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
      </div>
      {erro && <p className="text-xs text-destructive">{erro}</p>}
    </div>
  );
}

function SeletorDeFoto({ pagina, rotulo, rascunho, onChange, anexos, brasaoId }: { pagina: string; rotulo: string; rascunho: RevistaRascunho; onChange: (r: RevistaRascunho) => void; anexos: readonly Anexo[]; brasaoId?: string | null }) {
  const escolhida = rascunho.fotos?.[pagina] ?? null;
  const imagens = anexos.filter((a) => a.id && a.id !== brasaoId && anexoEhImagem(a));
  return (
    <Campo endereco={`fotos.${pagina}`} rotulo={rotulo}>
      {imagens.length === 0 ? (
        <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
          Este projeto ainda não tem imagens anexadas. Anexe as fotos no projeto (Projetos → ⋯ → Editar) e volte aqui.
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {imagens.map((a) => {
            const marcada = escolhida?.anexoId === a.id;
            return (
              <button
                key={a.id}
                type="button"
                title={a.nome}
                aria-pressed={marcada}
                onClick={() => onChange(comFoto(rascunho, pagina, marcada ? null : { anexoId: a.id!, autorizada: false, legenda: escolhida?.legenda ?? null }))}
                className={cn(
                  'relative overflow-hidden rounded-md border-2 bg-muted',
                  marcada ? 'border-primary ring-2 ring-primary/30' : 'border-transparent hover:border-muted-foreground/40',
                )}
              >
                <img src={a.url} alt={a.nome} className="h-20 w-full object-cover" loading="lazy" />
                {marcada && (
                  <span className="absolute right-1 top-1 rounded-full bg-primary p-0.5 text-primary-foreground">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {escolhida && (
        <div className="space-y-2 rounded-md bg-muted/50 p-3">
          <label className="flex items-start gap-2 text-sm">
            <Checkbox
              checked={escolhida.autorizada}
              onCheckedChange={(v) => onChange(comFoto(rascunho, pagina, { ...escolhida, autorizada: v === true }))}
              className="mt-0.5"
            />
            <span>
              Confirmo que há <b>autorização de uso da imagem</b> de quem aparece na foto (obrigatória quando há alunos).
            </span>
          </label>
          <Input
            placeholder="Legenda (opcional)"
            aria-label={`Legenda — ${rotulo}`}
            value={escolhida.legenda ?? ''}
            onChange={(e) => onChange(comFoto(rascunho, pagina, { ...escolhida, legenda: e.target.value }))}
          />
        </div>
      )}
    </Campo>
  );
}

/** Lista de itens com título e texto (relatos e recomendações). */
function ListaDeItens({ endereco, itens, onItens, rotuloItem, fixa, maximo }: { endereco: string; itens: ItemTexto[]; onItens: (i: ItemTexto[]) => void; rotuloItem: string; fixa?: boolean; maximo: number }) {
  const mudar = (i: number, parte: keyof ItemTexto, valor: string) => onItens(itens.map((x, j) => (j === i ? { ...x, [parte]: valor } : x)));
  return (
    <div id={idDoCampo(endereco)} className="space-y-3 scroll-mt-24">
      {itens.map((item, i) => (
        <div key={i} id={idDoCampo(`${endereco}.${i}`)} className="space-y-1.5 rounded-md border p-3 scroll-mt-24">
          <div className="flex items-center justify-between">
            <Label className="text-[13px]">{rotuloItem} {i + 1}</Label>
            {!fixa && itens.length > 1 && (
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" aria-label={`Remover ${rotuloItem.toLowerCase()} ${i + 1}`} onClick={() => onItens(itens.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
          <Input placeholder="Título" aria-label={`${rotuloItem} ${i + 1}: título`} value={item.titulo} onChange={(e) => mudar(i, 'titulo', e.target.value)} />
          <Textarea placeholder="Texto" aria-label={`${rotuloItem} ${i + 1}: texto`} rows={2} value={item.texto} onChange={(e) => mudar(i, 'texto', e.target.value)} />
        </div>
      ))}
      {!fixa && itens.length < maximo && (
        <Button type="button" variant="outline" size="sm" onClick={() => onItens([...itens, { titulo: '', texto: '' }])}>
          <Plus className="mr-1 h-4 w-4" /> Adicionar {rotuloItem.toLowerCase()}
        </Button>
      )}
    </div>
  );
}

function MapaDeHabilidades({ rascunho, onChange }: { rascunho: RevistaRascunho; onChange: (r: RevistaRascunho) => void }) {
  const linhas = habilidadesDoFormulario(rascunho);
  const mudar = (i: number, linha: LinhaHabilidade) => onChange({ ...rascunho, habilidades: linhas.map((x, j) => (j === i ? linha : x)) });
  return (
    <div id={idDoCampo('habilidades')} className="space-y-3 scroll-mt-24">
      <p className="text-xs text-muted-foreground">
        Copie da plataforma: ano, componente, código da habilidade e o % de não consolidação. Se for uma faixa
        (37,67% a 38,69%), use o segundo campo para o fim dela.
      </p>
      {linhas.map((h, i) => (
        <div key={i} id={idDoCampo(`habilidades.${i}`)} className="grid grid-cols-2 gap-2 rounded-md border p-3 scroll-mt-24">
          <Input placeholder="Ano (ex.: 4º ano)" aria-label={`Linha ${i + 1}: ano`} value={h.ano} onChange={(e) => mudar(i, { ...h, ano: e.target.value })} />
          <Input placeholder="Código (ex.: EF04LP15)" aria-label={`Linha ${i + 1}: código`} value={h.codigo} onChange={(e) => mudar(i, { ...h, codigo: e.target.value })} />
          <Input className="col-span-2" placeholder="Componente (ex.: Língua Portuguesa)" aria-label={`Linha ${i + 1}: componente`} value={h.componente} onChange={(e) => mudar(i, { ...h, componente: e.target.value })} />
          <CampoPercentual rotulo={`Linha ${i + 1}: % de não consolidação`} placeholder="Não consolid." valor={h.naoConsolidacao} onValor={(n) => mudar(i, { ...h, naoConsolidacao: n })} />
          <CampoPercentual rotulo={`Linha ${i + 1}: até (se for faixa)`} placeholder="Até (opcional)" valor={h.ate} onValor={(n) => mudar(i, { ...h, ate: n })} />
          {linhas.length > 1 && (
            <Button type="button" variant="ghost" size="sm" className="col-span-2 justify-self-end" onClick={() => onChange({ ...rascunho, habilidades: linhas.filter((_, j) => j !== i) })}>
              <Trash2 className="mr-1 h-4 w-4" /> Remover linha
            </Button>
          )}
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...rascunho, habilidades: [...linhas, LINHA_HABILIDADE_VAZIA] })}>
        <Plus className="mr-1 h-4 w-4" /> Adicionar linha
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Seção de uma página
// ---------------------------------------------------------------------------

function SecaoDaPagina({ p, props }: { p: PaginaEdicao; props: PropsFormulario }) {
  const { rascunho, onChange, anexos, faltas, brasaoId } = props;
  const espelho = ESPELHO[p.tipo];
  const textos = espelho.textos as Record<string, string>;
  const doCadastro = faltas.filter((f) => f.pagina === p.id && ehDoCadastro(f.campo));

  return (
    <div className="space-y-4">
      {doCadastro.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          <b>No cadastro do projeto</b> (Projetos → ⋯ → Editar):
          <ul className="mt-1 list-disc pl-5">
            {doCadastro.map((f) => (
              <li key={f.campo} id={idDoCampo(f.campo)}>{f.rotulo.replace(/\s*\(no cadastro do projeto\)$/, '')}</li>
            ))}
          </ul>
        </div>
      )}

      {espelho.foto && <SeletorDeFoto pagina={p.id} rotulo={espelho.foto} rascunho={rascunho} onChange={onChange} anexos={anexos} brasaoId={brasaoId} />}

      {p.tipo === 'resultados' && (
        <div id={idDoCampo('resultados')} className="space-y-3 scroll-mt-24">
          <p className="text-xs text-muted-foreground">Copie da plataforma o % de cada aplicação que já aconteceu.</p>
          {p.aplicacoes.map((a) => {
            const chave = `s${a.numero}` as ChaveSimulado;
            const salvo = rascunho.resultados?.[chave];
            return (
              <div key={chave} id={idDoCampo(`resultados.${chave}`)} className="grid grid-cols-2 gap-2 rounded-md border p-3 scroll-mt-24">
                <Label className="col-span-2 text-[13px]">Simulado {a.numero}</Label>
                <div id={idDoCampo(`resultados.${chave}.redacao`)}>
                  <CampoPercentual rotulo={`Simulado ${a.numero}: Redação`} placeholder="Redação" valor={salvo?.redacao} onValor={(n) => onChange(comResultado(rascunho, chave, 'redacao', n))} />
                </div>
                <div id={idDoCampo(`resultados.${chave}.simulados`)}>
                  <CampoPercentual rotulo={`Simulado ${a.numero}: Simulados`} placeholder="Simulados" valor={salvo?.simulados} onValor={(n) => onChange(comResultado(rascunho, chave, 'simulados', n))} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {p.tipo === 'diagnostico' && <MapaDeHabilidades rascunho={rascunho} onChange={onChange} />}

      {Object.entries(textos).map(([campo, rotulo]) => {
        const endereco = `textos.${p.id}.${campo}`;
        const valor = rascunho.textos?.[p.id]?.[campo] ?? '';
        const mudar = (v: string) => onChange(comTexto(rascunho, p.id, campo, v));
        return (
          <Campo key={campo} endereco={endereco} rotulo={rotulo}>
            {CAMPOS_CURTOS.has(campo) ? (
              <Input value={valor} onChange={(e) => mudar(e.target.value)} />
            ) : (
              <Textarea rows={4} value={valor} onChange={(e) => mudar(e.target.value)} />
            )}
          </Campo>
        );
      })}


      {p.tipo === 'avaliacao' && (
        <div className="space-y-2">
          <Label className="text-[13px]">Relatos dos professores (até {MAX_RELATOS}; sem nome de quem escreveu)</Label>
          <ListaDeItens endereco="relatos" itens={relatosDoFormulario(rascunho)} onItens={(relatos) => onChange({ ...rascunho, relatos })} rotuloItem="Relato" maximo={MAX_RELATOS} />
        </div>
      )}

      {p.tipo === 'recomendacoes' && (
        <ListaDeItens endereco="recomendacoes" itens={recomendacoesDoFormulario(rascunho)} onItens={(recomendacoes) => onChange({ ...rascunho, recomendacoes })} rotuloItem="Recomendação" fixa maximo={4} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Painel
// ---------------------------------------------------------------------------

const hora = (d: Date) => d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function FormularioRevista(props: PropsFormulario) {
  const { edicao, faltas, aberta, onAbrir, foco, salvar, onSalvar, onDescartar, onFechar } = props;

  // Do aviso ao campo: espera a seção abrir e procura o endereço mais exato que existir.
  useEffect(() => {
    if (!foco) return;
    const t = window.setTimeout(() => {
      for (const endereco of enderecosDoCampo(foco.campo)) {
        const el = document.getElementById(idDoCampo(endereco));
        if (!el) continue;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const campo = el.matches('input, textarea') ? el : el.querySelector<HTMLElement>('input, textarea, button');
        campo?.focus({ preventScroll: true });
        break;
      }
    }, 120);
    return () => window.clearTimeout(t);
  }, [foco]);

  return (
    <aside className="flex h-full flex-col bg-white" aria-label="Preencher a revista">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div>
          <h2 className="font-semibold">Preencher a revista</h2>
          <p className="text-xs text-muted-foreground">A revista ao lado muda enquanto você digita.</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onFechar} aria-label="Fechar o preenchimento">
          <X className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto px-4">
        <Accordion type="single" collapsible value={aberta} onValueChange={onAbrir}>
          {edicao.paginas.map((p, i) => {
            const n = faltas.filter((f) => f.pagina === p.id).length;
            return (
              <AccordionItem key={p.id} value={p.id}>
                <AccordionTrigger className="text-sm hover:no-underline">
                  <span className="flex flex-1 items-center gap-2 text-left">
                    <span className="w-6 font-bold text-[#e41b2e]">{String(i + 1).padStart(2, '0')}</span>
                    {p.titulo}
                    {n > 0 ? (
                      <span className="ml-auto mr-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">{n === 1 ? 'falta 1' : `faltam ${n}`}</span>
                    ) : (
                      <span className="ml-auto mr-2 text-emerald-700" aria-label="completa"><Check className="h-4 w-4" /></span>
                    )}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-6">
                  <SecaoDaPagina p={p} props={props} />
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>

      <div className="space-y-2 border-t bg-white px-4 py-3">
        {salvar.bloqueado ? (
          <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-950">{salvar.bloqueado}</p>
        ) : salvar.erro ? (
          <p className="text-xs text-destructive">{salvar.erro}</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            {salvar.alterado
              ? 'Alterações não salvas.'
              : salvar.ultimaAlteracao
                ? `Salvo · ${hora(salvar.ultimaAlteracao.quando)}${salvar.ultimaAlteracao.quem ? ` por ${salvar.ultimaAlteracao.quem}` : ''}`
                : 'Nada preenchido ainda.'}
          </p>
        )}
        <div className="flex justify-end gap-2">
          {salvar.alterado && (
            <Button variant="outline" onClick={onDescartar} disabled={salvar.salvando}>
              Descartar
            </Button>
          )}
          <Button onClick={onSalvar} disabled={!salvar.alterado || salvar.salvando || !!salvar.bloqueado}>
            {salvar.salvando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </div>
      </div>
    </aside>
  );
}

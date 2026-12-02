'use client';

/**
 * O rascunho da revista de um projeto (`revistaRascunhos/{projetoId}`): lê, guarda a edição
 * local (a prévia mostra o que se digita, antes de salvar) e grava só o que mudou.
 *
 * Sem a regra do Firestore para `revistaRascunhos` (o administrador cola no console), a
 * leitura volta "permission-denied": a prévia continua funcionando, só o Salvar trava,
 * com o motivo escrito.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { montarAtualizacao, rascunhoDoDocumento } from '@/lib/revista/rascunho';
import type { RevistaRascunho } from '@/lib/revista/tipos';

const COLECAO = 'revistaRascunhos';

export const SEM_REGRA =
  'O rascunho ainda não pode ser salvo: falta colar no Firestore a regra de "revistaRascunhos". ' +
  'A prévia continua funcionando; o que for digitado agora se perde ao sair.';

interface Ultima {
  quando: Date;
  quem: string | null;
}

type Situacao = 'carregando' | 'pronto' | 'sem-permissao' | 'erro';

const ehSemPermissao = (e: unknown) => (e as { code?: string })?.code === 'permission-denied';

async function ler(projetoId: string): Promise<{ rascunho: RevistaRascunho; ultima: Ultima | null }> {
  const snap = await getDoc(doc(db, COLECAO, projetoId));
  const dados = snap.data();
  const quando = (dados?.atualizadoEm as Timestamp | undefined)?.toDate?.();
  return {
    rascunho: rascunhoDoDocumento(dados),
    ultima: quando ? { quando, quem: (dados?.atualizadoPor as { nome?: string } | undefined)?.nome ?? null } : null,
  };
}

export function useRascunhoDaRevista(projetoId: string | undefined, usuario: { uid: string; nome: string | null } | null) {
  const [situacao, setSituacao] = useState<Situacao>('carregando');
  const [salvo, setSalvo] = useState<RevistaRascunho>({});
  const [local, setLocal] = useState<RevistaRascunho>({});
  const [ultima, setUltima] = useState<Ultima | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  /** Muda quando o rascunho local é trocado por fora (carregar, descartar): o formulário se refaz. */
  const [versao, setVersao] = useState(0);
  const localRef = useRef(local);
  localRef.current = local;

  useEffect(() => {
    if (!projetoId) return;
    let cancelado = false;
    setSituacao('carregando');
    ler(projetoId)
      .then(({ rascunho, ultima }) => {
        if (cancelado) return;
        setSalvo(rascunho);
        setLocal(rascunho);
        setUltima(ultima);
        setVersao((v) => v + 1);
        setSituacao('pronto');
      })
      .catch((e) => {
        if (cancelado) return;
        console.error('Revista: falha ao ler o rascunho', e);
        setSituacao(ehSemPermissao(e) ? 'sem-permissao' : 'erro');
      });
    return () => {
      cancelado = true;
    };
  }, [projetoId]);

  const atualizacao = useMemo(() => montarAtualizacao(salvo, local), [salvo, local]);
  const alterado = atualizacao !== null;

  // Sair da página com alteração não salva: o navegador pergunta antes.
  useEffect(() => {
    if (!alterado) return;
    const avisar = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [alterado]);

  const salvar = useCallback(async () => {
    if (!projetoId || !atualizacao || situacao !== 'pronto') return;
    const enviado = localRef.current;
    setSalvando(true);
    setErro(null);
    try {
      await setDoc(
        doc(db, COLECAO, projetoId),
        { ...atualizacao, atualizadoEm: serverTimestamp(), atualizadoPor: { uid: usuario?.uid ?? null, nome: usuario?.nome ?? null } },
        { merge: true },
      );
      // Relê: traz também o que outra pessoa salvou em outros campos nesse meio-tempo.
      const relido = await ler(projetoId);
      setSalvo(relido.rascunho);
      setUltima(relido.ultima);
      if (localRef.current === enviado) {
        setLocal(relido.rascunho);
        setVersao((v) => v + 1);
      }
    } catch (e) {
      console.error('Revista: falha ao salvar o rascunho', e);
      if (ehSemPermissao(e)) setSituacao('sem-permissao');
      else setErro('Não foi possível salvar. Confira a internet e tente de novo — o que você digitou continua aqui.');
    } finally {
      setSalvando(false);
    }
  }, [projetoId, atualizacao, situacao, usuario]);

  const descartar = useCallback(() => {
    setLocal(salvo);
    setErro(null);
    setVersao((v) => v + 1);
  }, [salvo]);

  return {
    situacao,
    rascunho: local,
    mudar: setLocal,
    alterado,
    salvando,
    erro,
    /** Por que não dá para salvar agora (null = dá). */
    bloqueado:
      situacao === 'sem-permissao'
        ? SEM_REGRA
        : situacao === 'erro'
          ? 'Não foi possível carregar o rascunho salvo. Recarregue a página antes de preencher, para não gravar por cima.'
          : situacao === 'carregando'
            ? 'Carregando o rascunho…'
            : null,
    ultima,
    versao,
    salvar,
    descartar,
  };
}

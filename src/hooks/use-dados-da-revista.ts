'use client';

/**
 * Busca no Firestore tudo que a revista de um projeto precisa (entrada de `montarEdicao`):
 * o projeto, os anexos dele, as formações ligadas (implantações e devolutivas) e as
 * avaliações dessas formações.
 *
 * Leitura única, sem tempo real: a prévia é um retrato. "Tentar de novo" busca tudo outra vez.
 * O rascunho dos textos (`revistaRascunhos/{id}`) entra na entrega 3, junto com a regra
 * de acesso dele; até lá a prévia mostra todos os textos como "falta".
 */
import { useCallback, useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Anexo, Avaliacao, Formacao, ProjetoImplatancao } from '@/lib/types';
import { emBlocos } from '@/lib/revista/em-blocos';
import { formacoesDoProjeto } from '@/lib/revista/montar-edicao';

export interface DadosDaRevista {
  projeto: ProjetoImplatancao;
  anexos: Anexo[];
  formacoes: Formacao[];
  avaliacoes: Avaliacao[];
}

type Estado =
  | { situacao: 'carregando' }
  | { situacao: 'erro'; mensagem: string }
  | { situacao: 'pronto'; dados: DadosDaRevista };

async function buscar(projetoId: string): Promise<DadosDaRevista | null> {
  const snapProjeto = await getDoc(doc(db, 'projetos', projetoId));
  if (!snapProjeto.exists()) return null;
  const projeto = { id: snapProjeto.id, ...snapProjeto.data() } as ProjetoImplatancao;

  const idsFormacoes = formacoesDoProjeto(projeto);

  const [snapAnexos, formacoes, avaliacoes] = await Promise.all([
    getDocs(query(collection(db, 'anexos'), where('projetoId', '==', projetoId))),
    Promise.all(idsFormacoes.map((id) => getDoc(doc(db, 'formacoes', id)))).then((snaps) =>
      // Formação apagada: some da conta (a montagem trata como "sem participantes").
      snaps.filter((s) => s.exists()).map((s) => ({ id: s.id, ...s.data() }) as Formacao),
    ),
    Promise.all(
      emBlocos(idsFormacoes).map((bloco) =>
        getDocs(query(collection(db, 'avaliacoes'), where('formacaoId', 'in', bloco))),
      ),
    ).then((snaps) => snaps.flatMap((s) => s.docs.map((d) => ({ id: d.id, ...d.data() }) as Avaliacao))),
  ]);

  return {
    projeto,
    anexos: snapAnexos.docs.map((d) => ({ id: d.id, ...d.data() }) as Anexo),
    formacoes,
    avaliacoes,
  };
}

export function useDadosDaRevista(projetoId: string | undefined) {
  const [estado, setEstado] = useState<Estado>({ situacao: 'carregando' });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!projetoId) {
      setEstado({ situacao: 'erro', mensagem: 'Projeto não informado.' });
      return;
    }
    let cancelado = false;
    setEstado({ situacao: 'carregando' });
    buscar(projetoId)
      .then((dados) => {
        if (cancelado) return;
        setEstado(dados ? { situacao: 'pronto', dados } : { situacao: 'erro', mensagem: 'Projeto não encontrado.' });
      })
      .catch((erro) => {
        if (cancelado) return;
        console.error('Revista: falha ao carregar os dados do projeto', erro);
        setEstado({ situacao: 'erro', mensagem: 'Não foi possível carregar os dados do projeto.' });
      });
    return () => {
      cancelado = true;
    };
  }, [projetoId, tentativa]);

  const tentarDeNovo = useCallback(() => setTentativa((n) => n + 1), []);
  return { estado, tentarDeNovo };
}

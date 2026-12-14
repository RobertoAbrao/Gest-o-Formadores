'use client';

import { useEffect, useMemo } from 'react';
import { collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useColecaoTempoReal } from '@/hooks/use-colecao-tempo-real';
import { chamarAgenda } from '@/lib/agenda-google/cliente';
import { diaEmBrasilia } from '@/lib/agenda-google/dia';
import { eventosDoSistema } from '@/lib/agenda-google/eventos';
import type { Relatorio } from '@/lib/agenda-google/sincronizar';
import type { Formacao, ProjetoImplatancao } from '@/lib/types';

const CHAVE_LOCAL = 'agenda-google:enviado';
/** Espera a pessoa terminar de salvar antes de enviar. */
const ESPERA_MS = 8000;

/**
 * Não desenha nada. Com um administrador no sistema, envia a agenda quando uma data ou um
 * título muda (e uma vez por dia). Vive num lugar só, em vez de em cada tela que salva.
 */
export function SincronizadorAgenda() {
  const formacoes = useColecaoTempoReal<Formacao>(() => collection(db, 'formacoes'), []);
  const projetos = useColecaoTempoReal<ProjetoImplatancao>(() => collection(db, 'projetos'), []);
  const pronto = !formacoes.carregando && !projetos.carregando && !formacoes.erro && !projetos.erro;

  const assinatura = useMemo(
    () =>
      pronto
        ? `${diaEmBrasilia(new Date())}|${JSON.stringify(
            eventosDoSistema({ formacoes: formacoes.dados, projetos: projetos.dados })
          )}`
        : null,
    [pronto, formacoes.dados, projetos.dados]
  );

  useEffect(() => {
    if (!assinatura || localStorage.getItem(CHAVE_LOCAL) === assinatura) return;
    const espera = setTimeout(async () => {
      try {
        const { relatorio } = await chamarAgenda<{ relatorio?: Relatorio }>('', { method: 'POST', body: '{}' });
        // Só dá por enviado o que foi gravado por inteiro; o resto tenta de novo depois.
        if (relatorio && !relatorio.simulado && relatorio.falhas.length === 0) {
          localStorage.setItem(CHAVE_LOCAL, assinatura);
        }
      } catch (erro) {
        console.warn('Agenda do Google não atualizada:', erro);
      }
    }, ESPERA_MS);
    return () => clearTimeout(espera);
  }, [assinatura]);

  return null;
}

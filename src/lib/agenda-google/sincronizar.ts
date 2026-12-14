import { planejar } from './planejar';
import type { EventoDoSistema, EventoNaAgenda, Plano } from './tipos';

/** O que a sincronização precisa de uma agenda. A de verdade está em `google.ts`. */
export interface Agenda {
  listar(de: string, ate: string): Promise<EventoNaAgenda[]>;
  criar(evento: EventoDoSistema): Promise<void>;
  atualizar(id: string, evento: EventoDoSistema): Promise<void>;
  apagar(id: string): Promise<void>;
}

interface Resumo {
  titulo: string;
  inicio: string;
}

export interface Relatorio {
  simulado: boolean;
  criados: Resumo[];
  atualizados: Resumo[];
  apagados: Resumo[];
  deFora: Plano['deFora'];
  falhas: string[];
}

const resumo = ({ titulo, inicio }: Resumo): Resumo => ({ titulo, inicio });

/** Poucas gravações por vez, para não estourar o limite de chamadas do Google. */
const EM_PARALELO = 4;

export async function sincronizar(
  agenda: Agenda,
  desejados: EventoDoSistema[],
  janela: { hoje: string; de: string; ate: string },
  opcoes: { simular: boolean }
): Promise<Relatorio> {
  const plano = planejar(desejados, await agenda.listar(janela.de, janela.ate), janela.hoje);
  const relatorio: Relatorio = {
    simulado: opcoes.simular,
    criados: [],
    atualizados: [],
    apagados: [],
    deFora: plano.deFora,
    falhas: [],
  };

  const tarefas = [
    ...plano.criar.map((e) => ({ lista: relatorio.criados, item: resumo(e), fazer: () => agenda.criar(e) })),
    ...plano.atualizar.map(({ id, evento }) => ({
      lista: relatorio.atualizados,
      item: resumo(evento),
      fazer: () => agenda.atualizar(id, evento),
    })),
    ...plano.apagar.map((e) => ({ lista: relatorio.apagados, item: resumo(e), fazer: () => agenda.apagar(e.id) })),
  ];

  for (let i = 0; i < tarefas.length; i += EM_PARALELO) {
    await Promise.all(
      tarefas.slice(i, i + EM_PARALELO).map(async (t) => {
        try {
          if (!opcoes.simular) await t.fazer();
          t.lista.push(t.item);
        } catch (erro) {
          relatorio.falhas.push(`${t.item.titulo}: ${erro instanceof Error ? erro.message : 'erro desconhecido'}`);
        }
      })
    );
  }
  return relatorio;
}

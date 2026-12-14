/**
 * Só no servidor. Fala com o Google Agenda em nome da conta que autorizou o app
 * (variáveis `GOOGLE_AGENDA_*`, cadastradas na Vercel).
 */
import { createHash } from 'node:crypto';
import { google, type calendar_v3 } from 'googleapis';
import { diaEmBrasilia, somarDias } from './dia';
import type { Agenda } from './sincronizar';
import { ORIGEM, type EventoDoSistema, type EventoNaAgenda } from './tipos';

/**
 * Id fixo por origem: duas sincronizações ao mesmo tempo não criam o evento duas vezes.
 * O Google só aceita letras de `a` a `v` e dígitos.
 */
export const idDoEvento = (chave: string) => `gf${createHash('sha256').update(chave).digest('hex').slice(0, 40)}`;

export function corpoDoEvento(e: EventoDoSistema): calendar_v3.Schema$Event {
  return {
    summary: e.titulo,
    description: e.descricao,
    start: { date: e.inicio },
    // No Google, o fim de um evento de dia inteiro é o dia seguinte.
    end: { date: somarDias(e.fim, 1) },
    status: 'confirmed',
    // Não marca ninguém como "ocupado" nem dispara lembrete.
    transparency: 'transparent',
    reminders: { useDefault: false },
    extendedProperties: { private: { origem: ORIGEM, chave: e.chave } },
  };
}

export function eventoDoGoogle(e: calendar_v3.Schema$Event): EventoNaAgenda | null {
  const diaInteiro = !!e.start?.date;
  const inicio = e.start?.date ?? (e.start?.dateTime ? diaEmBrasilia(new Date(e.start.dateTime)) : null);
  if (!e.id || !inicio) return null;
  const fim = e.end?.date
    ? somarDias(e.end.date, -1)
    : e.end?.dateTime
      ? diaEmBrasilia(new Date(e.end.dateTime))
      : inicio;
  const marca = e.extendedProperties?.private;
  return {
    id: e.id,
    chave: marca?.origem === ORIGEM && marca.chave ? marca.chave : null,
    titulo: e.summary || '(sem título)',
    descricao: e.description || '',
    inicio,
    fim: fim < inicio ? inicio : fim,
    diaInteiro,
  };
}

const status = (erro: unknown) => (erro as { response?: { status?: number } })?.response?.status;

/** `null` quando as variáveis não estão configuradas (prévias e máquinas sem a chave). */
export function agendaDoGoogle(env: NodeJS.ProcessEnv = process.env): Agenda | null {
  const {
    GOOGLE_AGENDA_CLIENT_ID: clientId,
    GOOGLE_AGENDA_CLIENT_SECRET: clientSecret,
    GOOGLE_AGENDA_REFRESH_TOKEN: refreshToken,
    GOOGLE_AGENDA_ID: calendarId,
  } = env;
  if (!clientId || !clientSecret || !refreshToken || !calendarId) return null;

  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });
  const api = google.calendar({ version: 'v3', auth });

  return {
    async listar(de, ate) {
      const eventos: EventoNaAgenda[] = [];
      let pageToken: string | undefined;
      do {
        const { data } = await api.events.list({
          calendarId,
          timeMin: `${de}T00:00:00-03:00`,
          timeMax: `${somarDias(ate, 1)}T00:00:00-03:00`,
          singleEvents: true,
          orderBy: 'startTime',
          maxResults: 2500,
          pageToken,
        });
        for (const item of data.items ?? []) {
          const evento = eventoDoGoogle(item);
          if (evento) eventos.push(evento);
        }
        pageToken = data.nextPageToken ?? undefined;
      } while (pageToken);
      return eventos;
    },

    async criar(evento) {
      const id = idDoEvento(evento.chave);
      try {
        await api.events.insert({ calendarId, requestBody: { id, ...corpoDoEvento(evento) } });
      } catch (erro) {
        // 409: já existiu (foi apagado, ou outra sincronização chegou antes).
        if (status(erro) !== 409) throw erro;
        await api.events.update({ calendarId, eventId: id, requestBody: corpoDoEvento(evento) });
      }
    },

    async atualizar(id, evento) {
      await api.events.update({ calendarId, eventId: id, requestBody: corpoDoEvento(evento) });
    },

    async apagar(id) {
      try {
        await api.events.delete({ calendarId, eventId: id });
      } catch (erro) {
        if (status(erro) !== 404 && status(erro) !== 410) throw erro;
      }
    },
  };
}

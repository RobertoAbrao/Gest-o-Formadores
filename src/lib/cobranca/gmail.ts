/**
 * Só no servidor. Envia pelo Gmail como a conta que autorizou o envio (dev@editoralt.com.br).
 *
 * A autorização é um token separado do da Agenda (`GOOGLE_EMAIL_REFRESH_TOKEN`), com a
 * permissão `gmail.send` e nada mais: ele não lê a caixa de ninguém. Para gerar outro:
 * `node scripts/autorizar-email.mjs`.
 */
import { google } from 'googleapis';
import type { Email } from './planejar';

/** Acento em cabeçalho de email precisa desta codificação; quebra de linha abriria outro cabeçalho. */
const cabecalho = (texto: string) =>
  `=?UTF-8?B?${Buffer.from(texto.replace(/[\r\n]+/g, ' ')).toString('base64')}?=`;

/** A mensagem no formato que a API do Gmail pede (RFC 2822 em base64url). */
export function montarMensagem({ para, assunto, texto }: Email): string {
  const linhas = [
    `To: ${para.replace(/[\r\n,;]+/g, '')}`,
    `Subject: ${cabecalho(assunto)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(texto).toString('base64').replace(/.{76}/g, '$&\r\n'),
  ];
  return Buffer.from(linhas.join('\r\n')).toString('base64url');
}

/** `null` quando o envio não está configurado. */
export function enviadorDoGmail(env: NodeJS.ProcessEnv = process.env): ((email: Email) => Promise<void>) | null {
  const {
    GOOGLE_AGENDA_CLIENT_ID: clientId,
    GOOGLE_AGENDA_CLIENT_SECRET: clientSecret,
    GOOGLE_EMAIL_REFRESH_TOKEN: refreshToken,
  } = env;
  if (!clientId || !clientSecret || !refreshToken) return null;

  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });
  const api = google.gmail({ version: 'v1', auth });
  return async (email) => {
    await api.users.messages.send({ userId: 'me', requestBody: { raw: montarMensagem(email) } });
  };
}

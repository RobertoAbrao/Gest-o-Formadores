/**
 * Autoriza o envio da cobrança do checklist pela conta dev@editoralt.com.br.
 *
 *   node scripts/autorizar-email.mjs
 *
 * Abre o endereço impresso, entre com a conta dev@ e clique em Permitir. O script envia um
 * email de teste para a própria dev@ e grava GOOGLE_EMAIL_REFRESH_TOKEN no .env.local
 * (fora do git). O token não aparece na tela. Depois, cadastre-o na Vercel (produção).
 */
import { appendFileSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { google } from 'googleapis';

const CONTA = 'dev@editoralt.com.br';
const PORTA = 8765;

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^["']|["']$/g, '')])
);

const auth = new google.auth.OAuth2(
  env.GOOGLE_AGENDA_CLIENT_ID,
  env.GOOGLE_AGENDA_CLIENT_SECRET,
  `http://localhost:${PORTA}`
);
const estado = randomBytes(16).toString('hex');

async function concluir(codigo) {
  const { tokens } = await auth.getToken(codigo);
  const { email } = JSON.parse(Buffer.from(tokens.id_token.split('.')[1], 'base64url').toString());
  if (email !== CONTA) throw new Error(`Você entrou com ${email}. Entre com ${CONTA}.`);
  if (!tokens.refresh_token || !tokens.scope.includes('gmail.send')) {
    throw new Error('A permissão de enviar email não foi concedida.');
  }
  auth.setCredentials(tokens);
  appendFileSync('.env.local', `\nGOOGLE_EMAIL_REFRESH_TOKEN=${tokens.refresh_token}\n`);

  const texto = 'Teste da cobrança do checklist: o envio pelo Gestão Pedagógica está autorizado.';
  const bruto = [
    `To: ${CONTA}`,
    'Subject: Teste do aviso de checklist',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(texto).toString('base64'),
  ].join('\r\n');
  await google.gmail({ version: 'v1', auth }).users.messages.send({
    userId: 'me',
    requestBody: { raw: Buffer.from(bruto).toString('base64url') },
  });
}

const servidor = createServer(async (req, res) => {
  const pedido = new URL(req.url, `http://localhost:${PORTA}`);
  if (!pedido.searchParams.has('code') && !pedido.searchParams.has('error')) return res.writeHead(404).end();
  let mensagem = 'Pronto. Pode fechar esta aba.';
  let falhou = false;
  try {
    if (pedido.searchParams.get('state') !== estado) throw new Error('Resposta de outra tentativa. Rode o script de novo.');
    if (pedido.searchParams.has('error')) throw new Error(`O Google recusou: ${pedido.searchParams.get('error')}`);
    await concluir(pedido.searchParams.get('code'));
    console.log(`Autorizado. Email de teste enviado para ${CONTA}.`);
  } catch (erro) {
    falhou = true;
    mensagem = `Não deu certo: ${erro.message}`;
    console.error(mensagem);
  }
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }).end(mensagem);
  servidor.close(() => process.exit(falhou ? 1 : 0));
});

servidor.listen(PORTA, 'localhost', () => {
  console.log('Abra este endereço e entre com ' + CONTA + ':\n');
  console.log(
    auth.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      login_hint: CONTA,
      state: estado,
      scope: ['openid', 'email', 'https://www.googleapis.com/auth/gmail.send'],
    })
  );
});

/**
 * 14/12/2026: na primeira execução em produção a cobrança parou em `Unexpected token 'e',
 * "ewogICJ0eX"... is not valid JSON`. A `FIREBASE_SERVICE_ACCOUNT` cadastrada na Vercel está
 * em base64, não em JSON puro como o manual antigo dizia. Nenhum teste lia a variável.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerChaveDeServico } from './chave';

const chave = { type: 'service_account', client_email: 'exemplo@exemplo.iam.gserviceaccount.com' };

test('chave do banco: aceita o JSON puro e o JSON em base64', () => {
  const puro = JSON.stringify(chave, null, 2);
  assert.deepEqual(lerChaveDeServico(puro), chave);
  assert.deepEqual(lerChaveDeServico(Buffer.from(puro).toString('base64')), chave);
  assert.deepEqual(lerChaveDeServico(`${Buffer.from(puro).toString('base64')}\n`), chave);
});

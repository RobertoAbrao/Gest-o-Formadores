/**
 * Só no servidor. Lê o Firestore pela API REST com o token de quem está logado, então
 * valem as mesmas regras de segurança da tela — sem chave de administrador do banco.
 */
import { diaEmBrasilia, meioDia } from './dia';

const BASE = 'https://firestore.googleapis.com/v1/projects/editora-lt-65cd6/databases/(default)/documents';

export class ErroDeAcesso extends Error {
  constructor(public status: number, mensagem: string) {
    super(mensagem);
  }
}

type Valor = Record<string, unknown>;

export function decodificar(valor: Valor): unknown {
  if ('stringValue' in valor) return valor.stringValue;
  if ('integerValue' in valor) return Number(valor.integerValue);
  if ('doubleValue' in valor) return valor.doubleValue;
  if ('booleanValue' in valor) return valor.booleanValue;
  if ('timestampValue' in valor) {
    const dia = diaEmBrasilia(new Date(valor.timestampValue as string));
    return { toDate: () => meioDia(dia) };
  }
  if ('mapValue' in valor) return decodificarCampos((valor.mapValue as { fields?: Record<string, Valor> }).fields);
  if ('arrayValue' in valor) return ((valor.arrayValue as { values?: Valor[] }).values ?? []).map(decodificar);
  return null;
}

export const decodificarCampos = (campos: Record<string, Valor> = {}) =>
  Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, decodificar(v)]));

async function pedir(url: string, token: string, buscar: typeof fetch) {
  const resposta = await buscar(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (resposta.status === 401) throw new ErroDeAcesso(401, 'Sessão inválida ou expirada.');
  if (resposta.status === 403) throw new ErroDeAcesso(403, 'Sem permissão para ler esses dados.');
  if (!resposta.ok) throw new ErroDeAcesso(502, `O banco respondeu ${resposta.status}.`);
  return resposta.json();
}

/** Uma coleção inteira, só com os campos pedidos. */
export async function lerColecao<T>(
  nome: string,
  campos: string[],
  token: string,
  buscar: typeof fetch = fetch
): Promise<T[]> {
  const itens: T[] = [];
  let pagina: string | undefined;
  do {
    const parametros = new URLSearchParams({ pageSize: '300' });
    for (const campo of campos) parametros.append('mask.fieldPaths', campo);
    if (pagina) parametros.set('pageToken', pagina);
    const dados = await pedir(`${BASE}/${nome}?${parametros}`, token, buscar);
    for (const doc of dados.documents ?? []) {
      itens.push({ id: String(doc.name).split('/').pop(), ...decodificarCampos(doc.fields) } as T);
    }
    pagina = dados.nextPageToken;
  } while (pagina);
  return itens;
}

/**
 * Recusa quem não é administrador. O uid sai do token sem conferir a assinatura aqui: quem
 * confere é o Firestore, na leitura logo abaixo, que recusa token forjado.
 */
export async function exigirAdministrador(autorizacao: string | null, buscar: typeof fetch = fetch): Promise<string> {
  const token = autorizacao?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new ErroDeAcesso(401, 'Faça login para usar a agenda.');

  let uid: unknown;
  try {
    uid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).user_id;
  } catch {
    uid = null;
  }
  if (typeof uid !== 'string' || !/^[\w-]+$/.test(uid)) throw new ErroDeAcesso(401, 'Sessão inválida.');

  const doc = await pedir(`${BASE}/usuarios/${uid}`, token, buscar);
  if (decodificarCampos(doc.fields).perfil !== 'administrador') {
    throw new ErroDeAcesso(403, 'Só administradores usam a agenda.');
  }
  return token;
}

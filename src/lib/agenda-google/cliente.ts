/** Só no navegador: chama `/api/agenda` com o token do usuário logado. */
import { auth } from '@/lib/firebase';

export async function chamarAgenda<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  const resposta = await fetch(`/api/agenda${caminho}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(dados.erro || `Erro ${resposta.status}`);
  return dados as T;
}

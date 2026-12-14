/** O conteúdo de `FIREBASE_SERVICE_ACCOUNT` como objeto. Na Vercel ele está em base64. */
export function lerChaveDeServico(valor: string): Record<string, string> {
  const texto = valor.trim();
  return JSON.parse(texto.startsWith('{') ? texto : Buffer.from(texto, 'base64').toString('utf8'));
}

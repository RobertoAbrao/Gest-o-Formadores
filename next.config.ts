import type {NextConfig} from 'next';
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants';
import {version} from './package.json';

const commit = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || 'local').slice(0, 7);

const nextConfig: NextConfig = {
  env: {VERSAO: `${version}+${commit}`},
  /* config options here */
  // Erro de tipo derruba o build (desde 25/11/2026). Antes era ignorado, e foi assim que
  // a linha do tempo passou meses lendo um campo que não existe mais (`dataImplantacao`).
  // O lint roda no CI (npm run lint), não aqui.
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      }
    ],
  },
};

// Páginas `page.dev.tsx` só existem no servidor de desenvolvimento (`next dev`): o build de
// produção nem as enxerga, então a rota não existe lá (404 de verdade). Usado por /dev/revista,
// a revista com dados fictícios para conferir o visual. Antes era `notFound()` dentro da
// página, e a produção respondia HTTP 200 com o texto "not found" (fumaça do CI, 02/12/2026).
const EXTENSOES = ['tsx', 'ts', 'jsx', 'js'];

export default function configuracao(fase: string): NextConfig {
  return {
    ...nextConfig,
    pageExtensions: fase === PHASE_DEVELOPMENT_SERVER ? ['dev.tsx', ...EXTENSOES] : EXTENSOES,
  };
}

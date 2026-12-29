import type { NextConfig } from 'next';
// the package is ESM, so Node loads this file and needs the .ts extension
import { defaultLocale } from './src/i18n/config.ts';
import { apiUrl } from './src/lib/api-url.ts';

const nextConfig: NextConfig = {
  // `next dev` would otherwise write an AGENTS.md file into this folder. The startup line
  // "⨯ agentUpgrade" only says that this is switched off.
  agentRules: false,
  experimental: { agentUpgrade: false },

  async redirects() {
    return [
      { source: '/', destination: `/${defaultLocale}`, permanent: false },
    ];
  },

  async rewrites() {
    return {
      // beforeFiles, not fallback: a fallback rewrite runs after the pages, so a page under
      // app/[lang] would answer /api/bookings itself (docs/adr/0001)
      beforeFiles: [{ source: '/api/:path*', destination: `${apiUrl}/:path*` }],
    };
  },
};

export default nextConfig;

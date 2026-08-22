import { readFile, writeFile } from 'node:fs/promises';
import { site } from '../src/config/site.mjs';

/** @type {{ actions: Array<{ cohort: string, paths?: string[] }> }} */
const legacyManifest = JSON.parse(
  await readFile(new URL('../evidence/legacy-url-actions.json', import.meta.url), 'utf8'),
);
const legacyTechnicalArticlePaths = legacyManifest.actions.find(
  (action) => action.cohort === '2003-2004-technical-articles',
)?.paths ?? [];

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'; base-uri 'self'; connect-src 'self'; font-src 'self' data:; form-action 'none'; frame-ancestors 'none'; frame-src 'none'; img-src 'self' data:; manifest-src 'self'; media-src 'none'; object-src 'none'; script-src 'self' 'unsafe-inline'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; upgrade-insecure-requests",
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(), payment=(), usb=()' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
];

const headers = [
  {
    source: '/api/(.*)',
    headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
  },
  {
    source: '/(.*)',
    headers: [
      ...securityHeaders,
      ...(site.indexing.enabled
        ? []
        : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
    ],
  },
];

const config = {
  framework: 'astro',
  cleanUrls: false,
  trailingSlash: true,
  headers,
  redirects: [
    {
      source: '/:path*',
      has: [{ type: 'host', value: 'www.sabalsoftware.com' }],
      destination: 'https://sabalsoftware.com/:path*',
      permanent: true,
    },
  ],
  rewrites: [
    ...legacyTechnicalArticlePaths.map((source) => ({ source, destination: '/api/not-found/' })),
    { source: '/2015/04/:path(.+)', destination: '/api/gone/' },
    { source: '/apprendre-le-developpement-de-jeux-videos/:path(.+)', destination: '/api/gone/' },
    { source: '/downloads/:path*', destination: '/api/gone/' },
    { source: '/download/:path*', destination: '/api/gone/' },
    { source: '/inquiry.php', destination: '/api/gone/' },
    { source: '/contact.php', destination: '/api/gone/' },
  ],
};

await writeFile(new URL('../vercel.json', import.meta.url), `${JSON.stringify(config, null, 2)}\n`, 'utf8');

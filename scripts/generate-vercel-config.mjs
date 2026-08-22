import { readFile, writeFile } from 'node:fs/promises';
import { site } from '../src/config/site.mjs';

/** @type {{ actions: Array<{ cohort: string, paths?: string[] }> }} */
const legacyManifest = JSON.parse(
  await readFile(new URL('../evidence/legacy-url-actions.json', import.meta.url), 'utf8'),
);
const legacyTechnicalArticlePaths = legacyManifest.actions.find(
  (action) => action.cohort === '2003-2004-technical-articles',
)?.paths ?? [];

const headers = [
  {
    source: '/api/(.*)',
    headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
  },
  ...(site.indexing.enabled
    ? []
    : [
        {
          source: '/(.*)',
          headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
        },
      ]),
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
    { source: '/contact.php', destination: '/api/gone/' }
  ],
};

await writeFile(new URL('../vercel.json', import.meta.url), `${JSON.stringify(config, null, 2)}\n`, 'utf8');

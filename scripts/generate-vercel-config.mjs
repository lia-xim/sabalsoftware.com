import { writeFile } from 'node:fs/promises';
import { site } from '../src/config/site.mjs';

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
  rewrites: [
    { source: '/2015/04/:path*', destination: '/api/gone' },
    { source: '/apprendre-le-developpement-de-jeux-videos/:path*', destination: '/api/gone' },
    { source: '/downloads/:path*', destination: '/api/gone' },
    { source: '/download/:path*', destination: '/api/gone' },
    { source: '/inquiry.php', destination: '/api/gone' },
    { source: '/contact.php', destination: '/api/gone' }
  ],
};

await writeFile(new URL('../vercel.json', import.meta.url), `${JSON.stringify(config, null, 2)}\n`, 'utf8');

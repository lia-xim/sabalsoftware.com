import type { APIRoute } from 'astro';
import { site } from '../config/site.mjs';

export const GET: APIRoute = () => {
  const lines = ['User-agent: *', site.indexing.enabled ? 'Allow: /' : 'Disallow: /'];
  if (site.indexing.enabled) lines.push('', `Sitemap: ${site.canonicalOrigin}/sitemap-index.xml`);
  lines.push('');
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};

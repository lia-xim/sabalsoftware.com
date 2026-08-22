import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { routes } from '../src/config/routes.mjs';
import { site } from '../src/config/site.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(root, 'dist');

/** @param {(typeof routes)[number]} route */
function outputPath(route) {
  return route.path === '/' ? resolve(dist, 'index.html') : resolve(dist, route.path.slice(1), 'index.html');
}

test('every declared route exists with one canonical and the correct robots state', async () => {
  for (const route of routes) {
    const html = await readFile(outputPath(route), 'utf8');
    const canonicals = html.match(/<link rel="canonical"/g) ?? [];
    assert.equal(canonicals.length, 1, `${route.path} canonical count`);
    assert.match(html, new RegExp(`<link rel="canonical" href="${site.canonicalOrigin.replaceAll('.', '\\.')}.*`));
    if (!site.indexing.enabled || !route.indexable) assert.match(html, /<meta name="robots" content="noindex,nofollow"/);
  }
});

test('robots references the generated sitemap and follows the launch state', async () => {
  const robots = await readFile(resolve(dist, 'robots.txt'), 'utf8');
  assert.match(robots, /Sitemap: https:\/\/sabalsoftware\.com\/sitemap-index\.xml/);
  assert.match(robots, site.indexing.enabled ? /Allow: \// : /Disallow: \//);
});

test('official sitemap output contains only allowed canonical routes', async () => {
  const files = await readdir(dist);
  const sitemapFiles = files.filter((file) => /^sitemap.*\.xml$/.test(file));
  assert.ok(sitemapFiles.length > 0, 'sitemap integration emitted XML');
  const xml = (await Promise.all(sitemapFiles.map((file) => readFile(resolve(dist, file), 'utf8')))).join('\n');
  assert.doesNotMatch(xml, /\/404\//);
  assert.doesNotMatch(xml, /\/imprint\//);
  assert.doesNotMatch(xml, /\/privacy\//);
  for (const route of routes.filter((candidate) => candidate.indexable)) {
    assert.ok(xml.includes(`<loc>${site.canonicalOrigin}${route.path}</loc>`), `missing sitemap route ${route.path}`);
  }
});

test('build evidence and custom 404 exist', async () => {
  await access(resolve(dist, 'build-evidence.json'));
  await access(resolve(dist, '404.html'));
});

test('internal absolute-path links resolve to routes or build assets', async () => {
  const allowed = new Set(routes.map((route) => route.path));
  allowed.add('/build-evidence.json');
  for (const route of routes) {
    const html = await readFile(outputPath(route), 'utf8');
    for (const [, href] of html.matchAll(/href="(\/[^"#?]*)/g)) {
      if (href.startsWith('/_astro/') || href === '/brand-symbol.png') continue;
      assert.ok(allowed.has(href), `${route.path} links to undeclared ${href}`);
    }
  }
});
test('Vercel contract redirects www to the canonical apex and keeps the launch header gate', async () => {
  /** @type {{ redirects: { source: string, has: { type: string, value: string }[], destination: string, permanent: boolean }[], rewrites: { source: string, destination: string }[], headers: { source: string, headers: { key: string, value: string }[] }[] }} */
  const config = JSON.parse(await readFile(resolve(root, 'vercel.json'), 'utf8'));
  assert.deepEqual(config.redirects, [
    {
      source: '/:path*',
      has: [{ type: 'host', value: 'www.sabalsoftware.com' }],
      destination: 'https://sabalsoftware.com/:path*',
      permanent: true,
    },
  ]);
  assert.equal(config.headers.some((entry) => entry.source === '/(.*)' && entry.headers.some((header) => header.key === 'X-Robots-Tag' && header.value === 'noindex, nofollow')), true);
  /** @type {{ actions: Array<{ cohort: string, paths?: string[] }> }} */
  const legacyManifest = JSON.parse(await readFile(resolve(root, 'evidence', 'legacy-url-actions.json'), 'utf8'));
  const legacyTechnicalArticlePaths = legacyManifest.actions.find((action) => action.cohort === '2003-2004-technical-articles')?.paths ?? [];
  for (const source of legacyTechnicalArticlePaths) {
    assert.deepEqual(config.rewrites.find((entry) => entry.source === source), { source, destination: '/api/not-found/' });
  }
  assert.equal(config.rewrites.some((entry) => entry.source === '/2015/04/:path(.+)' && entry.destination === '/api/gone/'), true);
  assert.equal(config.rewrites.some((entry) => entry.source === '/apprendre-le-developpement-de-jeux-videos/:path(.+)' && entry.destination === '/api/gone/'), true);
});

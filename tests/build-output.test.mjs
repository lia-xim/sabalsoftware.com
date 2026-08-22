import assert from 'node:assert/strict';
import { access, readFile, readdir, stat } from 'node:fs/promises';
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

test('robots and sitemap publication follow the central launch state', async () => {
  const robots = await readFile(resolve(dist, 'robots.txt'), 'utf8');
  assert.match(robots, site.indexing.enabled ? /Allow: \// : /Disallow: \//);
  if (site.indexing.enabled) {
    assert.match(robots, /Sitemap: https:\/\/sabalsoftware\.com\/sitemap-index\.xml/);
  } else {
    assert.doesNotMatch(robots, /Sitemap:/);
  }
});

test('official sitemap exists only for launch and contains only allowed canonical routes', async () => {
  const files = await readdir(dist);
  const sitemapFiles = files.filter((file) => /^sitemap.*\.xml$/.test(file));
  if (!site.indexing.enabled) {
    assert.deepEqual(sitemapFiles, [], 'preview builds must not publish noindex URLs in a sitemap');
    return;
  }

  assert.ok(sitemapFiles.length > 0, 'sitemap integration emitted XML');
  const xml = (await Promise.all(sitemapFiles.map((file) => readFile(resolve(dist, file), 'utf8')))).join('\n');
  assert.doesNotMatch(xml, /\/404\//);
  assert.doesNotMatch(xml, /\/imprint\//);
  assert.doesNotMatch(xml, /\/privacy\//);
  for (const route of routes.filter((candidate) => candidate.indexable)) {
    assert.ok(xml.includes(`<loc>${site.canonicalOrigin}${route.path}</loc>`), `missing sitemap route ${route.path}`);
  }
});

test('brand symbol is bounded for its 28px rendered size', async () => {
  const asset = resolve(root, 'public', 'brand-symbol.png');
  const png = await readFile(asset);
  const metadata = await stat(asset);
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.equal(png.readUInt32BE(16), 128);
  assert.equal(png.readUInt32BE(20), 128);
  assert.ok(metadata.size <= 16 * 1024, `brand symbol is ${metadata.size} bytes`);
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
  const globalHeaders = config.headers.find((entry) => entry.source === '/(.*)')?.headers ?? [];
  const headerMap = new Map(globalHeaders.map((header) => [header.key, header.value]));
  assert.equal(headerMap.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.equal(headerMap.get('Cross-Origin-Opener-Policy'), 'same-origin');
  assert.equal(headerMap.get('Permissions-Policy'), 'camera=(), geolocation=(), microphone=(), payment=(), usb=()');
  assert.equal(headerMap.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.equal(headerMap.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(headerMap.get('X-Frame-Options'), 'DENY');
  assert.match(headerMap.get('Content-Security-Policy') ?? '', /frame-ancestors 'none'/);
  assert.match(headerMap.get('Content-Security-Policy') ?? '', /font-src 'self' data:/);
  assert.match(headerMap.get('Content-Security-Policy') ?? '', /script-src-attr 'none'/);
  /** @type {{ actions: Array<{ cohort: string, paths?: string[] }> }} */
  const legacyManifest = JSON.parse(await readFile(resolve(root, 'evidence', 'legacy-url-actions.json'), 'utf8'));
  const legacyTechnicalArticlePaths = legacyManifest.actions.find((action) => action.cohort === '2003-2004-technical-articles')?.paths ?? [];
  for (const source of legacyTechnicalArticlePaths) {
    assert.deepEqual(config.rewrites.find((entry) => entry.source === source), { source, destination: '/api/not-found/' });
  }
  assert.equal(config.rewrites.some((entry) => entry.source === '/2015/04/:path(.+)' && entry.destination === '/api/gone/'), true);
  assert.equal(config.rewrites.some((entry) => entry.source === '/apprendre-le-developpement-de-jeux-videos/:path(.+)' && entry.destination === '/api/gone/'), true);
});

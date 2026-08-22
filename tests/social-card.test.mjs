import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { routes } from '../src/config/routes.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

test('social card is a bounded 1200 by 630 PNG', async () => {
  const path = resolve(root, 'public', 'social-card.png');
  const png = await readFile(path);
  const metadata = await stat(path);
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.ok(metadata.size <= 200 * 1024, 'social card is ' + metadata.size + ' bytes');
});

test('built pages have unique titles, descriptions and large-image metadata', async () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const route of routes) {
    const path = route.path === '/' ? 'index.html' : route.path.slice(1) + 'index.html';
    const html = await readFile(resolve(root, 'dist', path), 'utf8');
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(title, route.path + ' is missing a title');
    assert.ok(description, route.path + ' is missing a description');
    assert.equal(titles.has(title), false, route.path + ' duplicates a title');
    assert.equal(descriptions.has(description), false, route.path + ' duplicates a description');
    titles.add(title);
    descriptions.add(description);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image"/);
    assert.match(html, /<meta property="og:image:width" content="1200"/);
    assert.match(html, /<meta property="og:image:height" content="630"/);
  }
});

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { routes } from '../src/config/routes.mjs';
import { site } from '../src/config/site.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

/** @param {string} path */
async function text(path) {
  return readFile(resolve(root, path), 'utf8');
}

test('route registry contains the required public pages', () => {
  assert.deepEqual(
    routes.map((route) => route.path),
    ['/', '/labs/', '/notes/build-001/', '/recovery/', '/projects/hypersrc/', '/method/', '/history/', '/rights/', '/imprint/', '/privacy/'],
  );
});

test('indexing gate cannot be open without a named reviewer', () => {
  assert.equal(site.indexing.enabled, false);
  assert.equal(site.review.embeddedLinuxReviewer, null);
});

test('forbidden claims and copied identities are absent', async () => {
  const files = [
    'src/pages/index.astro',
    'src/pages/history.astro',
    'src/pages/rights.astro',
    'src/pages/notes/build-001.astro',
    'src/pages/labs.astro',
    'src/pages/recovery.astro',
    'src/pages/projects/hypersrc.astro',
  ];
  const content = (await Promise.all(files.map(text))).join('\n').toLowerCase();
  for (const phrase of ['our former customers', 'official successor', 'formerly sabal software', 'contextter customer', 'crawl foundry customer']) {
    assert.equal(content.includes(phrase), false, `forbidden phrase: ${phrase}`);
  }
});

test('legacy URL manifest has no homepage catch-all redirect', async () => {
  const manifest = JSON.parse(await text('evidence/legacy-url-actions.json'));
  /** @type {{ action: string }[]} */
  const actions = manifest.actions;
  assert.equal(manifest.rules.catchAllHomepageRedirect, false);
  assert.equal(actions.some((action) => action.action === '410'), true);
  assert.equal(actions.some((action) => action.action === '404'), true);
});

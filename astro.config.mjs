import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { routes } from './src/config/routes.mjs';
import { site } from './src/config/site.mjs';

const sitemapPaths = new Set(routes.filter((route) => route.indexable).map((route) => route.path));

export default defineConfig({
  site: site.canonicalOrigin,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  integrations: site.indexing.enabled
    ? [sitemap({ filter: (page) => sitemapPaths.has(new URL(page).pathname) })]
    : [],
});

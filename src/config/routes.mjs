export const routes = Object.freeze([
  { path: '/', label: 'Home', nav: false, indexable: true, priority: 1, changefreq: 'monthly' },
  { path: '/notes/build-001/', label: 'Notes', nav: true, indexable: true, priority: 0.9, changefreq: 'monthly' },
  { path: '/method/', label: 'Method', nav: true, indexable: true, priority: 0.8, changefreq: 'monthly' },
  { path: '/history/', label: 'History', nav: true, indexable: true, priority: 0.7, changefreq: 'yearly' },
  { path: '/rights/', label: 'Rights', nav: true, indexable: true, priority: 0.6, changefreq: 'yearly' },
  { path: '/imprint/', label: 'Imprint', nav: false, indexable: false, priority: 0.1, changefreq: 'yearly' },
  { path: '/privacy/', label: 'Privacy', nav: false, indexable: false, priority: 0.1, changefreq: 'yearly' },
]);

export const navRoutes = routes.filter((route) => route.nav);
export const indexableRoutes = routes.filter((route) => route.indexable);

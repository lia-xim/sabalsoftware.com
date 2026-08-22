export const routes = Object.freeze([
  { path: '/', label: 'Home', nav: false, indexable: true, role: 'topic-hub', job: 'Understand the lab, its evidence boundary and the best next route.', priority: 1, changefreq: 'monthly' },
  { path: '/labs/', label: 'Labs', nav: true, indexable: true, role: 'proof-hub', job: 'Find completed lab records and see what each result does and does not establish.', priority: 0.9, changefreq: 'monthly' },
  { path: '/notes/build-001/', label: 'Build 001', nav: false, indexable: true, role: 'engineering-note', job: 'Inspect the method, measurements and limits of the first static-site build record.', priority: 0.8, changefreq: 'monthly' },
  { path: '/recovery/', label: 'Recovery', nav: true, indexable: true, role: 'decision-register', job: 'Check why known legacy URL cohorts return 404 or 410 and what would be required to restore one.', priority: 0.8, changefreq: 'monthly' },
  { path: '/projects/hypersrc/', label: 'Hypersrc', nav: false, indexable: true, role: 'provenance-record', job: 'Verify what independent historical sources establish about hypersrc without downloading unreviewed software.', priority: 0.7, changefreq: 'yearly' },
  { path: '/method/', label: 'Method', nav: true, indexable: true, role: 'method-reference', job: 'Evaluate how observations, sources, reruns, review and uncertainty are separated.', priority: 0.8, changefreq: 'monthly' },
  { path: '/history/', label: 'History', nav: true, indexable: true, role: 'ownership-history', job: 'Distinguish the former publisher, later domain cohorts and the independent 2026 project.', priority: 0.7, changefreq: 'yearly' },
  { path: '/rights/', label: 'Rights', nav: false, indexable: true, role: 'rights-contact', job: 'Report a rights, attribution or factual issue and understand the correction process.', priority: 0.6, changefreq: 'yearly' },
  { path: '/imprint/', label: 'Imprint', nav: false, indexable: false, role: 'legal-identity', job: 'Identify the legally responsible operator and contact details.', priority: 0.1, changefreq: 'yearly' },
  { path: '/privacy/', label: 'Privacy', nav: false, indexable: false, role: 'privacy-notice', job: 'Understand what data the static site and its hosting process.', priority: 0.1, changefreq: 'yearly' },
]);

export const navRoutes = routes.filter((route) => route.nav);
export const indexableRoutes = routes.filter((route) => route.indexable);

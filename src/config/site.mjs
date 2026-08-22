const rawSite = {
  name: 'Sabal Software',
  canonicalOrigin: 'https://sabalsoftware.com',
  language: 'en',
  locale: 'en_US',
  owner: {
    name: 'Matthias Ramahi',
    addressLines: ['Kempener Straße 44', '40699 Erkrath', 'Germany'],
    email: 'info@matthiasramahi.de',
  },
  disclosure: {
    relaunched: '2026-08-22',
    statement:
      'Independent new ownership. This site is not the former Sabal Software company or its legal, product, customer, author, or support successor.',
  },
  analytics: {
    enabled: false,
    provider: null,
  },
  indexing: {
    enabled: false,
    reason:
      'Launch hold: former-company/name clearance and a named qualified Embedded-Linux reviewer remain unproven.',
  },
  review: {
    embeddedLinuxReviewer: null,
    scope: 'No historical Linux instructions or binaries are published.',
  },
};

/** @param {typeof rawSite} value */
function assertSiteConfig(value) {
  if (!value.canonicalOrigin.startsWith('https://')) throw new Error('Canonical origin must use HTTPS.');
  if (!value.owner.name || !value.owner.email) throw new Error('Owner name and email are required.');
  if (value.indexing.enabled && !value.review.embeddedLinuxReviewer) {
    throw new Error('Indexing cannot be enabled without a named Embedded-Linux reviewer.');
  }
  if (value.analytics.enabled && !value.analytics.provider) {
    throw new Error('An enabled analytics integration needs a named provider.');
  }
  return Object.freeze(value);
}

export const site = assertSiteConfig(rawSite);
export default site;

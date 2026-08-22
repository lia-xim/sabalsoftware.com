# sabalsoftware.com

A new, independent engineering publication about Embedded Linux and reproducible software practice. The repository contains the first public specimen: an Astro production build that records its source and output digests.

This project is under new ownership. It is not the former Sabal Software company or its legal, product, customer, author, archive, or support successor. No former logo, customer claim, author profile, binary, or historical technical instruction is included.

## Current launch state

The site is intentionally public but not indexable. A central gate keeps meta robots, `robots.txt`, and Vercel `X-Robots-Tag` headers aligned until former-company/name clearance and a named qualified Embedded-Linux review are documented. The official Astro sitemap is generated from the central route registry and lists only canonical public-content routes.

## Reproduce the build

```sh
npm ci
npm run qa
```

`npm run qa` runs Astro's strict type check, generates the Vercel routing contract, creates a static production bundle, emits `dist/build-evidence.json`, and executes route/canonical/robots/sitemap/link/claim tests.

To test an already running build in Chromium:

```sh
QA_BASE_URL=http://127.0.0.1:4321 QA_ARTIFACTS_DIR=/tmp/sabal-qa npm run qa:browser
```

The browser runner checks every public route at 1440×1000 and 430×932, runs axe, detects horizontal overflow and console errors, validates the deliberate 404, follows the primary CTA, and opens the mobile navigation.

## Evidence and boundaries

- `evidence/build-001.json` is the committed first measurement.
- `evidence/rights-and-sources.json` records historical and rights evidence.
- `evidence/legacy-url-actions.json` records explicit 404/410 decisions.
- `/build-evidence.json` is regenerated from each production build.

The first note is a web-build reproducibility test. It does not test a Linux kernel, embedded board, driver, board-support package, historical command, or former Sabal Software artifact.

## Operator and corrections

Operated by Matthias Ramahi, Erkrath, Germany. Rights, attribution, or factual corrections can be sent to `info@matthiasramahi.de`. See `/rights/`, `/imprint/`, and `/privacy/` for the published details.

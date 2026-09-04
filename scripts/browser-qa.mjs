import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import process from 'node:process';
import { routes as declaredRoutes } from '../src/config/routes.mjs';

const baseUrl = process.env.QA_BASE_URL ?? 'http://127.0.0.1:4321';
const artifactsDirectory = resolve(process.env.QA_ARTIFACTS_DIR ?? 'qa-artifacts');
await mkdir(artifactsDirectory, { recursive: true });
const routes = [...declaredRoutes.map((route) => route.path), '/does-not-exist/'];
const browser = await chromium.launch();
const evidence = [];
/** @type {{ viewport: string, action: string, pathname: string, heading: string | null, passed: boolean }[]} */
const interactions = [];

for (const viewport of [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 430, height: 932 },
]) {
  const context = await browser.newContext({ viewport });
  for (const route of routes) {
    const page = await context.newPage();
    /** @type {string[]} */
    const consoleErrors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    const response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    const axe = await new AxeBuilder({ page }).analyze();
    evidence.push({ viewport: viewport.name, route, status: response?.status(), consoleErrors, overflow, axeViolations: axe.violations.map((item) => item.id) });
    if (route === '/') {
      await page.screenshot({ path: resolve(artifactsDirectory, `home-${viewport.name}.png`), fullPage: false });
      if (viewport.name === 'desktop') {
        const currentWork = page.locator('.publish-section h2');
        interactions.push({
          viewport: viewport.name,
          action: 'Operational work section',
          pathname: new URL(page.url()).pathname,
          heading: await currentWork.textContent(),
          passed: (await currentWork.textContent())?.trim() === 'Current work',
        });
        await page.keyboard.press('Tab');
        const skipLink = page.locator('.skip-link');
        const skipVisible = await skipLink.isVisible();
        await page.keyboard.press('Enter');
        interactions.push({
          viewport: viewport.name,
          action: 'Keyboard skip link',
          pathname: new URL(page.url()).pathname,
          heading: await skipLink.textContent(),
          passed: skipVisible && new URL(page.url()).hash === '#main-content',
        });
        await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });

        await page.locator('a.button[href="/notes/build-001/"]').click();
        await page.waitForURL('**/notes/build-001/');
        const pathname = new URL(page.url()).pathname;
        const heading = await page.locator('#main-content h1').textContent();
        interactions.push({
          viewport: viewport.name,
          action: 'Primary build-note CTA',
          pathname,
          heading,
          passed: pathname === '/notes/build-001/' && heading?.includes('Build 001') === true,
        });
      } else {
        const mobileProof = page.locator('.mobile-proof-ledger');
        interactions.push({
          viewport: viewport.name,
          action: 'Mobile proof ledger',
          pathname: new URL(page.url()).pathname,
          heading: await mobileProof.textContent(),
          passed: await mobileProof.isVisible() && (await mobileProof.textContent())?.includes('Preview / noindex') === true,
        });
        await page.locator('.mobile-nav summary').focus();
        await page.keyboard.press('Enter');
        const methodLink = page.locator('.mobile-nav nav a[href="/method/"]');
        const menuVisible = await methodLink.isVisible();
        await page.screenshot({ path: resolve(artifactsDirectory, 'home-mobile-menu.png'), fullPage: false });
        interactions.push({
          viewport: viewport.name,
          action: 'Open mobile navigation',
          pathname: new URL(page.url()).pathname,
          heading: await methodLink.textContent(),
          passed: menuVisible,
        });
      }
    }
    if (route === '/notes/build-001/' && viewport.name === 'desktop') {
      const methodLink = page.locator('.article-toc a[href="#method"]');
      await methodLink.click();
      interactions.push({
        viewport: viewport.name,
        action: 'Build note section navigation',
        pathname: new URL(page.url()).pathname,
        heading: await page.locator('#method').textContent(),
        passed: new URL(page.url()).hash === '#method' && (await page.locator('#method').textContent())?.trim() === 'Method',
      });
    }
    await page.close();
  }
  await context.close();
}

const noJavaScriptContext = await browser.newContext({
  viewport: { width: 1024, height: 768 },
  javaScriptEnabled: false,
});
for (const route of declaredRoutes) {
  const page = await noJavaScriptContext.newPage();
  const response = await page.goto(baseUrl + route.path, { waitUntil: 'domcontentloaded' });
  const heading = await page.locator('#main-content h1').textContent();
  interactions.push({
    viewport: 'no-javascript',
    action: 'Core content without JavaScript',
    pathname: new URL(page.url()).pathname,
    heading,
    passed: response?.status() === 200 && Boolean(heading?.trim()),
  });
  await page.close();
}
await browser.close();
const failures = evidence.filter((item) => {
  const expectedNavigation404 = item.route === '/does-not-exist/'
    && item.status === 404
    && item.consoleErrors.every((message) => /responded with a status of 404\b/.test(message));
  const hasRelevantConsoleError = item.consoleErrors.length > 0 && !expectedNavigation404;
  return hasRelevantConsoleError || item.overflow || item.axeViolations.length || (item.route === '/does-not-exist/' ? item.status !== 404 : item.status !== 200);
});
const interactionFailures = interactions.filter((item) => !item.passed);
const report = { pages: evidence, interactions };
await writeFile(resolve(artifactsDirectory, 'browser-qa.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(report, null, 2));
if (failures.length || interactionFailures.length) process.exitCode = 1;

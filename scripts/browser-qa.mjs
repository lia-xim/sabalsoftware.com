import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import process from 'node:process';

const baseUrl = process.env.QA_BASE_URL ?? 'http://127.0.0.1:4321';
const artifactsDirectory = resolve(process.env.QA_ARTIFACTS_DIR ?? 'qa-artifacts');
await mkdir(artifactsDirectory, { recursive: true });
const routes = ['/', '/notes/build-001/', '/method/', '/history/', '/rights/', '/imprint/', '/privacy/', '/does-not-exist/'];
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
        await page.locator('.mobile-nav summary').click();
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
    await page.close();
  }
  await context.close();
}

await browser.close();
const failures = evidence.filter((item) => {
  const expectedNavigation404 = item.route === '/does-not-exist/'
    && item.status === 404
    && item.consoleErrors.every((message) => message.includes('404 (Not Found)'));
  const hasRelevantConsoleError = item.consoleErrors.length > 0 && !expectedNavigation404;
  return hasRelevantConsoleError || item.overflow || item.axeViolations.length || (item.route === '/does-not-exist/' ? item.status !== 404 : item.status !== 200);
});
const interactionFailures = interactions.filter((item) => !item.passed);
const report = { pages: evidence, interactions };
await writeFile(resolve(artifactsDirectory, 'browser-qa.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(report, null, 2));
if (failures.length || interactionFailures.length) process.exitCode = 1;

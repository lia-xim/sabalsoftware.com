import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { routes } from '../src/config/routes.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
/** @param {string} path */
const load = async (path) => JSON.parse(await readFile(resolve(root, path), 'utf8'));

test('every route has one unique role and primary user job', () => {
  assert.equal(new Set(routes.map((route) => route.path)).size, routes.length);
  assert.equal(new Set(routes.map((route) => route.role)).size, routes.length);
  for (const route of routes) {
    assert.ok(route.job.length >= 40, route.path + ' needs a specific primary user job');
  }
});

test('page action matrix covers the route registry exactly', async () => {
  /** @type {{ launchState: string, pages: Array<{ path: string, primaryUserJob: string, role: string, launchEligible: boolean }> }} */
  const matrix = await load('evidence/page-action-matrix.json');
  assert.equal(matrix.launchState, 'preview-noindex');
  assert.deepEqual(matrix.pages.map((page) => page.path), routes.map((route) => route.path));
  for (const route of routes) {
    const page = matrix.pages.find((candidate) => candidate.path === route.path);
    assert.ok(page, route.path + ' is missing from the page matrix');
    assert.equal(page.primaryUserJob, route.job, route.path + ' user job drifted');
    assert.equal(page.role, route.role, route.path + ' role drifted');
    assert.equal(page.launchEligible, route.indexable, route.path + ' launch state drifted');
  }
});

test('evidence register separates every required confidence class', async () => {
  /** @type {{ records: Array<{ classification: string }> }} */
  const register = await load('evidence/seo-evidence-register.json');
  const classes = new Set(register.records.map((record) => record.classification));
  assert.deepEqual(classes, new Set(['Verified', 'Supported', 'Hypothesis', 'Experiment', 'Rejected']));
});

test('hub map has no artificial portfolio or reciprocal link policy', async () => {
  /** @type {{ hub: { path: string, clusters: Array<{ hub: string, members: string[] }> }, linkPolicy: { portfolioFooterLinks: boolean, reciprocalNetworkLinks: boolean, crawlFoundryLink: { status: string, destination: string } } }} */
  const map = await load('evidence/hub-cluster-map.json');
  const mapped = new Set([
    map.hub.path,
    ...map.hub.clusters.flatMap((cluster) => [cluster.hub, ...cluster.members]),
  ]);
  for (const route of routes.filter((candidate) => candidate.indexable)) {
    assert.ok(mapped.has(route.path), 'unmapped indexable route: ' + route.path);
  }
  assert.equal(map.linkPolicy.portfolioFooterLinks, false);
  assert.equal(map.linkPolicy.reciprocalNetworkLinks, false);
  assert.equal(map.linkPolicy.crawlFoundryLink.status, 'withheld-until-disclosed-method-use');
  assert.equal(map.linkPolicy.crawlFoundryLink.destination, 'https://crawlfoundry.com/');
});

test('repeatability record is exact and does not overclaim reproduction', async () => {
  const record = await load('evidence/build-repeatability-001.json');
  assert.equal(record.result, 'passed');
  assert.equal(record.classification, 'same-environment-repeatability');
  assert.equal(record.runs.length, 2);
  assert.equal(record.runs[0].sourceTreeSha256, record.runs[1].sourceTreeSha256);
  assert.equal(record.runs[0].outputTreeSha256, record.runs[1].outputTreeSha256);
});

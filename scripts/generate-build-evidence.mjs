import { createHash } from 'node:crypto';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { routes } from '../src/config/routes.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const record = process.argv.includes('--record');
const excludedDirectories = new Set(['.git', '.astro', '.vercel', 'dist', 'node_modules', 'qa-artifacts', 'test-results', 'playwright-report']);
const excludedFiles = new Set(['evidence/build-001.json', 'evidence/build-repeatability-001.json']);

/**
 * @typedef {{ absolute: string, relative: string }} FileEntry
 */

/**
 * @param {string} directory
 * @param {string} [base]
 * @returns {Promise<FileEntry[]>}
 */
async function walk(directory, base = directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  /** @type {FileEntry[]} */
  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory() && excludedDirectories.has(entry.name)) continue;
    const absolute = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(absolute, base)));
    if (entry.isFile()) files.push({ absolute, relative: relative(base, absolute).replaceAll('\\', '/') });
  }
  return files.sort((a, b) => a.relative.localeCompare(b.relative));
}

/** @param {FileEntry[]} files */
async function manifest(files) {
  const rows = [];
  for (const file of files) {
    const buffer = await readFile(file.absolute);
    rows.push({
      path: file.relative,
      bytes: buffer.byteLength,
      sha256: createHash('sha256').update(buffer).digest('hex'),
    });
  }
  const tree = rows.map((row) => `${row.sha256}  ${row.path}`).join('\n');
  return {
    files: rows.length,
    bytes: rows.reduce((sum, row) => sum + row.bytes, 0),
    treeSha256: createHash('sha256').update(tree).digest('hex'),
    manifest: rows,
  };
}

const sourceFiles = (await walk(root)).filter((file) => !excludedFiles.has(file.relative));
const outputRoot = resolve(root, 'dist');
await stat(outputRoot);
const outputFiles = (await walk(outputRoot, outputRoot)).filter((file) => file.relative !== 'build-evidence.json');
const [input, output] = await Promise.all([manifest(sourceFiles), manifest(outputFiles)]);
const evidence = {
  schemaVersion: 1,
  id: 'build-001',
  status: 'recorded',
  recordedAt: new Date().toISOString(),
  command: 'npm run build',
  runtime: {
    node: process.version,
    platform: process.platform,
    architecture: process.arch,
  },
  input: {
    framework: 'Astro 7.2.4',
    sourceFiles: input.files,
    sourceBytes: input.bytes,
    sourceTreeSha256: input.treeSha256,
  },
  output: {
    publicPages: routes.length,
    files: output.files,
    bytes: output.bytes,
    treeSha256: output.treeSha256,
  },
  limits: [
    'No embedded target was tested.',
    'No historical Linux instruction or binary was restored.',
    'The first recorded build precedes the evidence page that displays its result.',
  ],
  outputManifest: output.manifest,
};

await writeFile(resolve(outputRoot, 'build-evidence.json'), `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
if (record) {
  const compact = { ...evidence, outputManifest: undefined };
  await writeFile(resolve(root, 'src/data/build-001.json'), `${JSON.stringify(compact, null, 2)}\n`, 'utf8');
  await writeFile(resolve(root, 'evidence/build-001.json'), `${JSON.stringify(compact, null, 2)}\n`, 'utf8');
}

console.log(`Build evidence: ${output.files} files, ${output.bytes} bytes, tree ${output.treeSha256}`);

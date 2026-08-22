import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import process from 'node:process';

const root = new URL('..', import.meta.url);
const buildCommand = process.platform === 'win32'
  ? { file: 'cmd.exe', args: ['/d', '/s', '/c', 'npm run build'] }
  : { file: 'npm', args: ['run', 'build'] };

/** @returns {Promise<{ sourceTreeSha256: string, outputTreeSha256: string, files: number, bytes: number }>} */
async function runBuild() {
  const result = spawnSync(buildCommand.file, buildCommand.args, {
    cwd: root,
    encoding: 'utf8',
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    if (result.error) console.error(result.error);
    process.exit(result.status ?? 1);
  }
  const evidence = JSON.parse(await readFile(new URL('../dist/build-evidence.json', import.meta.url), 'utf8'));
  return {
    sourceTreeSha256: evidence.input.sourceTreeSha256,
    outputTreeSha256: evidence.output.treeSha256,
    files: evidence.output.files,
    bytes: evidence.output.bytes,
  };
}

const first = await runBuild();
const second = await runBuild();
const sameSource = first.sourceTreeSha256 === second.sourceTreeSha256;
const sameOutput = first.outputTreeSha256 === second.outputTreeSha256;
const record = {
  schemaVersion: 1,
  id: 'build-repeatability-001',
  recordedAt: new Date().toISOString(),
  command: 'npm run build (twice, consecutively)',
  runtime: {
    node: process.version,
    platform: process.platform,
    architecture: process.arch,
  },
  result: sameSource && sameOutput ? 'passed' : 'failed',
  classification: 'same-environment-repeatability',
  runs: [first, second],
  limits: [
    'Both runs used the same machine, operating system, Node installation and dependency tree.',
    'The result does not establish independent cross-environment reproducibility.',
    'No embedded target, historical Linux instruction or historical binary was tested.',
  ],
};
await writeFile(new URL('../evidence/build-repeatability-001.json', import.meta.url), JSON.stringify(record, null, 2) + '\n', 'utf8');
console.log('Repeatability: ' + record.result + ' · ' + first.outputTreeSha256);
if (record.result !== 'passed') process.exitCode = 1;

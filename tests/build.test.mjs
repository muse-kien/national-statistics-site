// tests/build.test.mjs — the competition build, end to end.
//
// Runs `node main.ts` exactly as the hand-in does, but with
// MAKEFUN_OUTPUT_DIR pointed at a fresh temporary directory, and checks
// the output is complete: the app, the screenshots, and a dossier.json
// that parses.

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, readdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const repoRoot = fileURLToPath(new URL('..', import.meta.url));

test('node main.ts builds a complete, valid dossier into a temp dir', async () => {
  const out = await mkdtemp(join(tmpdir(), 'vietstat-build-'));
  const { stdout } = await run(process.execPath, ['main.ts'], {
    cwd: repoRoot,
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: out },
    timeout: 60000,
  });
  assert.match(stdout, /VietStat/);

  const index = await stat(join(out, 'app', 'index.html'));
  assert.ok(index.isFile(), 'output contains app/index.html');

  const shots = await readdir(join(out, 'screenshots'));
  assert.ok(shots.length >= 1, 'output contains screenshots');

  const dossier = JSON.parse(await readFile(join(out, 'dossier.json'), 'utf8'));
  assert.equal(dossier.schema, 'makefun/dossier/v1');
});

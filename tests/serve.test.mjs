// tests/serve.test.mjs — serve.ts over real HTTP.
//
// The dev server is spawned on a scratch port and probed with raw
// node:http requests, so the request target reaches the server exactly
// as written (fetch and browsers normalise dot segments away, which
// would hide the traversal behaviour this suite exists to pin down).

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { request, createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

let port;
let child;

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const p = srv.address().port;
      srv.close(() => resolve(p));
    });
  });
}

function get(path) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method: 'GET' }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.once('error', reject);
    req.end();
  });
}

async function waitReady(deadlineMs = 15000) {
  const start = Date.now();
  for (;;) {
    try {
      const r = await get('/');
      if (r.status === 200) return;
    } catch {
      // not up yet
    }
    if (Date.now() - start > deadlineMs) throw new Error('serve.ts did not come up');
    await new Promise((r) => setTimeout(r, 100));
  }
}

before(async () => {
  port = await freePort();
  child = spawn(process.execPath, ['serve.ts', '--port', String(port)], {
    cwd: repoRoot,
    stdio: 'pipe',
  });
  await waitReady();
});

after(() => {
  if (child) child.kill('SIGTERM');
});

test('GET / serves the app shell as HTML, with nosniff', async () => {
  const r = await get('/');
  assert.equal(r.status, 200);
  assert.match(r.headers['content-type'], /text\/html/);
  assert.equal(r.headers['x-content-type-options'], 'nosniff');
  assert.ok(r.body.includes('VietStat'));
});

test('GET /style.css serves CSS', async () => {
  const r = await get('/style.css');
  assert.equal(r.status, 200);
  assert.match(r.headers['content-type'], /text\/css/);
});

test('the new static files get their MIME types', async () => {
  const txt = await get('/robots.txt');
  assert.equal(txt.status, 200);
  assert.match(txt.headers['content-type'], /text\/plain/);
  const xml = await get('/sitemap.xml');
  assert.equal(xml.status, 200);
  assert.match(xml.headers['content-type'], /application\/xml/);
  const svg = await get('/favicon.svg');
  assert.equal(svg.status, 200);
  assert.match(svg.headers['content-type'], /image\/svg\+xml/);
});

test('a malformed percent-encoding is a 400', async () => {
  const r = await get('/%E0%A4%A');
  assert.equal(r.status, 400);
});

test('path traversal is a 403, plain and encoded', async () => {
  assert.equal((await get('/../README.md')).status, 403);
  assert.equal((await get('/..%2fREADME.md')).status, 403);
  assert.equal((await get('/%2e%2e%2fREADME.md')).status, 403);
});

test('a missing path is a 404', async () => {
  const r = await get('/definitely-not-here');
  assert.equal(r.status, 404);
});

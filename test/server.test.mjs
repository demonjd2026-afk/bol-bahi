import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
let server;
let base;
before(async () => {
  server = createApp(root);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('serves the main screen and modules with usable content types', async () => {
  const home = await fetch(`${base}/`);
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /text\/html/);
  assert.match(await home.text(), /Bol Bahi/);
  for (const path of ['/src/app.mjs', '/src/locales/te.mjs']) {
    const module = await fetch(base + path);
    assert.equal(module.status, 200);
    assert.match(module.headers.get('content-type'), /text\/javascript/);
  }
  assert.match((await fetch(`${base}/src/styles.css`)).headers.get('content-type'), /text\/css/);
  assert.equal(await (await fetch(`${base}/healthz`)).text(), 'ok');
});

test('allows the microphone only for the app itself', async () => {
  const home = await fetch(`${base}/`);
  assert.match(home.headers.get('permissions-policy'), /microphone=\(self\)/);
  assert.match(home.headers.get('content-security-policy'), /default-src 'self'/);
});

test('refuses dotfiles, paths outside the app, missing files and writes', async () => {
  for (const path of ['/.env', '/.git/config', '/..%2f..%2fetc/passwd', '/%2e%2e/%2e%2e/etc/passwd', '/missing.html', '/src', '/%E0%A4%A']) {
    const response = await fetch(base + path);
    assert.ok([400, 404].includes(response.status), `${path} → ${response.status}`);
  }
  assert.equal((await fetch(`${base}/`, { method: 'POST' })).status, 405);
  const head = await fetch(`${base}/`, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

test('the source distribution works without a site account or a donation file', () => {
  const out = mkdtempSync(join(tmpdir(), 'untrack-build-'));
  const text = (file) => readFileSync(join(out, file), 'utf8');
  const result = spawnSync(process.execPath, ['scripts/build.mjs', out], {
    env: { ...process.env, SITE_ORIGIN: 'https://clean.example', DONATE_FILE: '' },
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  for (const file of ['index.html', 'guides/index.html', 'robots.txt', 'sitemap.xml']) {
    const page = text(file);
    assert.ok(page.includes('https://clean.example/'), file);
    assert.ok(!page.includes('https://untrack.info/'), file);
    assert.ok(!page.includes('data-addr='), file);
  }
  const manifest = JSON.parse(text('manifest.webmanifest'));
  assert.equal(manifest.share_target.action, '/');
  assert.match(text('app.js'), /Copyright 2023 Google LLC/);
  for (const file of ['LICENSE.txt', 'NOTICE.txt']) assert.ok(existsSync(join(out, file)));
  for (const file of ['donate.json', 'rules.js', '.env']) assert.ok(!existsSync(join(out, file)));
});

test('local development serves the app without redirecting to the public site', async () => {
  assert.ok(existsSync('src/worker.js'), 'need a portable Worker');
  const { default: worker } = await import('../src/worker.js');
  const env = { ASSETS: { fetch: async () => new Response('local copy') } };
  for (const origin of ['http://127.0.0.1:8787', 'http://localhost:8787', 'https://clean.example']) {
    const res = await worker.fetch(new Request(origin + '/'), env);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), 'local copy');
  }
});

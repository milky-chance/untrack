import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

// Make sure the code never uses Request options workerd rejects (e.g. `cache`).
const realFetch = globalThis.fetch;
let routes = {};
let fetched = [];
beforeEach(() => {
  routes = {};
  fetched = [];
  globalThis.fetch = async (url, init = {}) => {
    if ('cache' in init) throw new Error('workerd: cache not implemented');
    assert.equal(init.redirect, 'manual');
    fetched.push(url);
    const r = routes[url];
    if (!r) return new Response('nope', { status: 404 });
    if (r.location) return new Response(null, { status: r.status || 301, headers: { location: r.location } });
    return new Response(r.body || '', { status: r.status || 200 });
  };
});

const env = { ASSETS: { fetch: async () => new Response('asset') } };
// The route answers in short field names ({u, h, e}); tests read them back as url/hops/error.
const call = async (body, method = 'POST') => {
  const res = await worker.fetch(
    new Request('https://untracker.test/api/l', {
      method,
      headers: { 'content-type': 'application/json', origin: 'https://untracker.test' },
      body: JSON.stringify(body),
    }),
    env,
  );
  const d = await res.json();
  return { status: res.status, json: async () => ({ url: d.u, hops: d.h, error: d.e }) };
};

test('follows the redirect chain until it leaves the short-link allowlist', async () => {
  routes['http://vt.tiktok.com/ZS1/'] = { location: 'https://vt.tiktok.com/ZS1/' };
  routes['https://vt.tiktok.com/ZS1/'] = { location: '/t/abc' }; // relative
  routes['https://vt.tiktok.com/t/abc'] = { location: 'https://www.tiktok.com/@demo/video/9?_t=sample' };
  const res = await call({ url: 'http://vt.tiktok.com/ZS1/' });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.url, 'https://www.tiktok.com/@demo/video/9?_t=sample');
  assert.equal(data.hops.length, 3);
  // the final destination (not a short link) is NOT fetched
  assert.ok(!fetched.includes('https://www.tiktok.com/@demo/video/9?_t=sample'));
});

test('hosts outside the allowlist are rejected without fetching', async () => {
  const res = await call({ url: 'https://evil.example/x' });
  assert.equal(res.status, 403);
  assert.deepEqual(fetched, []);
});

test('redirect to homepage (video gone) → original link + warning', async () => {
  routes['https://vm.tiktok.com/ZMdead/'] = { status: 302, location: 'https://www.tiktok.com/?_r=1' };
  const data = await (await call({ url: 'https://vm.tiktok.com/ZMdead/' })).json();
  assert.equal(data.url, 'https://vm.tiktok.com/ZMdead/');
  assert.match(data.error, /private or deleted|TikTok doesn't reveal/);
});

test('target server refuses → original link + HTTP status', async () => {
  routes['https://pin.it/abc'] = { status: 403 };
  const data = await (await call({ url: 'https://pin.it/abc' })).json();
  assert.equal(data.url, 'https://pin.it/abc');
  assert.match(data.error, /couldn't be cleaned/);
});

test('chain that ends on a short-link error page → original link + warning', async () => {
  routes['https://s.shopee.co.id/bogus'] = { location: 'https://shope.ee/error_page' };
  routes['https://shope.ee/error_page'] = { status: 200, body: 'error' };
  const data = await (await call({ url: 'https://s.shopee.co.id/bogus' })).json();
  assert.equal(data.url, 'https://s.shopee.co.id/bogus');
  assert.match(data.error, /invalid or has expired/);
});

test('Spotify short link to homepage (invalid code) → original link + warning', async () => {
  routes['https://spotify.link/bogus'] = { status: 307, location: 'https://open.spotify.com/' };
  const data = await (await call({ url: 'https://spotify.link/bogus' })).json();
  assert.equal(data.url, 'https://spotify.link/bogus');
  assert.match(data.error, /private or deleted|TikTok doesn't reveal/);
});

test('Taobao: read the url from the page body', async () => {
  routes['https://m.tb.cn/h.x'] = { body: "<script>var url = 'https://item.taobao.com/item.htm?id=1&spm=sample';</script>" };
  const data = await (await call({ url: 'https://m.tb.cn/h.x' })).json();
  assert.equal(data.url, 'https://item.taobao.com/item.htm?id=1&spm=sample');
});

test('GET ?url= works too, bad input is rejected', async () => {
  routes['https://pin.it/ok'] = { location: 'https://www.pinterest.com/pin/1/sent/' };
  const ok = await worker.fetch(new Request('https://u.test/api/l?url=' + encodeURIComponent('https://pin.it/ok'), { headers: { 'sec-fetch-site': 'same-origin' } }), env);
  assert.equal((await ok.json()).u, 'https://www.pinterest.com/pin/1/sent/');
  assert.equal((await call({ url: 'not a link' })).status, 400);
  assert.equal((await call({})).status, 400);
});

test('each deployment serves assets under its own hostname', async () => {
  const r = await worker.fetch(new Request('https://other.example/'), env);
  assert.equal(r.status, 200);
  assert.equal(await r.text(), 'asset');
});

test('non-API pages are served from static assets', async () => {
  const res = await worker.fetch(new Request('https://u.test/'), env);
  assert.equal(await res.text(), 'asset');
});

test.after(() => {
  globalThis.fetch = realFetch;
});

test('only our own page may use the expander', async () => {
  routes['https://pin.it/ok'] = { location: 'https://www.pinterest.com/pin/1/sent/' };
  const req = (headers, url = 'https://clean.example/api/l') =>
    worker.fetch(new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ url: 'https://pin.it/ok' }) }), env);
  assert.equal((await req({ origin: 'https://clean.example' })).status, 200);
  assert.equal((await req({ origin: 'https://copycat.example' })).status, 403);
  assert.equal((await req({})).status, 403, 'scripts without Origin are refused');
  assert.equal((await req({ 'sec-fetch-site': 'cross-site' })).status, 403);
  const get = await worker.fetch(new Request('https://clean.example/api/l?url=' + encodeURIComponent('https://pin.it/ok')), env);
  assert.equal(get.status, 403);
  assert.deepEqual(fetched.filter((u) => u.includes('pin.it')).length, 1, 'refused calls never reach the short-link host');
});

test('rate limit answers 429 without expanding', async () => {
  routes['https://pin.it/ok'] = { location: 'https://www.pinterest.com/pin/1/sent/' };
  const limited = { ...env, EXPAND_LIMIT: { limit: async () => ({ success: false }) } };
  const res = await worker.fetch(new Request('https://clean.example/api/l', { method: 'POST', headers: { origin: 'https://clean.example', 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://pin.it/ok' }) }), limited);
  assert.equal(res.status, 429);
  assert.equal(fetched.length, 0);
});

test('pages get the security headers (no third parties, no referrer)', async () => {
  const res = await worker.fetch(new Request('https://clean.example/'), env);
  assert.match(res.headers.get('content-security-policy'), /connect-src 'self'/);
  assert.doesNotMatch(res.headers.get('content-security-policy'), /unsafe-eval|https?:/);
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(await res.text(), 'asset');
});

test('HTML pages carry no-transform (no injected analytics) and are gzipped by the worker', async () => {
  const { withSecurityHeaders } = await import('../src/worker.js');
  const html = '<!doctype html><title>x</title><p>' + 'clean '.repeat(500) + '</p>';
  const page = () => new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate' } });
  const req = new Request('https://clean.example/', { headers: { 'accept-encoding': 'gzip, br' } });
  const res = withSecurityHeaders(page(), req);
  assert.equal(res.headers.get('cache-control'), 'public, max-age=0, must-revalidate, no-transform');
  assert.equal(res.headers.get('content-encoding'), 'gzip');
  const back = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).text();
  assert.equal(back, html);
  const plain = withSecurityHeaders(page(), new Request('https://clean.example/'));
  assert.equal(plain.headers.get('content-encoding'), null);
  assert.match(plain.headers.get('cache-control'), /no-transform/);
  const js = withSecurityHeaders(new Response('x', { headers: { 'content-type': 'text/javascript' } }), req);
  assert.equal(js.headers.get('cache-control'), null);
});

test('failure text avoids internal diagnostics', async () => {
  const { readFileSync } = await import('node:fs');
  const files = ['public/app.js', 'public/engine.js', 'src/worker.js', 'public/index.html'];
  for (const f of files) {
    const src = readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/^\s*(\/\/|\/?\*).*$/gm, '');
    const strings = src.match(/(['"`])(?:\\.|(?!\1).)*\1/g) || [];
    const visible = f.endsWith('.html') ? [src.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '')] : strings;
    for (const s of visible) {
      assert.doesNotMatch(s, /short link (opened|wasn|couldn)|link opened|Expanding|(?<!aria-)expanded|reach the server|Server (error|unavailable)|hid the real address|actually goes to|\$\.expand/i, `${f}: ${s.slice(0, 90)}`);
    }
  }
});

test('compact API response fields and errors', async () => {
  routes['https://pin.it/ok'] = { location: 'https://www.pinterest.com/pin/1/sent/' };
  const res = await worker.fetch(new Request('https://clean.example/api/l', { method: 'POST', headers: { origin: 'https://clean.example', 'content-type': 'application/json' }, body: JSON.stringify({ u: 'https://pin.it/ok' }) }), env);
  const d = await res.json();
  assert.deepEqual(Object.keys(d).sort(), ['h', 'u']);
  assert.equal(d.u, 'https://www.pinterest.com/pin/1/sent/');
  const old = await worker.fetch(new Request('https://clean.example/api/expand', { method: 'POST', headers: { origin: 'https://clean.example' }, body: '{}' }), env);
  assert.equal(old.status, 404);
  const other = await worker.fetch(new Request('https://clean.example/api/l', { method: 'POST', headers: { origin: 'https://clean.example', 'content-type': 'application/json' }, body: JSON.stringify({ u: 'https://example.com/a' }) }), env);
  assert.doesNotMatch(JSON.stringify(await other.json()), /short|host|server|support/i);
});

test('the shipped page has no Rules tab, rule editor or helper names', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  for (const w of ['tab-rules', 'view-rules', 'Add your own rule', 'Reset to defaults', '$.matches', 'removeQueryParameters', 'Rules run in order']) assert.ok(!html.includes(w), w);
  // Example URLs should be illustrative, not real referral or campaign codes.
  for (const marker of ['mmp_pid=', 'laz_trackid=', 'uls_trackid=']) assert.ok(!html.includes(marker));
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  for (const w of ['description', 'renderRules', 'View script', '/api/expand']) assert.ok(!app.includes(w), w);
});

test('plain http page loads redirect to https', async () => {
  const res = await worker.fetch(new Request('http://clean.example/guides/?x=1'), env);
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), 'https://clean.example/guides/?x=1');
  const ok = await worker.fetch(new Request('https://clean.example/'), env);
  assert.equal(ok.status, 200);
});

test('TikTok short links that end on the homepage or a region page are never returned as clean', async () => {
  routes['https://vt.tiktok.com/ZShome/'] = { location: 'https://www.tiktok.com/?_r=1' };
  routes['https://www.tiktok.com/t/ZThk/'] = { location: 'https://www.tiktok.com/hk/about' };
  for (const u of ['https://vt.tiktok.com/ZShome/', 'https://www.tiktok.com/t/ZThk/']) {
    const data = await (await call({ url: u })).json();
    assert.equal(data.url, u, u);
    assert.match(data.error, /TikTok doesn't reveal/);
  }
});

test('a Taobao shop front page is a real destination, not a dead link', async () => {
  routes['https://m.tb.cn/h.shop123'] = { location: 'https://shop123.taobao.com/?shop_navi=sample&suid=sample' };
  const data = await (await call({ url: 'https://m.tb.cn/h.shop123' })).json();
  assert.equal(data.error, undefined);
  assert.match(data.url, /^https:\/\/shop123\.taobao\.com\//);
});

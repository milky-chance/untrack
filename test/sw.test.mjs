import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Run public/sw.js in a fake service-worker scope and record what it sends to the network.
function loadSw() {
  const handlers = {};
  const fetched = [];
  const scope = {
    location: new URL('https://u.test/sw.js'),
    addEventListener: (type, fn) => (handlers[type] = fn),
    skipWaiting: () => {},
    clients: { claim: () => {} },
  };
  const ctx = {
    self: scope,
    URL,
    Promise,
    caches: { open: async () => ({ put: async () => {}, addAll: async () => {} }), match: async () => null, keys: async () => [] },
    fetch: async (input) => {
      fetched.push(typeof input === 'string' ? input : input.url);
      return { ok: true, clone() { return this; } };
    },
  };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), ctx);
  const dispatch = async (request) => {
    let responded = null;
    handlers.fetch({ request, respondWith: (p) => (responded = p) });
    if (responded) await responded;
    return responded !== null;
  };
  return { fetched, dispatch };
}

test('shared text from the Share menu never leaves the phone', async () => {
  const sw = loadSw();
  const handled = await sw.dispatch({ method: 'GET', mode: 'navigate', url: 'https://u.test/?text=sample%20https%3A%2F%2Fexample.com%2Fdemo' });
  assert.ok(handled);
  assert.deepEqual(sw.fetched, ['https://u.test/']);
  assert.ok(!sw.fetched.some((u) => u.includes('sample')));
});

test('normal page loads and API calls are unaffected', async () => {
  const sw = loadSw();
  await sw.dispatch({ method: 'GET', mode: 'no-cors', url: 'https://u.test/app.js' });
  assert.deepEqual(sw.fetched, ['https://u.test/app.js']);
  const api = await sw.dispatch({ method: 'POST', mode: 'cors', url: 'https://u.test/api/l' });
  assert.equal(api, false); // not intercepted
});

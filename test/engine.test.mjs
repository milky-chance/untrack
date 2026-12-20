import { test } from 'node:test';
import assert from 'node:assert/strict';
import { untrack, findUrls } from '../public/engine.js';
import { BUILTIN_RULES } from '../public/rules.js';
import { isShortLink } from '../public/shortlinks.js';

const rules = BUILTIN_RULES.filter((r) => r.enabled);
const expand = async (url) => url.includes('tiktok.com/')
  ? { url: 'https://www.tiktok.com/@demo/video/123?_t=demo&_r=1' }
  : { url, error: 'failed' };
const clean = async (text) => (await untrack(text, rules, { expand })).text;

const cases = [
  ['https://www.youtube.com/watch?v=demo&si=demo&feature=share', 'https://www.youtube.com/watch?v=demo'],
  ['https://youtu.be/dQw4w9WgXcQ?si=demo&t=42', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42'],
  ['https://youtube.com/shorts/demo?si=demo', 'https://youtube.com/shorts/demo'],
  ['https://x.com/demo/status/123?s=20&t=demo', 'https://x.com/demo/status/123'],
  ['https://www.tiktok.com/@demo/video/123?_r=1&_t=demo', 'https://www.tiktok.com/@demo/video/123'],
  ['https://example.com/page?utm_source=ad&id=2&fbclid=x', 'https://example.com/page?id=2'],
  ['https://www.amazon.com/dp/B123ABC/ref=sr_1_1?keywords=test&tag=example-20', 'https://www.amazon.com/dp/B123ABC/'],
  ['https://www.google.com/search?q=demo&sca_esv=demo&ei=demo', 'https://www.google.com/search?q=demo'],
  ['https://www.reddit.com/r/a/comments/b/c/?share_id=demo&context=2', 'https://www.reddit.com/r/a/comments/b/c/?context=2'],
  ['https://open.spotify.com/track/abc?si=demo', 'https://open.spotify.com/track/abc'],
  ['https://stackoverflow.com/q/123/456', 'https://stackoverflow.com/q/123'],
  ['https://search.app/?link=https%3A%2F%2Fexample.com%2F%3Fk%3D1', 'https://example.com/?k=1'],
  ['https://www.facebook.com/watch/?v=1&mibextid=demo&rdid=demo', 'https://www.facebook.com/watch/?v=1'],
  ['https://shopee.co.id/demo-i.12.34?sp_atk=a&xptdk=b', 'https://shopee.co.id/demo-i.12.34'],
  ['https://example.com/clean', 'https://example.com/clean'],
];
for (const [input, expected] of cases) {
  test(`clean ${new URL(input).hostname}`, async () => assert.equal(await clean(input), expected));
}

test('expand a short address before cleaning', async () => {
  assert.equal(await clean('https://vm.tiktok.com/demo/'), 'https://www.tiktok.com/@demo/video/123');
});
test('preserve omitted scheme for ordinary addresses', async () => {
  assert.equal(await clean('see www.example.com/a?utm_source=x ok'), 'see www.example.com/a ok');
  assert.equal(await clean('vt.tiktok.com/demo/'), 'https://www.tiktok.com/@demo/video/123');
});
test('preserve surrounding text and punctuation', async () => {
  const input = 'See https://youtu.be/abc?si=x, and (https://x.com/demo/status/1?s=20).';
  assert.equal(await clean(input), 'See https://youtu.be/abc, and (https://x.com/demo/status/1).');
});
test('leave unmodified links byte-for-byte intact', async () => {
  assert.equal(await clean('see https://Example.com'), 'see https://Example.com');
});
test('do not parse email or filenames as links', () => {
  assert.equal(findUrls('demo@example.com notes.txt').length, 0);
});
test('keep the original and show a warning on failure', async () => {
  const input = 'https://pin.it/demo';
  const r = await untrack(input, rules, { expand });
  assert.equal(r.text, input);
  assert.ok(r.links[0].warnings.length);
});
test('ordinary links never call the resolver', async () => {
  let calls = 0;
  await untrack('https://example.com/a?utm_source=x https://www.youtube.com/watch?v=123&si=y', rules, {
    expand: async (url) => { calls++; return { url }; },
  });
  assert.equal(calls, 0);
});
test('report removed parameters', async () => {
  const r = await untrack('https://youtu.be/abc?si=demo&feature=share&t=15', rules, { expand });
  assert.deepEqual(r.links[0].removed.sort(), ['feature', 'si']);
});
test('recognize short addresses by host and path', () => {
  for (const u of ['https://vt.tiktok.com/demo/', 'https://www.tiktok.com/t/demo/', 'https://www.reddit.com/r/x/s/abc']) assert.ok(isShortLink(u));
  for (const u of ['https://www.tiktok.com/@demo/video/1', 'https://example.com/']) assert.ok(!isShortLink(u));
});
test('clickable segments reference the cleaned destinations', async () => {
  const r = await untrack('see youtu.be/abc?si=1 and https://example.com/a', rules, { expand });
  const links = r.segments.filter((s) => s.type === 'link');
  assert.equal(links.length, 2);
  assert.equal(links[0].href, r.links[0].href);
  assert.equal(links[0].value, 'youtu.be/abc');
  assert.equal(links[1].href, 'https://example.com/a');
});

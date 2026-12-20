import { test } from 'node:test';
import assert from 'node:assert/strict';
import { untrack } from '../public/engine.js';
import { BUILTIN_RULES } from '../public/rules.js';
import { categorize, groupRemoved, previewValue, describe, countTrackers } from '../public/explain.js';

const rules = BUILTIN_RULES.filter((r) => r.enabled);
const run = async (text) => untrack(text, rules, { expand: async (url) => ({ url }) });

test('Shopee affiliate link: every removed tracker is listed with its value and a category', async () => {
  const url =
    'https://shopee.co.id/product/12/34?__mobile__=1&exp_group=sample&gads_t_sig=sample' +
    '&mmp_pid=an_12345&uls_trackid=sample&utm_campaign=demo&utm_content=demo&utm_medium=affiliates' +
    '&utm_source=an_12345&utm_term=demo';
  const { links } = await run(url);
  const params = links[0].removedParams;
  assert.equal(params.length, 10);
  assert.deepEqual(params.find((p) => p.k === 'mmp_pid'), { k: 'mmp_pid', v: 'an_12345', ruleId: params.find((p) => p.k === 'mmp_pid').ruleId, host: 'shopee.co.id' });
  const groups = groupRemoved(params);
  assert.deepEqual(
    groups.map((g) => [g.cat, g.params.map((p) => p.k).sort().join(',')]),
    [
      ['commission', 'mmp_pid,utm_medium,utm_source'],
      ['sharer', 'uls_trackid'],
      ['adclick', 'gads_t_sig'],
      ['campaign', 'utm_campaign,utm_content,utm_term'],
      ['device', 'exp_group'],
      ['setting', '__mobile__'],
    ],
  );
  const aff = groups[0].params.find((p) => p.k === 'mmp_pid');
  assert.match(aff.detail, /Shopee affiliate ID 12345/);
  assert.equal(countTrackers(params), 9, '__mobile__ is a page setting, not a tracker');
  assert.equal(groups.reduce((n, g) => n + g.params.length, 0), 10, 'no tracker lost in grouping');
});

test('common trackers land in the right group', () => {
  assert.equal(categorize('si'), 'sharer');
  assert.equal(categorize('igsh'), 'sharer');
  assert.equal(categorize('fbclid'), 'adclick');
  assert.equal(categorize('gclid'), 'adclick');
  assert.equal(categorize('utm_source'), 'campaign');
  assert.equal(categorize('feature'), 'context');
  assert.equal(categorize('tag', 'www.amazon.com'), 'commission');
  assert.equal(categorize('tag', 'example.com'), 'other');
  assert.equal(categorize('something_new'), 'other');
});

test('long values are shortened and say how long they were', () => {
  assert.equal(previewValue('an_12345'), 'an_12345');
  assert.equal(previewValue('x'.repeat(400)), 'x'.repeat(18) + '… (400 characters)');
  assert.equal(previewValue(''), '');
});

test('YouTube share link: share ID and share address removed, the timestamp stays', async () => {
  const { links } = await run('https://youtu.be/dQw4w9WgXcQ?si=demo&t=42');
  assert.equal(links[0].href, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42');
  assert.deepEqual(links[0].removedParams.map((p) => [p.k, p.v]), [['youtu.be', 'youtu.be'], ['si', 'demo']]);
  assert.equal(groupRemoved(links[0].removedParams)[0].label, 'Who shared it');
  assert.equal(countTrackers(links[0].removedParams), 2);
});

test('a bare youtu.be link explains what was removed', async () => {
  const { links } = await run('https://youtu.be/gkERImmZqLc');
  const [p] = links[0].removedParams;
  assert.equal(p.kind, 'route');
  assert.equal(describe(p).cat, 'context');
  assert.match(describe(p).detail, /marks your visit as coming from a shared link/);
  assert.equal(countTrackers(links[0].removedParams), 1);
});

test('platform-aware: X share codes, Amazon tag, page settings', () => {
  assert.equal(describe({ k: 's', v: '20', host: 'x.com' }).detail, 'Shared from X on the web with the Copy link button.');
  assert.equal(describe({ k: 's', v: '46', host: 'x.com' }).detail, 'Shared from the iPhone app with the Copy link button.');
  assert.equal(describe({ k: 's', v: '08', host: 'twitter.com' }).detail, 'Shared from the Android app to WhatsApp.');
  assert.equal(describe({ k: 'a', v: 'demo', host: 'x.com' }).cat, 'sharer');
  assert.match(describe({ k: 'tag', v: 'demo-20', host: 'www.amazon.com' }).detail, /demo-20/);
  assert.equal(describe({ k: 'th', v: '1', host: 'www.amazon.com' }).cat, 'setting');
  assert.equal(describe({ k: 'psc', v: '1', host: 'www.amazon.com' }).cat, 'setting');
  assert.match(describe({ k: 'laz_trackid', v: '2:mm_12345678:clk', host: 'www.lazada.co.id' }).detail, /12345678/);
  assert.equal(countTrackers([{ k: 'th', v: '1', host: 'www.amazon.com' }, { k: 'tag', v: 'x-20', host: 'www.amazon.com' }]), 1);
});

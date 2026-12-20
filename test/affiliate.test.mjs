import { test } from 'node:test';
import assert from 'node:assert/strict';
import { untrack } from '../public/engine.js';
import { BUILTIN_RULES } from '../public/rules.js';
import { unwrapEmbedded, intentToWeb, isShortLink, affiliateService } from '../public/shortlinks.js';
import { countTrackers, describe } from '../public/explain.js';

const rules = BUILTIN_RULES.filter((r) => r.enabled);
const run = async (url, expand = async (u) => ({ url: u })) => (await untrack(url, rules, { expand })).links[0];
const dest = 'https://www.etsy.com/shop/Example';
const awin = `https://www.awin1.com/cread.php?awinmid=1&awinaffid=2&clickref=&p=${encodeURIComponent(dest)}`;

test('read embedded destinations without opening them', () => {
  assert.equal(unwrapEmbedded(awin), dest);
  assert.equal(unwrapEmbedded(`https://www.anrdoezrs.net/click-1-2?sid=demo&url=${encodeURIComponent(dest)}`), dest);
  assert.equal(unwrapEmbedded(`https://goto.target.com/c/1/2/3?subId1=test&u=${encodeURIComponent(dest)}`), dest);
  assert.equal(unwrapEmbedded(dest), null);
});
test('convert an Android intent to a regular web address', () => {
  assert.equal(intentToWeb('intent://www.walmart.com/ip/x/1?veh=demo#Intent;scheme=https;end'), 'https://www.walmart.com/ip/x/1?veh=demo');
});
test('recognize short links, not normal product pages', () => {
  for (const u of ['https://s.lazada.co.id/s.demo', 'https://homedepot.sjv.io/demo', 'https://www.trip.com/t/demo', 'https://link.coupang.com/a/demo']) assert.ok(isShortLink(u), u);
  assert.ok(!isShortLink('https://www.target.com/p/x/-/A-1'));
  assert.equal(affiliateService('https://homedepot.sjv.io/demo'), 'Impact');
});
test('skip the URL holder and empty tracking fields when counting', async () => {
  const link = await run(awin);
  assert.equal(link.href, dest);
  assert.deepEqual(link.removedParams.map((p) => p.k), ['affiliate redirect', 'awinmid', 'awinaffid', 'clickref']);
  assert.equal(countTrackers(link.removedParams), 3);
});
test('count a redirect chain even for a clean final destination', async () => {
  const url = 'https://www.target.com/p/x/-/A-1';
  const link = await run('https://rstyle.me/+abc', async () => ({ url, hops: ['https://rstyle.me/+abc', 'https://goto.target.com/c/1/2/3?u=demo'] }));
  assert.equal(link.href, url);
  assert.equal(countTrackers(link.removedParams), 1);
  assert.match(describe(link.removedParams[0]).detail, /LTK → Impact/);
});
test('shopping and travel: preserve product identifiers', async () => {
  const cases = [
    ['https://www.walmart.com/ip/x/1?affiliates_ad_id=a&campaign_id=b&irgwc=c&sharedid=d&sourceid=e&veh=f&wmlspartner=g', 'https://www.walmart.com/ip/x/1'],
    ['https://www.target.com/p/x/-/A-1?clkid=a&cpng=b&TCID=c&afsrc=d&lnm=e&afid=f&ref=g', 'https://www.target.com/p/x/-/A-1'],
    ['https://www.bestbuy.com/site/-/1.p?loc=a&ref=b&cmp=c&acampID=d', 'https://www.bestbuy.com/site/-/1.p'],
    ['https://www.temu.com/goods.html?thumb_url=test&refer_share_id=a&goods_id=1&refer_share_suin=b&_oak_region=c', 'https://www.temu.com/goods.html?goods_id=1'],
    ['https://www.coupang.com/vp/products/1?itemId=2&src=a&lptag=b&traceid=c&pt=d', 'https://www.coupang.com/vp/products/1?itemId=2'],
    ['https://www.booking.com/hotel/hk/demo.html?aid=1&label=demo&checkin=2026-01-01&group_adults=2', 'https://www.booking.com/hotel/hk/demo.html'],
    ['https://www.trip.com/flights/a-1/y/?Allianceid=1&SID=2&trip_sub1=demo&linkhub_token=demo', 'https://www.trip.com/flights/a-1/y/'],
    ['https://www.stylekorean.com/shop/123/%26tag%3Ddemo', 'https://www.stylekorean.com/shop/123'],
    ['https://www.agoda.com/demo/hotel.aspx?pcs=1&cid=2&hid=3', 'https://www.agoda.com/demo/hotel.aspx?hid=3'],
    ['https://iherb.com/?rcode=demo', 'https://iherb.com/'],
    ['https://www.lazada.co.id/products/x-i1-s2.html?trafficFrom=a&laz_trackid=b&mkttid=c&exlaz=d', 'https://www.lazada.co.id/products/x-i1-s2.html'],
    ['https://www.rakuten.co.jp/demo/?scid=a&sc2id=b', 'https://www.rakuten.co.jp/demo/'],
  ];
  for (const [input, want] of cases) assert.equal((await run(input)).href, want, input);
});

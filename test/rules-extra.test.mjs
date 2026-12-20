import { test } from 'node:test';
import assert from 'node:assert/strict';
import { untrack } from '../public/engine.js';
import { BUILTIN_RULES } from '../public/rules.js';

const rules = BUILTIN_RULES.filter((r) => r.enabled);
// Synthetic URLs. Tests do not contact any of the sites below.
const cases = [
  ['example.com/a?id=1&msclkid=a&dclid=b&twclid=c&wickedid=d', 'example.com/a?id=1'],
  ['tiktok.com/@demo/video/1?_t=x&_r=1', 'tiktok.com/@demo/video/1'],
  ['mobile.x.com/u/status/1?s=20&t=x', 'mobile.x.com/u/status/1'],
  ['www.threads.net/@demo/post/abc?xmt=x&slof=1', 'www.threads.net/@demo/post/abc'],
  ['threads.com/@demo/post/abc?xmt=x', 'threads.com/@demo/post/abc'],
  ['www.threads.com/@demo/post/abc?xmt=x&source_surface=a&slof=1&hpir=b&http_ref=c', 'www.threads.com/@demo/post/abc'],
  ['www.threads.net/@demo/post/abc?igshid=x&hl=en', 'www.threads.net/@demo/post/abc'],
  ['www.linkedin.com/in/u?trk=a&originalSubdomain=b', 'www.linkedin.com/in/u'],
  ['www.twitch.tv/u?sr=a', 'www.twitch.tv/u'],
  ['www.snapchat.com/spotlight/W1?share_id=demo&locale=en', 'www.snapchat.com/spotlight/W1'],
  ['www.tumblr.com/u/1/t?source=demo', 'www.tumblr.com/u/1/t'],
  ['x.substack.com/p/t?utm_source=demo&r=a&triedRedirect=true', 'x.substack.com/p/t'],
  ['www.quora.com/Q?share=1&srid=demo', 'www.quora.com/Q'],
  ['vimeo.com/123?share=1&fl=2&fe=3', 'vimeo.com/123'],
  ['maps.app.goo.gl/Ab?g_st=demo', 'maps.app.goo.gl/Ab'],
  ['www.google.com/maps/place/X/@0,0,1z?entry=x&g_ep=a&g_st=b', 'www.google.com/maps/place/X/@0,0,1z'],
  ['medium.com/@demo/t-1?source=x&sk=demo', 'medium.com/@demo/t-1?sk=demo'],
  ['youtu.be/abcdefghijk', 'www.youtube.com/watch?v=abcdefghijk'],
  ['youtu.be/abcdefghijk?si=demo', 'www.youtube.com/watch?v=abcdefghijk'],
  ['youtu.be/abcdefghijk?si=demo&t=42', 'www.youtube.com/watch?v=abcdefghijk&t=42'],
  ['youtu.be/abcdefghijk?list=demo&si=x&feature=share', 'www.youtube.com/watch?v=abcdefghijk&list=demo'],
  ['m.youtube.com/watch?v=abc&si=x&pp=y', 'm.youtube.com/watch?v=abc'],
  ['item.taobao.com/item.htm?id=1&price=2&sourceType=a&suid=b&ut_sk=c&un=d&spm=e&tk=f', 'item.taobao.com/item.htm?id=1'],
  ['shop123.taobao.com/?shop_navi=1&suid=demo&spm=x', 'shop123.taobao.com/'],
  ['www.tokopedia.com/shop/item-1?share_id=x&utm_campaign=y&utm_medium=z&utm_source=demo', 'www.tokopedia.com/shop/item-1'],
  ['open.spotify.com/episode/1?si=x&t=42', 'open.spotify.com/episode/1?t=42'],
  ['open.spotify.com/track/2?si=x&context=y&nd=1&dlsi=z&utm_source=u', 'open.spotify.com/track/2'],
  ['open.spotify.com/playlist/3?si=x&pi=a&pt=b', 'open.spotify.com/playlist/3'],
  ['www.google.co.id/search?q=foo&sca_esv=x&ei=y&oq=a&gs_lp=b', 'www.google.co.id/search?q=foo'],
  ['www.google.com/search?q=foo&udm=2&ei=demo', 'www.google.com/search?q=foo&udm=2'],
  ['amazon.com/dp/B123ABC/ref=sr_1_1?keywords=a', 'amazon.com/dp/B123ABC/'],
  ['id.pinterest.com/pin/123/sent/?invite_code=demo&sender=demo', 'id.pinterest.com/pin/123/'],
  ['example.com/p?id=1&srsltid=x&_gl=y&_ga=z&gad_source=1&gad_campaignid=2', 'example.com/p?id=1'],
  ['example.com/n?mc_cid=x&mc_eid=y&_hsenc=z&_hsmi=1&mtm_source=2&pk_campaign=3&mkt_tok=4&ysclid=5', 'example.com/n'],
  ['www.lazada.co.id/products/x-i1-s2.html?spm=1&clickTrackInfo=x&laz_trackid=y&mkttid=z','www.lazada.co.id/products/x-i1-s2.html'],
  ['www.lazada.co.id/catalog/?q=demo&spm=a&from=b', 'www.lazada.co.id/catalog/?q=demo'],
  ['www.tokopedia.com/toko/item?extParam=x&src=1&trkid=y&whid=2', 'www.tokopedia.com/toko/item'],
  ['www.tokopedia.com/search?q=demo&src=x', 'www.tokopedia.com/search?q=demo'],
  ['www.linkedin.com/jobs/view/1/?trk=x&refId=y&trackingId=z&lipi=t', 'www.linkedin.com/jobs/view/1/'],
  ['www.twitch.tv/u?tt_medium=x&tt_content=y', 'www.twitch.tv/u'],
  ['www.aliexpress.com/item/123.html?spm=a&scm=b&pvid=c&aff_fcid=d&algo_pvid=e&pdp_npi=f','www.aliexpress.com/item/123.html'],
  ['www.ebay.com/itm/1?_trkparms=a&_trksid=b&hash=c&mkcid=1&campid=2','www.ebay.com/itm/1'],
  ['www.bing.com/search?q=foo&qs=a&form=b&sp=c&cvid=d','www.bing.com/search?q=foo'],
  ['www.etsy.com/listing/1/x?click_key=a&click_sum=b&ref=c', 'www.etsy.com/listing/1/x'],
  ['github.com/a/b/issues/1?email_token=demo&email_source=x','github.com/a/b/issues/1'],
  ['en.wikipedia.org/wiki/Example?wprov=demo','en.wikipedia.org/wiki/Example'],
  ['medium.com/@demo/post-1?source=demo', 'medium.com/@demo/post-1'],
  ['soundcloud.com/u/track?si=demo&utm_source=x&utm_medium=y','soundcloud.com/u/track'],
  ['www.facebook.com/photo/?fbid=1&set=2&tracking=x&eid=y&acontext=z','www.facebook.com/photo/?fbid=1&set=2'],
  ['shopee.co.id/item-i.12.34?sp_atk=a&xptdk=b&publish_id=c','shopee.co.id/item-i.12.34'],
  ['shopee.co.id/product/12/34?__mobile__=1&exp_group=a&gads_t_sig=b&mmp_pid=c&uls_trackid=d&utm_campaign=e&utm_content=f&utm_medium=g&utm_source=h&utm_term=i','shopee.co.id/product/12/34'],
  ['shopee.co.id/product/12/34?mmp_pid=x&af_siteid=y&is_retargeting=1','shopee.co.id/product/12/34'],
  ['shopee.co.id/shop/product/12/34?af_click_lookback=a&deep_and_deferred=b','shopee.co.id/shop/product/12/34'],
  ['shopee.com.my/item-i.12.34?gads_t_sig=a&exp_group=b','shopee.com.my/item-i.12.34'],
  ['shopee.co.id/search?keyword=demo&mmp_pid=x&gads_t_sig=y&uls_trackid=z','shopee.co.id/search?keyword=demo'],
  ['shopee.co.id/search?sortBy=price&af_siteid=x&__mobile__=1','shopee.co.id/search?sortBy=price'],
  ['www.youtube.com/watch?v=demo&t=42&list=abc','www.youtube.com/watch?v=demo&t=42&list=abc'],
  ['example.com/search?q=foo&page=2','example.com/search?q=foo&page=2'],
];
for (const [input, expected] of cases) {
  test(`site rules: ${input}`, async () => {
    const result = await untrack('https://' + input, rules, { expand: async (url) => ({ url }) });
    assert.equal(result.text, 'https://' + expected);
  });
}

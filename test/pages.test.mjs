// Guide pages + sitemap + home page SEO tags.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderSite, fileFor, PAGES, INDEX, ORIGIN } from '../scripts/pages.mjs';

const site = renderSite();
const htmlFiles = Object.entries(site).filter(([f]) => f.endsWith('.html'));
const allPaths = new Set(['/', INDEX.path, ...PAGES.map((p) => p.path)]);
const visible = (html) => html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');

test('one file per guide, plus the index and sitemap', () => {
  assert.equal(htmlFiles.length, PAGES.length + 1);
  assert.ok(site['sitemap.xml']);
  assert.ok(site['guides/index.html']);
  assert.equal(fileFor('/guides/x'), 'guides/x.html');
});

test('every page has a sane title, description, canonical and one h1', () => {
  for (const p of [...PAGES, INDEX]) {
    const html = site[fileFor(p.path)];
    const title = html.match(/<title>([^<]*)<\/title>/)[1];
    const desc = html.match(/<meta name="description" content="([^"]*)">/)[1];
    assert.ok(title.length <= 65, `title too long (${title.length}): ${title}`);
    assert.ok(desc.length >= 70 && desc.length <= 160, `description length ${desc.length}: ${p.path}`);
    assert.ok(html.includes(`<link rel="canonical" href="${ORIGIN}${p.path}">`), p.path);
    assert.equal(html.match(/<h1[\s>]/g).length, 1, p.path);
    assert.ok(html.includes(`<html lang="${p.lang || 'en'}">`), p.path);
  }
});

test('no em or en dashes anywhere a visitor or Google can see', () => {
  for (const [file, html] of Object.entries(site)) assert.doesNotMatch(visible(html), /[\u2014\u2013]/, file);
  const home = readFileSync('public/index.html', 'utf8');
  const homeHead = home.slice(0, home.indexOf('<style>'));
  assert.doesNotMatch(homeHead, /[\u2014\u2013]/);
});

test('structured data is valid JSON', () => {
  for (const [file, html] of htmlFiles) {
    const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(m, file);
    const data = JSON.parse(m[1]);
    assert.equal(data['@context'], 'https://schema.org');
  }
  const home = readFileSync('public/index.html', 'utf8');
  const m = home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const types = JSON.parse(m[1])['@graph'].map((g) => g['@type']);
  assert.deepEqual(types, ['WebSite', 'WebApplication']);
});

test('every guide is in English', () => {
  for (const p of PAGES) {
    assert.equal(p.lang, 'en', p.path);
    assert.ok(p.path.startsWith('/guides/'), p.path);
    assert.ok(!p.alt, p.path);
  }
  for (const [file, html] of htmlFiles) {
    assert.ok(html.includes('<html lang="en">'), file);
    assert.doesNotMatch(html, /hreflang|panduan|Bahasa Indonesia/, file);
  }
});

test('internal links only go to pages that exist', () => {
  for (const [file, html] of htmlFiles) {
    for (const [, href] of html.matchAll(/href="(\/[^"#?]*)"/g)) {
      if (/\.(css|svg|png|webmanifest)$/.test(href)) continue;
      assert.ok(allPaths.has(href), `${file} links to ${href}`);
    }
  }
});

test('sitemap lists every page and nothing else', () => {
  const locs = [...site['sitemap.xml'].matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].slice(ORIGIN.length));
  assert.deepEqual(new Set(locs), allPaths);
  assert.equal(locs.length, allPaths.size);
});

test('paste box hands text over in the #fragment, never the query', () => {
  const js = readFileSync('public/guide.js', 'utf8');
  assert.match(js, /'\/#text=' \+ encodeURIComponent\(text\)/);
  for (const [file, html] of htmlFiles) assert.ok(html.includes('<script src="/guide.js" defer></script>'), file);
});

test('no Instagram links in guide content', () => {
  for (const [file, html] of htmlFiles) assert.doesNotMatch(html, /instagram\.com/i, file);
});

test('robots.txt points at the sitemap', () => {
  const robots = readFileSync('public/robots.txt', 'utf8');
  assert.match(robots, /^Sitemap: https:\/\/untrack\.info\/sitemap\.xml$/m);
  assert.doesNotMatch(robots, /Disallow: \/\s*$/m);
});

test("guides teach what tags mean, rather than implementation details", () => {
  // Research that stays private: how product pages are detected, the full per-shop lists, engine helpers.
  const secrets = [/-i\.123\.456/, /setEncodedQuery|removeQueryParameters/, /gads_t_sig|exp_group|affiliate_seller_voucher_token/,
    /share_app_id|share_link_id|share_item_id|tt_from|is_copy_url/, /laz_share_info|laz_token|mkttid|exlaz/, /BODY_LINKS|looksDead|unwrapEmbedded/,
    // how Untrack works stays private: guides are education only
    /server/i, /opened first|opens it/i, /new ones .* adds later/i, /delete the rest|everything from the/i, /Untrack (keeps|knows|drops|does|opens|cleans|removes)/i, /<td>(Keeps|Removes)<\/td>/];
  for (const [file, html] of htmlFiles) for (const re of secrets) assert.doesNotMatch(html, re, `${file} reveals ${re}`);
});

test('every guide page has the coffee button and the donate sheet slots', () => {
  for (const [file, html] of htmlFiles) {
    assert.equal(html.split('<!--DONATE_PILL-->').length, 2, file);
    assert.equal(html.split('<!--DONATE_SHEET-->').length, 2, file);
  }
});

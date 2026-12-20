// Tracking short links that may be expanded (their redirects followed).
// Used in the browser (to know when the server is needed) AND on the server
// (as an allowlist, so the server can't be used to open arbitrary sites).
// Source: the "Common short links" rule in zhanghai/Untracker, plus social, shop,
// travel and affiliate-network short links tested by hand.

const SHORT_HOSTS = new RegExp(
  '^(?:' +
    [
      '163cn\\.tv',
      'a\\.co',
      'amzn\\.(?:asia|eu|to)',
      'b23\\.tv',
      'bili2233\\.cn',
      'v\\.douyin\\.com',
      'dwz\\.cn',
      'u\\.jd\\.com',
      'v\\.kuaishou\\.com',
      'pin\\.it',
      'share\\.google',
      't\\.cn',
      'v[mt]\\.tiktok\\.com',
      'url\\.cn',
      'xhslink\\.(?:cn|com)',
      'spotify\\.link',
      'on\\.soundcloud\\.com',
      // Southeast Asia shops
      'id\\.shp\\.ee',
      's\\.shopee\\.(?:co\\.id|com\\.my|ph|sg|co\\.th|vn|tw|com\\.br)',
      'shope\\.ee',
      '[sc]\\.lazada\\.(?:co\\.id|com\\.my|com\\.ph|co\\.th|vn|sg)',
      '[sc]\\.daraz\\.(?:pk|com\\.bd|lk|com\\.np)',
      'tokopedia\\.link',
      '(?:vt|tk)\\.tokopedia\\.com',
      'invl\\.io',
      'invol\\.co',
      // Global shops
      'share\\.temu\\.com',
      'onelink\\.shein\\.com',
      's\\.click\\.aliexpress\\.com',
      'a\\.aliexpress\\.com',
      'ebay\\.(?:us|to)',
      'link\\.coupang\\.com',
      'a\\.r10\\.to',
      'ystyle\\.co',
      'vana\\.ly',
      'partner\\.tcgplayer\\.com',
      'c-linx\\.com',
      'rstyle\\.me',
      'urlgeni\\.us',
      'tidd\\.ly',
      // Affiliate networks and deep-link services (always pure redirects)
      '[a-z0-9-]+\\.(?:sjv\\.io|7tiv\\.net|pxf\\.io|evyy\\.net|vzew\\.net)',
      '[a-z0-9-]+\\.app\\.link',
      '[a-z0-9-]+\\.onelink\\.me',
      'mavely\\.link',
    ].join('|') +
    ')$',
  'i',
);

// [host, path] — hosts that only count as short links on specific paths.
const SHORT_HOST_PATHS = [
  [/^m\.gifshow\.com$/i, /^\/s\/.+$/i],
  [/^www\.google\.com$/i, /^\/share\.google$/i],
  [/^www\.instagram\.com$/i, /^\/share\/.+$/i],
  [/^www\.threads\.(?:com|net)$/i, /^\/share\/.+$/i],
  [/^api\.pinterest\.com$/i, /^\/url_shortener\/.+$/i],
  [/^www\.reddit\.com$/i, /^\/r\/[^/]+\/s\/.+$/i],
  [/^search\.app$/i, /^\/.+$/i],
  [/^(?:www|m)\.tiktok\.com$/i, /^\/t\/.+$/i],
  [/^global\.oliveyoung\.com$/i, /^\/if\/rd\/?$/i],
  [/^(?:www\.)?expedia\.[a-z.]+$/i, /^\/affiliates?\/.+$/i],
  [/^(?:www\.)?hotels\.com$/i, /^\/affiliates?\/.+$/i],
  [/^(?:[a-z]+\.)?trip\.com$/i, /^\/t\/.+$/i],
  [/^api\.bestbuy\.com$/i, /^\/click\/.+$/i],
  // Impact "goto.<brand>.com/c/<partner>/<ad>/<program>" without a u= destination
  [/^goto\.[a-z0-9-]+\.com$/i, /^\/c\/\d+\/\d+\/\d+\/?$/i],
];

// Taobao: the page contains `var url = '...'` instead of a normal HTTP redirect.
export const TAOBAO_HOST = /^(?:[a-z]\.)?tb\.cn$/i;

// Affiliate-link landing pages that legitimately end on the shop's homepage.
// Hosts whose front page is a real destination (a shop's own subdomain, travel deep links).
export const HOMEPAGE_OK = /^(?:(?:www\.)?(?:expedia\.[a-z.]+|hotels\.com|iherb\.com)|(?!(?:www|m|h5|main|world|login)\.)[a-z0-9-]+\.(?:taobao|tmall)\.com)$/i;

export function isShortLink(href) {
  let u;
  try {
    u = new URL(href);
  } catch {
    return false;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  const host = u.hostname;
  if (SHORT_HOSTS.test(host) || TAOBAO_HOST.test(host)) return true;
  return SHORT_HOST_PATHS.some(([h, p]) => h.test(host) && p.test(u.pathname));
}

// Affiliate redirect links that already contain the real address in a parameter.
// The destination is read straight out of the link, so the affiliate link is never opened.
// [host, path (or null), parameter names in order of preference]
const WRAPPERS = [
  [/^(?:www\.)?awin1\.com$/i, /^\/(?:cread|awclick)\.php$/i, ['ued', 'p']],
  [/^(?:www\.)?(?:anrdoezrs\.net|jdoqocy\.com|tkqlhce\.com|dpbolvw\.net|kqzyfj\.com|qksrv\.net)$/i, null, ['url']],
  [/^goto\.[a-z0-9-]+\.com$/i, /^\/c\/\d+\/\d+\/\d+/i, ['u']],
  [/^[a-z0-9-]+\.(?:sjv\.io|7tiv\.net|pxf\.io|evyy\.net|vzew\.net)$/i, /^\/c\/\d+\/\d+\/\d+/i, ['u']],
  [/^(?:www\.)?ojrq\.net$/i, null, ['return']],
  [/^mavely\.link$/i, null, ['url']],
  [/^affiliate\.klook\.com$/i, null, ['k_site']],
  [/^hb\.afl\.rakuten\.co\.jp$/i, null, ['pc', 'm']],
  [/^pt\.afl\.rakuten\.co\.jp$/i, null, ['url']],
  [/^click\.linksynergy\.com$/i, null, ['murl', 'RD_PARM1']],
  [/^go\.skimresources\.com$/i, null, ['url']],
  [/^redirect\.viglink\.com$/i, null, ['u', 'out']],
  [/^(?:www\.)?shareasale\.com$/i, /^\/r\.cfm$/i, ['urllink']],
  [/^[a-z0-9-]+\.onelink\.me$/i, null, ['af_r', 'af_web_dp']],
  [/^(?:[a-z0-9-]+\.)?bttn\.io$/i, null, ['btn_url', 'btn_desktop_url', 'btn_mobile_url']],
  [/^global\.oliveyoung\.com$/i, /^\/partner\/gate\/?$/i, ['url']],
];

/** If `href` is an affiliate redirect with the destination inside it, return that destination. */
export function unwrapEmbedded(href) {
  let u;
  try {
    u = new URL(href);
  } catch {
    return null;
  }
  // Partnerize redirect.
  if (/^prf\.hn$/i.test(u.hostname)) {
    const m = /\/destination:([^/]+)/i.exec(u.pathname);
    return m ? absolutize(safeDecode(m[1]), u) : null;
  }
  for (const [host, path, params] of WRAPPERS) {
    if (!host.test(u.hostname) || (path && !path.test(u.pathname))) continue;
    for (const p of params) {
      const v = u.searchParams.get(p);
      const dest = v && absolutize(v, u);
      if (dest && dest !== u.href) return dest;
    }
  }
  return null;
}

/** Android app links ("intent://host/path?query#Intent;scheme=https;…;end") → normal web address. */
export function intentToWeb(location) {
  const m = /^intent:\/\/([^#]*)#Intent;(.*)$/i.exec(location || '');
  if (!m) return null;
  const scheme = (/(?:^|;)scheme=([a-z]+)/i.exec(m[2]) || [, 'https'])[1].toLowerCase();
  if (scheme !== 'https' && scheme !== 'http') {
    const fb = /(?:^|;)S\.browser_fallback_url=([^;]+)/i.exec(m[2]);
    return fb ? absolutize(safeDecode(fb[1])) : null;
  }
  return absolutize(`${scheme}://${m[1]}`);
}

function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function absolutize(v, base) {
  let s = String(v).trim();
  if (/^https?%3A/i.test(s)) s = safeDecode(s);
  if (/^www\./i.test(s)) s = 'https://' + s;
  try {
    const out = base && s.startsWith('/') ? new URL(s, base.origin) : new URL(s);
    return out.protocol === 'http:' || out.protocol === 'https:' ? out.href : null;
  } catch {
    return null;
  }
}

// Affiliate / creator-commission services, by the address a link passes through.
const SERVICES = [
  [/^urlgeni\.us$/i, null, 'URLgenius'],
  [/^mavely\.(?:app\.)?link$/i, null, 'Mavely'],
  [/^goto\.[a-z0-9-]+\.com$/i, /^\/c\/\d+/i, 'Impact'],
  [/\.(?:sjv\.io|7tiv\.net|pxf\.io|evyy\.net|vzew\.net)$/i, null, 'Impact'],
  [/^(?:www\.)?ojrq\.net$/i, null, 'Impact'],
  [/^partner\.tcgplayer\.com$/i, null, 'Impact'],
  [/^api\.bestbuy\.com$/i, /^\/click\//i, 'Impact'],
  [/^(?:www\.)?awin1\.com$/i, null, 'Awin'],
  [/^tidd\.ly$/i, null, 'Awin'],
  [/^(?:www\.)?(?:anrdoezrs\.net|jdoqocy\.com|tkqlhce\.com|dpbolvw\.net|kqzyfj\.com|qksrv\.net|emjcd\.com)$/i, null, 'CJ'],
  [/^cj\.dotomi\.com$/i, null, 'CJ'],
  [/^(?:a\.r10\.to|hb\.afl\.rakuten\.co\.jp|pt\.afl\.rakuten\.co\.jp)$/i, null, 'Rakuten Affiliate'],
  [/^click\.linksynergy\.com$/i, null, 'Rakuten Advertising'],
  [/\.onelink\.me$/i, null, 'AppsFlyer'],
  [/^(?:invl\.io|invol\.co)$/i, null, 'Involve Asia'],
  [/^rstyle\.me$/i, null, 'LTK'],
  [/^c-linx\.com$/i, null, 'creator link (c-linx)'],
  [/^ystyle\.co$/i, null, 'YesStyle Influencer'],
  [/^vana\.ly$/i, null, 'Stylevana Influencer'],
  [/^(?:s\.click|a)\.aliexpress\.com$/i, null, 'AliExpress Affiliate'],
  [/^link\.coupang\.com$/i, null, 'Coupang Partners'],
  [/^affiliate\.klook\.com$/i, null, 'Klook Affiliate'],
  [/^(?:www\.)?(?:expedia\.[a-z.]+|hotels\.com)$/i, /^\/affiliates?\//i, 'Expedia Group Affiliate'],
  [/^(?:[a-z]+\.)?trip\.com$/i, /^\/t\//i, 'Trip.com Affiliate'],
  [/^global\.oliveyoung\.com$/i, /^\/(?:if\/rd|partner\/gate)/i, 'Olive Young Affiliate'],
  [/^go\.skimresources\.com$/i, null, 'Skimlinks'],
  [/^redirect\.viglink\.com$/i, null, 'Sovrn'],
  [/^(?:www\.)?shareasale\.com$/i, null, 'ShareASale'],
  [/^prf\.hn$/i, null, 'Partnerize'],
  [/bttn\.io$/i, null, 'Button'],
];

/** Name of the affiliate service behind an address, or null. */
// Share addresses that forward to the full site and tag the visit as shared on the way.
const SHARE_ROUTES = [[/^youtu\.be$/i, /(^|\.)youtube\.com$/i]];
export function shareRoute(before, after) {
  try {
    const b = new URL(before).hostname;
    const a = new URL(after).hostname;
    return SHARE_ROUTES.some(([from, to]) => from.test(b) && to.test(a)) ? b : null;
  } catch {
    return null;
  }
}

export function affiliateService(href) {
  let u;
  try {
    u = new URL(href);
  } catch {
    return null;
  }
  for (const [h, p, name] of SERVICES) if (h.test(u.hostname) && (!p || p.test(u.pathname))) return name;
  return null;
}

// Creator storefront pages: the page itself credits the creator, so there is no clean version.
const STOREFRONTS = [
  [/^(?:www\.)?sephora\.com$/i, /^\/creators\/[^/]+/i],
  [/^(?:www\.)?shopmy\.us$/i, /^\/[^/]+\/?$/i],
  [/^(?:www\.)?ulta\.com$/i, /^\/community\/storefront\//i],
  [/^(?:www\.)?amazon\.[a-z.]+$/i, /^\/shop\/[^/]+/i],
  [/^(?:www\.)?shopltk\.com$/i, /^\/explore\/[^/]+/i],
];
export function isStorefront(href) {
  try {
    const u = new URL(href);
    return STOREFRONTS.some(([h, p]) => h.test(u.hostname) && p.test(u.pathname));
  } catch {
    return false;
  }
}

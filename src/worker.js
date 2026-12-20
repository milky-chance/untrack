// Untracker Web server (Cloudflare Worker).
// - Everything in public/ is served directly as the site.
// - POST /api/l {u}: returns the real address of an allowlisted short link as {u, h, e}.
//   Only allowlisted hosts (shortlinks.js) are ever fetched, redirects
//   are followed manually one hop at a time, and nothing is stored.
import { isShortLink, TAOBAO_HOST, HOMEPAGE_OK, unwrapEmbedded, intentToWeb } from '../public/shortlinks.js';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
// Some short links (trip.com) refuse desktop browsers; retry once as a phone.
const UA_MOBILE =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const MAX_HOPS = 12;
const MAX_BODY = 400_000;
const TIMEOUT_MS = 8000;
const REDIRECT = new Set([301, 302, 303, 307, 308]);
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    // Development uses HTTP on loopback. Keep HTTPS on deployed pages.
    if (url.protocol === 'http:' && !LOOPBACK.has(url.hostname) && !pathname.startsWith('/api/')) {
      url.protocol = 'https:';
      return Response.redirect(url.href, 301);
    }
    if (pathname === '/api/l') {
      // The browser calls this endpoint on the same origin.
      if (!fromOwnPage(request)) return json({ error: 'Not allowed' }, 403);
      // Per-visitor speed limit so nobody can drain the free quota or mass-scrape it.
      // The counter lives inside Cloudflare's rate limiter for a minute; nothing is stored or logged.
      if (env.EXPAND_LIMIT) {
        const { success } = await env.EXPAND_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' });
        if (!success) return json({ error: 'Too many links at once. Try again in a minute.' }, 429);
      }
      // Short field names on the wire (u = link, h = steps, e = message); same data as handleExpand.
      const res = await handleExpand(request);
      const d = await res.json();
      return json({ u: d.url, h: d.hops, e: d.error }, res.status);
    }
    if (pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404);
    return withSecurityHeaders(await env.ASSETS.fetch(request), request);
  },
};

// Browsers send Origin on POST and Sec-Fetch-Site on every request; both say whether the
// call came from our own page. (A script can fake them, so this is a fence, not a lock;
// the rate limit above covers the rest.)
export function fromOwnPage(request) {
  const origin = request.headers.get('origin');
  if (origin) return origin === new URL(request.url).origin;
  return request.headers.get('sec-fetch-site') === 'same-origin';
}

// Pages may only talk to the same origin: no third-party scripts, trackers or beacons,
// even if something got injected. Referrer is never sent, so sites you open from Untrack
// don't learn you came from here.
export const SECURITY_HEADERS = {
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; " +
    "connect-src 'self'; font-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; " +
    "base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'cross-origin-opener-policy': 'same-origin',
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
};

export function withSecurityHeaders(res, request) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.headers.set(k, v);
  if (!(out.headers.get('content-type') || '').includes('text/html')) return out;
  // no-transform: Cloudflare's edge must not add anything to our pages (it would otherwise
  // insert its own analytics script). It also stops the edge from compressing, so gzip here.
  const cc = out.headers.get('cache-control');
  out.headers.set('cache-control', cc ? `${cc}, no-transform` : 'no-transform');
  const gzip = /\bgzip\b/.test(request?.headers.get('accept-encoding') || '');
  if (!gzip || !out.body || out.headers.get('content-encoding')) return out;
  const headers = new Headers(out.headers);
  headers.set('content-encoding', 'gzip');
  headers.delete('content-length');
  headers.append('vary', 'Accept-Encoding');
  return new Response(out.body.pipeThrough(new CompressionStream('gzip')), {
    status: out.status,
    statusText: out.statusText,
    headers,
    encodeBody: 'manual',
  });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
    },
  });
}

async function readTarget(request) {
  if (request.method === 'GET') {
    const q = new URL(request.url).searchParams;
    return q.get('u') ?? q.get('url');
  }
  if (request.method === 'POST') {
    try {
      const body = await request.json();
      return (body && (body.u ?? body.url)) ?? null;
    } catch {
      return null;
    }
  }
  return undefined;
}

const followable = (href) => isShortLink(href) || !!unwrapEmbedded(href);

function toUrl(v, base) {
  try {
    const u = new URL(v, base);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u : null;
  } catch {
    return null;
  }
}

async function get(href, ua) {
  return fetch(href, {
    method: 'GET',
    redirect: 'manual',
    headers: { 'user-agent': ua, accept: 'text/html,*/*;q=0.8', 'accept-language': 'en-US,en;q=0.9', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'none', 'upgrade-insecure-requests': '1' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

// Short-link pages that only link to the next step (no redirect at all).
const BODY_LINKS = [[/^onelink\.shein\.com$/i, /https:\/\/[a-z0-9.-]*shein\.[a-z.]+\/ark\/default\?onelink=[^"'<>\s]+/i]];

// The short link points at nothing anymore (404 page, JSON "not found", closed offer).
const looksDead = (status, body) =>
  status === 404 ||
  status === 410 ||
  /(?:404 not found|could not be found|link (?:is )?(?:not found|expired|invalid)|is not available)/i.test(body.slice(0, 20000));

// Pages that redirect with a meta refresh or a script instead of an HTTP redirect.
function redirectInBody(body, base) {
  for (const [host, re] of BODY_LINKS) {
    const m = host.test(base.hostname) && re.exec(body);
    const next = m && toUrl(m[0].replace(/&amp;/g, '&'), base);
    if (next) return next;
  }
  const pats = [
    /var url = '([^']+)';/,
    /http-equiv=["']?refresh["']?[^>]*?content=["'][^"']*?url=([^"'>]+)/i,
    /(?:window\.|document\.|top\.)?location(?:\.href)?\s*=\s*\\?["']([^"'\\]+)\\?["']/i,
    /location\.(?:replace|assign)\(\s*["']([^"']+)["']/i,
  ];
  for (const re of pats) {
    const m = re.exec(body);
    if (!m) continue;
    const next = toUrl(m[1].replace(/&amp;/g, '&').trim(), base);
    if (next && next.href !== base.href) return next;
  }
  return null;
}

export async function handleExpand(request) {
  const target = await readTarget(request);
  if (target === undefined) return json({ error: 'Method not allowed' }, 405);
  if (typeof target !== 'string' || !target || target.length > 2048) {
    return json({ error: 'Invalid link' }, 400);
  }
  let start;
  try {
    start = new URL(target);
  } catch {
    return json({ error: 'Invalid link' }, 400);
  }
  if (!followable(start.href)) {
    return json({ url: start.href, hops: [], error: "This link couldn't be cleaned. The original is kept." }, 403);
  }

  const hops = [];
  let current = start;
  let lastStatus = 0;
  let dead = false;
  while (followable(current.href)) {
    if (hops.length >= MAX_HOPS) {
      return json({ url: start.href, hops, error: "This link couldn't be cleaned. The original is kept." });
    }
    // Affiliate redirect with the destination inside: read it, don't open it.
    const inner = toUrl(unwrapEmbedded(current.href) || '');
    if (inner) {
      hops.push(inner.href);
      current = inner;
      continue;
    }
    let res;
    try {
      res = await get(current.href, UA);
      if (!REDIRECT.has(res.status) && res.status >= 400) {
        try {
          await res.body?.cancel();
        } catch {}
        res = await get(current.href, UA_MOBILE);
      }
    } catch {
      return json({ url: start.href, hops, error: "This link couldn't be cleaned right now. The original is kept." });
    }
    lastStatus = res.status;

    let next = null;
    if (REDIRECT.has(res.status)) {
      const location = res.headers.get('location');
      if (location) next = /^intent:/i.test(location) ? toUrl(intentToWeb(location) || '') : toUrl(location, current);
    } else {
      const body = (await res.text()).slice(0, MAX_BODY);
      if (res.status === 200) next = redirectInBody(body, current);
      if (!next && looksDead(res.status, body)) dead = true;
    }
    if (res.body && !res.bodyUsed) {
      try {
        await res.body.cancel();
      } catch {}
    }
    if (!next || next.href === current.href) break;
    hops.push(next.href);
    current = next;
  }

  if (dead) {
    return json({ url: start.href, hops, error: 'This link no longer works. The page is gone or the offer has ended. The original is kept.' });
  }
  if (hops.length === 0) {
    return json({ url: start.href, hops, error: "This link couldn't be cleaned. The original is kept." });
  }
  // Still on a short-link host (e.g. shope.ee/error_page) = not expanded.
  if (followable(current.href)) {
    return json({ url: start.href, hops, error: "This link is invalid or has expired. The original is kept." });
  }
  // TikTok no longer reveals short links outside its app: it sends every visitor to the homepage
  // (or, from some regions, to a "not available here" page such as /hk/about). Never hand that back as clean.
  const tiktokDeadEnd = /(^|\.)tiktok\.com$/i.test(current.hostname) && /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:about|login|foryou)?\/?$/i.test(current.pathname);
  if (tiktokDeadEnd && start.pathname.length > 1) {
    return json({
      url: start.href,
      hops,
      error: "TikTok doesn't reveal where this link goes outside its app, so it can't be cleaned here. As it is, it still carries the code that shows who shared it.",
    });
  }
  // Short links whose content is gone redirect to the homepage.
  // Never replace the user's link with a homepage — return the original + a warning.
  if (current.pathname === '/' && start.pathname.length > 1 && !HOMEPAGE_OK.test(current.hostname)) {
    return json({
      url: start.href,
      hops,
      error: "This link doesn't lead to its post anymore. It may be private or deleted, so it can't be cleaned. As it is, it still carries the code that shows who shared it.",
    });
  }
  return json({ url: current.href, hops });
}

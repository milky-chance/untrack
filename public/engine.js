// Untracker web engine: find links in text, run the rules one by one,
// then replace each link with its clean version. Logic follows Untracker.kt.
import { isShortLink, unwrapEmbedded, affiliateService, isStorefront, shareRoute } from './shortlinks.js';

/* ---------------- find links in text ---------------- */

const STOP = '\\s<>"\'`\\u3000-\\u303f\\uff00-\\uffef';
const LABEL = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';
const SCHEME_URL = `https?:\\/\\/[^${STOP}]+`;
const WWW_URL = `www\\.(?:${LABEL}\\.)+[a-z]{2,24}(?:[\\/?#][^${STOP}]*)?`;
const BARE_URL = `(?:${LABEL}\\.)+[a-z]{2,24}\\/[^${STOP}]*`;
const URL_RE = new RegExp(`${SCHEME_URL}|${WWW_URL}|${BARE_URL}`, 'gi');

const PAIRS = { ')': '(', ']': '[', '}': '{' };
const count = (s, ch) => s.split(ch).length - 1;

function trimTrailing(s) {
  for (;;) {
    const c = s[s.length - 1];
    if (c && '.,;:!?\'"*'.includes(c)) {
      s = s.slice(0, -1);
    } else if (c && PAIRS[c] && count(s, PAIRS[c]) < count(s, c)) {
      s = s.slice(0, -1);
    } else {
      return s;
    }
  }
}

export function findUrls(text) {
  const found = [];
  URL_RE.lastIndex = 0;
  let m;
  while ((m = URL_RE.exec(text))) {
    const start = m.index;
    let raw = trimTrailing(m[0]);
    const hasScheme = /^https?:\/\//i.test(raw);
    if (!hasScheme) {
      // Skip email addresses, mid-word matches and other schemes (rtsp://, ftp://).
      const before = text.slice(Math.max(0, start - 3), start);
      if (/[a-z0-9@._\-/:]$/i.test(before) || before.endsWith('://')) continue;
    }
    let url;
    try {
      const u = new URL(hasScheme ? raw : 'http://' + raw);
      if (!u.hostname.includes('.')) continue;
      url = u.href;
    } catch {
      continue;
    }
    found.push({ start, end: start + raw.length, raw, hasScheme, url });
  }
  return found;
}

/* ---------------- `$` helpers (same as the Android app) ---------------- */

const reCache = new Map();
function full(pattern) {
  let re = reCache.get(pattern);
  if (!re) {
    re = new RegExp(`^(?:${pattern})$`, 'i');
    reCache.set(pattern, re);
  }
  return re;
}

function safeDecode(s, plusAsSpace = false) {
  if (plusAsSpace) s = s.replace(/\+/g, ' ');
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function splitQuery(search) {
  if (!search || search === '?') return [];
  return search
    .slice(1)
    .split('&')
    .filter(Boolean)
    .map((part) => {
      const eq = part.indexOf('=');
      const k = eq < 0 ? part : part.slice(0, eq);
      const v = eq < 0 ? '' : part.slice(eq + 1);
      return { part, k, v };
    });
}

function filterQuery(url, keyPattern, valuePattern, retain) {
  const u = new URL(url);
  const keyRe = keyPattern == null ? null : full(keyPattern);
  const valueRe = valuePattern == null ? null : full(valuePattern);
  const kept = splitQuery(u.search).filter(({ k, v }) => {
    const matches =
      (keyRe == null || keyRe.test(safeDecode(k))) &&
      (valueRe == null || valueRe.test(safeDecode(v)));
    return retain ? matches : !matches;
  });
  u.search = kept.length ? '?' + kept.map((p) => p.part).join('&') : '';
  return u.href;
}

function makeHelpers(ctx) {
  return {
    matches(url, hostPattern, pathPattern, queryPattern, fragmentPattern) {
      const u = new URL(url);
      if (hostPattern != null && !full(hostPattern).test(u.hostname)) return false;
      if (pathPattern != null && !full(pathPattern).test(u.pathname)) return false;
      const q = u.search ? u.search.slice(1) : null;
      if (queryPattern != null && q != null && !full(queryPattern).test(q)) return false;
      const f = u.hash ? u.hash.slice(1) : null;
      if (fragmentPattern != null && f != null && !full(fragmentPattern).test(f)) return false;
      return true;
    },
    getHost: (url) => new URL(url).hostname,
    getEncodedPath: (url) => new URL(url).pathname,
    getEncodedQuery(url) {
      const s = new URL(url).search;
      return s ? s.slice(1) : null;
    },
    getQueryParameter(url, key) {
      const hit = splitQuery(new URL(url).search).find(({ k }) => safeDecode(k, true) === key);
      return hit ? safeDecode(hit.v, true) : null;
    },
    getEncodedFragment(url) {
      const h = new URL(url).hash;
      return h ? h.slice(1) : null;
    },
    setHost(url, host) {
      const u = new URL(url);
      u.hostname = host;
      return u.href;
    },
    setEncodedPath(url, path) {
      const u = new URL(url);
      u.pathname = path;
      return u.href;
    },
    setEncodedQuery(url, query) {
      const u = new URL(url);
      u.search = query == null || query === '' ? '' : '?' + query;
      return u.href;
    },
    setEncodedFragment(url, fragment) {
      const u = new URL(url);
      u.hash = fragment == null || fragment === '' ? '' : '#' + fragment;
      return u.href;
    },
    removeQueryParameters: (url, keyPattern, valuePattern) =>
      filterQuery(url, keyPattern, valuePattern, false),
    retainQueryParameters: (url, keyPattern, valuePattern) =>
      filterQuery(url, keyPattern, valuePattern, true),
    // Affiliate redirect that carries its destination inside (awin p=, Impact u=, CJ url=, …): read it out.
    unwrap(url) {
      let out = null;
      for (let i = 0, next = url; i < 6 && (next = unwrapEmbedded(next)); i++) out = next;
      return out;
    },
    async expand(url) {
      if (!isShortLink(url)) return url;
      if (!ctx.expand) {
        ctx.warnings.push("This link couldn't be cleaned right now. The original is kept.");
        return url;
      }
      const r = await ctx.expand(url);
      if (r && r.error) ctx.warnings.push(r.error);
      ctx.hops = [url, ...((r && !r.error && r.hops) || [])];
      return (r && r.url) || url;
    },
    fetch() {
      throw new Error('$.fetch is not available on the web.');
    },
  };
}

/* ---------------- run rules ---------------- */

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const fnCache = new Map();

export function compileRule(script) {
  let fn = fnCache.get(script);
  if (!fn) {
    fn = new AsyncFunction('url', '$', script);
    fnCache.set(script, fn);
  }
  return fn;
}

function paramKeys(href) {
  try {
    return splitQuery(new URL(href).search).map(({ k }) => safeDecode(k));
  } catch {
    return [];
  }
}

// Like diffKeys, but keeps the (decoded) values so the UI can show what each tracker carried.
function diffParams(before, after) {
  let left = [];
  try {
    left = splitQuery(new URL(after).search).map(({ part }) => part);
  } catch {}
  const removed = [];
  let parts = [];
  try {
    parts = splitQuery(new URL(before).search);
  } catch {}
  for (const { part, k, v } of parts) {
    const i = left.indexOf(part);
    if (i >= 0) left.splice(i, 1);
    else removed.push({ k: safeDecode(k), v: safeDecode(v, true) });
  }
  // key=value pieces cut out of the path itself
  try {
    const segs = (href) => new URL(href).pathname.split('/').map((x) => safeDecode(x));
    const kept = segs(after);
    for (const seg of segs(before)) {
      const i = kept.indexOf(seg);
      if (i >= 0) {
        kept.splice(i, 1);
        continue;
      }
      const m = /^[&;]?([A-Za-z_][\w.-]*)=(.*)$/.exec(seg);
      if (m) removed.push({ k: m[1], v: m[2], inPath: true });
    }
  } catch {}
  return removed;
}

function hostOf(href) {
  try {
    return new URL(href).hostname;
  } catch {
    return '';
  }
}

function diffKeys(before, after) {
  const left = paramKeys(after);
  const removed = [];
  for (const k of paramKeys(before)) {
    const i = left.indexOf(k);
    if (i >= 0) left.splice(i, 1);
    else removed.push(k);
  }
  return removed;
}

const UNWRAP_RULE = 'web-affiliate-redirects';

export async function untrackUrl(url, rules, options = {}) {
  const ctx = { expand: options.expand, warnings: [] };
  const $ = makeHelpers(ctx);
  const steps = [];
  for (const rule of rules) {
    let result;
    try {
      // Production builds ship rules as real functions (rule.fn); source/tests use the script text.
      result = await (rule.fn || compileRule(rule.script))(url, $);
    } catch (err) {
      ctx.warnings.push("Part of this link couldn't be cleaned.");
      continue;
    }
    if (typeof result !== 'string' || !result) continue;
    let next;
    try {
      next = new URL(result).href;
    } catch {
      ctx.warnings.push("Part of this link couldn't be cleaned.");
      continue;
    }
    const hops = ctx.hops;
    ctx.hops = null;
    if (next !== url) {
      let removedParams = diffParams(url, next);
      // A short link's own ID (?cc, ?su) isn't a tracker; an unwrapped redirect's destination (u=, url=) isn't either.
      if (hops) removedParams = [];
      else if (rule.id === UNWRAP_RULE) removedParams = removedParams.filter((p) => !/^(https?:\/\/|\/)/i.test(p.v || ''));
      // Went through affiliate services on the way? Count that as one tracker the user skipped.
      const chain = hops || (rule.id === UNWRAP_RULE ? [url] : []);
      const services = [...new Set(chain.map(affiliateService).filter(Boolean))];
      if (services.length) removedParams.unshift({ k: 'affiliate redirect', v: services.join(' → '), kind: 'redirect' });
      const route = hops ? null : shareRoute(url, next);
      if (route) removedParams.unshift({ k: route, v: route, kind: 'route' });
      steps.push({ ruleId: rule.id, before: url, after: next, removed: diffKeys(url, next), removedParams, hops: hops || undefined });
      url = next;
    }
  }
  return { url, steps, warnings: ctx.warnings };
}

export async function untrack(text, rules, options = {}) {
  const found = findUrls(text);
  const processed = await Promise.all(found.map((f) => untrackUrl(f.url, rules, options)));
  const segments = [];
  const links = [];
  let cursor = 0;
  found.forEach((f, i) => {
    const r = processed[i];
    const changed = r.url !== f.url;
    let clean = f.raw;
    if (changed) {
      clean = r.url;
      if (!f.hasScheme && clean.startsWith('http://')) clean = clean.slice(7);
    }
    if (f.start > cursor) segments.push({ type: 'text', value: text.slice(cursor, f.start) });
    segments.push({ type: 'link', value: clean, changed, href: changed ? r.url : f.url });
    cursor = f.end;
    const removed = r.steps.flatMap((s) => s.removed);
    const removedParams = r.steps.flatMap((s) => s.removedParams.map((p) => ({ ...p, ruleId: s.ruleId, host: hostOf(s.before) })));
    links.push({
      original: f.raw,
      clean,
      href: changed ? r.url : f.url,
      changed,
      steps: r.steps,
      removed,
      removedParams,
      storefront: isStorefront(changed ? r.url : f.url),
      warnings: r.warnings,
    });
  });
  if (cursor < text.length) segments.push({ type: 'text', value: text.slice(cursor) });
  return { text: segments.map((s) => s.value).join(''), segments, links };
}

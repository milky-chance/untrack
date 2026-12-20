import { untrack, findUrls } from './engine.js';
import { BUILTIN_RULES } from './rules.js';
import { CATEGORIES, countTrackers, describe } from './explain.js';

// Rules UI is hidden: every visitor always gets the built-in defaults.
const byId = (id) => document.getElementById(id);
const el = {
  input: byId('input'),
  paste: byId('paste'),
  clear: byId('clear'),
  status: byId('status'),
  output: byId('output'),
  copy: byId('copy'),
  share: byId('share'),
  open: byId('open'),
  details: byId('details'),
  tally: byId('tally'),
  links: byId('links'),
  toast: byId('toast'),
  install: byId('install'),
  installBtn: byId('install-btn'),
  resultWarn: byId('result-warn'),
};

const EXAMPLE =
  'Watch this https://youtu.be/dQw4w9WgXcQ?si=demo&t=42 and read https://en.wikipedia.org/wiki/Privacy?utm_source=demo&utm_medium=share&fbclid=sample';

/* ---------------- rules ---------------- */

const allRules = () => BUILTIN_RULES;

/* ---------------- link check ---------------- */

async function expand(url) {
  try {
    const res = await fetch('/api/l', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ u: url }),
    });
    const d = await res.json().catch(() => ({}));
    const data = { url: d.u, hops: d.h, error: d.e };
    if (!res.ok && !data.url) return { url, error: data.error || "This link couldn't be cleaned right now. The original is kept." };
    return data;
  } catch {
    return { url, error: "You seem to be offline, so this link couldn't be cleaned. The original is kept." };
  }
}

/* ---------------- processing ---------------- */

let runId = 0;
let lastText = '';
let lastLinks = [];

function setStatus(kind, text) {
  el.status.className = 'status' + (kind ? ' ' + kind : '');
  el.status.replaceChildren();
  if (text) {
    const dot = document.createElement('span');
    dot.className = 'dot';
    el.status.append(dot, text);
  }
}

function renderEmpty() {
  lastText = '';
  lastLinks = [];
  el.output.className = 'output empty';
  el.output.replaceChildren();
  const p = document.createElement('p');
  p.textContent = 'The clean version of your text will appear here, ready to copy.';
  const ex = document.createElement('button');
  ex.type = 'button';
  ex.className = 'example';
  const b = document.createElement('b');
  b.textContent = 'Try an example';
  ex.append(b, EXAMPLE);
  ex.addEventListener('click', () => {
    el.input.value = EXAMPLE;
    run();
  });
  el.output.append(p, ex);
  setStatus('', '');
  el.copy.disabled = true;
  el.copy.classList.remove('quiet');
  el.resultWarn.hidden = true;
  el.share.disabled = true;
  el.open.hidden = true;
  el.details.hidden = true;
}

async function run({ autoCopy = false } = {}) {
  const text = el.input.value;
  const id = ++runId;
  if (!text.trim()) return renderEmpty();
  setStatus('busy', 'Cleaning…');
  const rules = allRules().filter((r) => r.enabled);
  let result;
  try {
    result = await untrack(text, rules, { expand });
  } catch (err) {
    if (id === runId) setStatus('warn', "Something went wrong. Try again.");
    return;
  }
  if (id !== runId) return; // input changed in the meantime
  render(result);
  if (autoCopy && result.links.length) copy({ quiet: true });
}

// Clickable result links. Only http(s); opens in a new tab and sends no referrer.
function linkTo(href, text, cls) {
  let ok = false;
  try {
    ok = /^https?:$/.test(new URL(href).protocol);
  } catch {}
  const n = document.createElement(ok ? 'a' : 'span');
  n.className = cls;
  n.textContent = text;
  if (ok) {
    n.href = href;
    n.target = '_blank';
    n.rel = 'noopener noreferrer';
  }
  return n;
}

function render(result) {
  lastText = result.text;
  lastLinks = result.links;
  const { links } = result;

  el.output.className = 'output';
  el.output.replaceChildren();
  for (const seg of result.segments) {
    if (seg.type === 'text') {
      el.output.append(seg.value);
    } else {
      el.output.append(linkTo(seg.href, seg.value, 'lnk' + (seg.changed ? ' changed' : '')));
    }
  }

  const changed = links.filter((l) => l.changed).length;
  const removed = links.reduce((n, l) => n + countTrackers(l.removedParams), 0);
  const warnings = links.reduce((n, l) => n + l.warnings.length, 0);
  const stuck = links.filter(isStuck).length;
  if (!links.length) setStatus('', 'No links found');
  else if (stuck && !changed) setStatus('warn', links.length > 1 ? "These links couldn't be cleaned" : "This link couldn't be cleaned");
  else if (stuck) setStatus('warn', `${changed}/${links.length} cleaned · ${stuck} not cleaned`);
  else if (warnings) setStatus('warn', `${changed}/${links.length} cleaned · ${warnings} warning${warnings > 1 ? 's' : ''}`);
  else if (!changed) setStatus('ok', links.length > 1 ? 'All links already clean' : 'Link already clean');
  else {
    const parts = [`${changed} link${changed > 1 ? 's' : ''} cleaned`];
    if (removed) parts.push(`${removed} tracker${removed > 1 ? 's' : ''} removed`);
    setStatus('ok', parts.join(' · '));
  }

  el.copy.disabled = !links.length;
  el.share.disabled = !links.length;
  // Nothing could be cleaned: the main button must not look like "here is your clean link".
  el.copy.classList.toggle('quiet', !!links.length && !changed && stuck > 0);
  // Say why right where people copy, not only further down the page.
  const stuckLinks = links.filter(isStuck);
  el.resultWarn.hidden = !stuckLinks.length;
  el.resultWarn.textContent = stuckLinks.length ? (stuckLinks.length > 1 ? `${stuckLinks.length} links weren't cleaned. ` : '') + stuckLinks[0].warnings[0] : '';
  if (links.length === 1) {
    el.open.hidden = false;
    el.open.href = links[0].href;
  } else {
    el.open.hidden = true;
  }
  renderDetails(links);
}

function renderOriginal(link) {
  const div = document.createElement('div');
  div.className = 'orig';
  const expanded = link.steps.some((s) => s.ruleId === 'a925a9f0-84bb-46eb-bea2-1bded576d8c9');
  let o, c;
  try {
    o = new URL(/^https?:\/\//i.test(link.original) ? link.original : 'http://' + link.original);
    c = new URL(link.href);
  } catch {}
  if (!o || !c || expanded || o.host !== c.host || o.pathname !== c.pathname) {
    div.textContent = link.original;
    if (link.changed) div.classList.add('gone');
    return div;
  }
  // Strike through only what was removed (tracking params / fragment).
  const keep = new Set(c.search.slice(1).split('&').filter(Boolean));
  const head = link.original.match(/^[^?#]*/)[0];
  div.append(head);
  const parts = o.search.slice(1).split('&').filter(Boolean);
  let first = true;
  for (const p of parts) {
    const sep = first ? '?' : '&';
    first = false;
    if (keep.has(p)) {
      div.append(sep + p);
    } else {
      const d = document.createElement('del');
      d.textContent = sep + p;
      div.append(d);
    }
  }
  if (o.hash) {
    if (c.hash === o.hash) div.append(o.hash);
    else {
      const d = document.createElement('del');
      d.textContent = o.hash;
      div.append(d);
    }
  }
  return div;
}

const EXPAND_RULE = 'a925a9f0-84bb-46eb-bea2-1bded576d8c9';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function make(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

// A link we could not clean (it still carries its tracking) must never be called "already clean".
const isStuck = (l) => !l.changed && l.warnings.length > 0;

function renderTally(links) {
  const removed = links.reduce((n, l) => n + countTrackers(l.removedParams), 0);
  const stuck = links.filter(isStuck).length;
  const settings = links.reduce((n, l) => n + l.removedParams.length, 0) - removed;
  const changed = links.filter((l) => l.changed).length;
  const box = el.tally;
  box.replaceChildren();
  box.hidden = !links.length;
  if (!links.length) return;

  const top = make('div', 'tally-top');
  if (stuck && !removed && stuck === links.filter((l) => !l.changed).length && !links.some((l) => l.changed)) {
    top.append(make('div', 'tally-num warn', '!'));
    const t = make('div', 'tally-text');
    t.append(make('b', null, 'Not cleaned'));
    t.append(make('span', null, stuck > 1 ? 'These links still carry their tracking' : 'This link still carries its tracking'));
    top.append(t);
  } else if (removed) {
    top.append(make('div', 'tally-num', String(removed)));
    const t = make('div', 'tally-text');
    t.append(make('b', null, removed === 1 ? 'tracker removed' : 'trackers removed'));
    t.append(make('span', null, `from ${plural(links.length - stuck, 'link')}` + (stuck ? ` · ${stuck} not cleaned` : '')));
    top.append(t);
  } else {
    top.append(make('div', 'tally-num ok', '✓'));
    const t = make('div', 'tally-text');
    t.append(make('b', null, changed ? 'Link cleaned' : links.length > 1 ? 'All links already clean' : 'Already clean'));
    t.append(make('span', null, changed ? 'No trackers, but the address was tidied' : 'Nothing to remove'));
    top.append(t);
  }
  box.append(top);

}

// Each kind of tracker as the question it answers for the site, plus this link's own answer.
const ASK = {
  commission: 'Who earns a cut',
  sharer: 'Who sent it to you',
  adclick: 'Which ad you came from',
  context: 'How it was shared',
  campaign: 'Which campaign sent you',
  device: 'Your device or test group',
  analytics: 'Your visit ID',
  other: 'Other tracking',
};
const TOLD_ORDER = ['commission', 'sharer', 'adclick', 'context', 'campaign', 'device', 'analytics', 'other'];
const namesId = (s) => /\d{3,}|"/.test(s);

function toldRows(link) {
  const byCat = new Map();
  for (const p of link.removedParams) {
    const d = describe(p);
    if (d.cat === 'setting') continue;
    if (!byCat.has(d.cat)) byCat.set(d.cat, []);
    byCat.get(d.cat).push(d);
  }
  return TOLD_ORDER.filter((c) => byCat.has(c)).map((cat) => {
    const ds = byCat.get(cat);
    const pick = ds.find((d) => d.detail && namesId(d.detail)) || ds.find((d) => d.detail && d.specific) || ds.find((d) => d.detail);
    let answer = (pick && pick.detail) || CATEGORIES[cat].text;
    answer = answer.split('. This account')[0];
    if (!/[.!?]$/.test(answer)) answer += '.';
    return { cat, answer };
  });
}

function hostOf(link) {
  try {
    return new URL(link.href).hostname.replace(/^www\./, '');
  } catch {
    return link.clean;
  }
}

// The link as it arrived (after opening a short link), with every tracking part painted in.
function renderXray(link) {
  const expandStep = link.steps.find((s) => s.ruleId === EXPAND_RULE);
  const full = expandStep ? expandStep.after : link.original;
  const cats = new Map(link.removedParams.map((p) => [p.k, describe(p).cat]));
  const box = make('div', 'xray');
  const q = full.indexOf('?');
  const head = q < 0 ? full : full.slice(0, q);
  const route = link.removedParams.find((p) => p.kind === 'route');
  const at = route ? head.indexOf('//' + route.v + '/') : -1;
  if (at >= 0) {
    const mark = make('span', 'xt', route.v);
    mark.style.setProperty('--c', CATEGORIES.context.color);
    box.append(make('span', 'xk', head.slice(0, at + 2)), mark, make('span', 'xk', head.slice(at + 2 + route.v.length)));
  } else box.append(make('span', 'xk', head));
  if (q < 0) return box;
  full
    .slice(q + 1)
    .split('&')
    .forEach((seg, n) => {
      let key = seg.split('=')[0];
      try {
        key = decodeURIComponent(key.replace(/\+/g, ' '));
      } catch {}
      const cat = cats.get(key);
      const span = make('span', cat ? (cat === 'setting' ? 'xt set' : 'xt') : 'xk', (n ? '&' : '?') + seg);
      if (cat && cat !== 'setting') span.style.setProperty('--c', CATEGORIES[cat].color);
      box.append(span);
    });
  return box;
}

function renderDetails(links) {
  el.links.replaceChildren();
  el.details.hidden = !links.length;
  renderTally(links);
  links.forEach((link) => {
    const li = make('li', 'lk');
    const n = countTrackers(link.removedParams);

    const top = make('div', 'lk-top');
    top.append(make('span', 'lk-host', hostOf(link)));
    if (isStuck(link)) top.append(make('span', 'lk-n stuck', 'not cleaned'));
    else top.append(make('span', 'lk-n', n ? plural(n, 'tracker') : link.changed ? 'cleaned' : 'already clean'));
    li.append(top);

    // What the link would have told them, one plain answer per kind of tracker
    const rows = toldRows(link);
    if (rows.length) {
      li.append(make('p', 'lk-said', 'This link would have told them:'));
      const ul = make('ul', 'told');
      for (const r of rows) {
        const item = make('li');
        item.style.setProperty('--c', CATEGORIES[r.cat].color);
        const text = make('span');
        text.append(make('b', null, `${ASK[r.cat]}.`), ` ${r.answer}`);
        item.append(make('i'), text);
        ul.append(item);
      }
      li.append(ul);
    }

    // "See the link": the original painted in, the clean result, and anything else that changed
    const more = make('div', 'lk-more');
    more.hidden = true;
    more.append(renderXray(link));
    if (link.changed) {
      const cl = make('div', 'clean');
      cl.append(linkTo(link.href, link.clean, 'clean-a'));
      more.append(cl);
    }
    for (const step of link.steps) {
      if (step.ruleId === EXPAND_RULE) continue;
      let b, a;
      try {
        b = new URL(step.before);
        a = new URL(step.after);
      } catch {
        continue;
      }
      const row = make('div', 'rewrite');
      if (b.pathname !== a.pathname && step.removedParams.some((p) => p.inPath || p.kind === 'route')) continue;
      if (b.pathname !== a.pathname) {
        row.append(make('b', null, 'Tracking removed from the address itself. '));
        row.append(make('span', 'mono', decodeURI(b.pathname)), ' became ', make('span', 'mono', decodeURI(a.pathname)), '.');
      } else if (b.hash && b.hash !== a.hash) {
        row.append(make('b', null, 'Tracking removed after the #. '), make('span', 'mono', b.hash.length > 40 ? b.hash.slice(0, 34) + '…' : b.hash));
      } else continue;
      more.append(row);
    }
    if (link.changed) {
      const btn = make('button', 'lk-why', 'See the link');
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', () => {
        const open = more.hidden;
        more.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
        btn.textContent = open ? 'Hide the link' : 'See the link';
      });
      li.append(btn, more);
    }

    if (link.storefront) {
      li.append(make('div', 'from', "This is a creator's storefront page. The page itself credits the creator when you buy from it, so there is no clean version of this link."));
    } else if (!link.changed && !link.warnings.length) li.append(make('div', 'from', 'No tracking found in this link.'));
    for (const w of link.warnings) li.append(make('div', 'warn-line', w));

    el.links.append(li);
  });
}

/* ---------------- copy / share / paste ---------------- */

let toastTimer;
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.toast.hidden = true), 2200);
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {}
  ta.remove();
  return ok;
}

let copiedTimer;
async function copy({ quiet = false } = {}) {
  if (!lastText) return;
  let ok = false;
  try {
    await navigator.clipboard.writeText(lastText);
    ok = true;
  } catch {
    ok = !quiet && fallbackCopy(lastText);
  }
  if (!ok) {
    if (!quiet) toast("Couldn't copy. Long-press the result to copy it.");
    return;
  }
  const label = el.copy.querySelector('span');
  el.copy.classList.add('copied');
  label.textContent = 'Copied';
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => {
    el.copy.classList.remove('copied');
    label.textContent = 'Copy result';
  }, 1800);
  toast(quiet ? 'Clean link copied' : 'Copied');
}

el.copy.addEventListener('click', () => copy());

if (navigator.share) {
  el.share.hidden = false;
  el.share.addEventListener('click', async () => {
    if (!lastText) return;
    try {
      await navigator.share({ text: lastText });
    } catch {}
  });
}

el.paste.addEventListener('click', async () => {
  try {
    const t = await navigator.clipboard.readText();
    if (!t) return toast('Clipboard is empty');
    el.input.value = t;
    run();
  } catch {
    el.input.focus();
    toast('Clipboard access blocked. Paste with Ctrl+V or long-press.');
  }
});

el.clear.addEventListener('click', () => {
  el.input.value = '';
  el.input.focus();
  run();
});

let debounce;
el.input.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(run, 220);
});
el.input.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    copy();
  }
});


/* ---------------- donate (crypto) — only present when donate.json has addresses ---------------- */

const donate = byId('donate');

function openDonate() {
  if (!donate) return;
  if (!donate.open) donate.showModal();
}
if (donate) {
  byId('donate-open')?.addEventListener('click', openDonate);
  byId('donate-close').addEventListener('click', () => donate.close());
  // click on the dimmed backdrop closes the sheet
  donate.addEventListener('click', (e) => {
    if (e.target === donate) donate.close();
  });
  donate.addEventListener('close', () => {
    if (location.hash === '#donate') history.replaceState(null, '', location.pathname + location.search);
  });
  for (const tab of donate.querySelectorAll('.dn-tab')) {
    tab.addEventListener('click', () => {
      for (const t of donate.querySelectorAll('.dn-tab')) t.setAttribute('aria-selected', String(t === tab));
      for (const p of donate.querySelectorAll('.dn-panel')) p.hidden = p.dataset.coin !== tab.dataset.coin;
    });
  }
  for (const btn of donate.querySelectorAll('.dn-copy')) {
    btn.addEventListener('click', async () => {
      const addr = btn.dataset.addr;
      let ok = false;
      try {
        await navigator.clipboard.writeText(addr);
        ok = true;
      } catch {
        ok = fallbackCopy(addr);
      }
      const label = btn.querySelector('span');
      if (!ok) return toast("Couldn't copy. Long-press the address to copy it.");
      btn.classList.add('copied');
      label.textContent = 'Address copied';
      setTimeout(() => {
        btn.classList.remove('copied');
        label.textContent = 'Copy address';
      }, 1800);
    });
  }
  if (location.hash === '#donate') openDonate();
  window.addEventListener('hashchange', () => {
    if (location.hash === '#donate') openDonate();
  });
}

/* ---------------- install (PWA) + receive from the Share menu ---------------- */

let installEvent = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  el.install.hidden = false;
});
el.installBtn.addEventListener('click', async () => {
  if (!installEvent) return;
  installEvent.prompt();
  await installEvent.userChoice.catch(() => {});
  installEvent = null;
  el.install.hidden = true;
});
window.addEventListener('appinstalled', () => (el.install.hidden = true));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

function init() {
  const p = new URLSearchParams(location.search);
  // Guide pages hand text over as #text=… (a fragment is never sent to the server).
  let hashText = '';
  if (location.hash.startsWith('#text=')) {
    try { hashText = decodeURIComponent(location.hash.slice(6)); } catch { hashText = ''; }
    history.replaceState(null, '', location.pathname + location.search);
  }
  const sharedText = p.get('text') || hashText;
  const sharedUrl = p.get('url') || '';
  if (sharedText || sharedUrl) {
    let t = sharedText;
    if (sharedUrl && !t.includes(sharedUrl)) t = t ? `${t}\n${sharedUrl}` : sharedUrl;
    el.input.value = t;
    history.replaceState(null, '', location.pathname + location.hash);
    run({ autoCopy: true });
  } else {
    renderEmpty();
  }
}
init();

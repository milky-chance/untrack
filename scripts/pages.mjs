// Renders the (English) guide pages from content/pages.mjs into static HTML, plus sitemap.xml.
// Pure function (no file access) so tests can check the output; build.mjs writes the files.
import { PAGES, INDEX, PUBLISHED, MODIFIED } from '../content/pages.mjs';

export const ORIGIN = 'https://untrack.info';
const OG_IMAGE = `${ORIGIN}/og.png`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ld = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

const LOGO = '<svg viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="112" fill="#18181b"/><g transform="translate(256 256) scale(0.84) translate(-256 -256)"><g transform="rotate(-45 256 256)"><g fill="none" stroke="#3ddc97" stroke-width="46" stroke-linecap="round"><path d="M214 192H154a64 64 0 0 0 0 128h60"/><path d="M298 192h60a64 64 0 0 1 0 128h-60"/></g><g fill="none" stroke="#5f5f67" stroke-width="18" stroke-linecap="round"><path d="M256 158v-26M226 166l-14-20M286 166l14-20M256 354v26M226 346l-14 20M286 346l14 20"/></g></g></g></svg>';
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

const T = {
  en: {
    locale: 'en_US',
    clean: 'Clean a link',
    guides: 'Guides',
    more: 'More guides',
    tryLabel: 'Clean a link',
    tryPlaceholder: 'Paste a link',
    tryButton: 'Clean',
    tryNote: 'Opens Untrack with your link already cleaned. Free, no sign up.',
    facts: ['Cleaned in your browser', 'No accounts, no logs', 'Nothing is saved'],
    tagline: 'Plain links, no hidden agenda.',
  },
};

function head({ lang, title, description, path, type = 'article', alternates = [], jsonld }) {
  const url = ORIGIN + path;
  const alt = alternates.length
    ? alternates.map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${ORIGIN + p}">`).join('\n') +
      `\n<link rel="alternate" hreflang="x-default" href="${ORIGIN + (alternates.find(([l]) => l === 'en') || alternates[0])[1]}">\n`
    : '';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title.length > 55 ? title : `${title} · Untrack`)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
${alt}<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Untrack">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${T[lang].locale}">
<meta property="og:image" content="${OG_IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="untrack.info. The less they know, the better.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a0a0b">
<script src="/theme.js"></script>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-192.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="stylesheet" href="/guide.css">
<script type="application/ld+json">${ld(jsonld)}</script>
</head>`;
}

function top(lang) {
  const t = T[lang];
  return `<header class="top">
    <a class="brand" href="/" aria-label="Untrack home">${LOGO}<span class="brand-text"><span>untrack<span class="tld">.info</span></span><span class="brand-sub">the less they know, the better.</span></span></a>
    <div class="top-right"><a class="top-link" href="/">${t.clean}</a><button type="button" class="theme-toggle" aria-label="Switch theme"><svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg></button></div>
  </header>`;
}

function foot(lang) {
  const t = T[lang];
  return `<footer class="foot">
    <ul class="facts">
      ${t.facts.map((f) => `<li>${CHECK}${f}</li>`).join('\n      ')}
    </ul>
    <div class="foot-bottom">
      <a class="foot-mark" href="/">untrack<span>.info</span></a>
      <span>${t.tagline}</span>
    </div>
  </footer>`;
}

function tryBox(lang) {
  const t = T[lang];
  return `<form class="try" action="/" method="get" autocomplete="off">
    <label for="try-input">${t.tryLabel}</label>
    <div class="try-row">
      <input id="try-input" name="text" type="text" inputmode="url" spellcheck="false" placeholder="${t.tryPlaceholder}">
      <button type="submit">${t.tryButton}</button>
    </div>
    <small>${t.tryNote}</small>
  </form>`;
}

const cards = (pages) =>
  `<ul class="cards">
      ${pages.map((p) => `<li><a href="${p.path}"><strong>${esc(p.title)}</strong><span>${esc(p.card)}</span></a></li>`).join('\n      ')}
    </ul>`;

const crumbsLd = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ORIGIN + path })),
});

const ORG = { '@type': 'Organization', name: 'Untrack', url: `${ORIGIN}/`, logo: { '@type': 'ImageObject', url: `${ORIGIN}/icon-512.png` } };

function renderGuide(page) {
  const t = T[page.lang];
  const alternates = page.alt
    ? [[page.lang, page.path], [PAGES.find((p) => p.path === page.alt).lang, page.alt]]
    : [];
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: page.title,
        description: page.description,
        inLanguage: page.lang,
        datePublished: PUBLISHED,
        dateModified: page.modified || MODIFIED,
        mainEntityOfPage: ORIGIN + page.path,
        image: OG_IMAGE,
        author: ORG,
        publisher: ORG,
      },
      crumbsLd([['Untrack', '/'], [t.guides, INDEX.path], [page.title, page.path]]),
    ],
  };
  const others = PAGES.filter((p) => p.lang === page.lang && p.path !== page.path);
  return `${head({ lang: page.lang, title: page.seoTitle || page.title, description: page.description, path: page.path, alternates, jsonld })}
<body>
<div class="app">
  ${top(page.lang)}
  <main>
  <article>
  <p class="crumbs"><a href="${INDEX.path}">${t.guides}</a></p>
  <h1>${esc(page.title)}</h1>
  ${page.intro}
  ${tryBox(page.lang)}
  <!--DONATE_PILL-->
  ${page.body}
  </article>
  <nav class="more" aria-label="${t.more}">
    <h2>${t.more}</h2>
    ${cards(others)}
  </nav>
  </main>
  ${foot(page.lang)}
</div>
<!--DONATE_SHEET-->
<script src="/guide.js" defer></script>
</body>
</html>
`;
}

function renderIndex() {
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', name: INDEX.title, description: INDEX.description, url: ORIGIN + INDEX.path, inLanguage: 'en', publisher: ORG },
      crumbsLd([['Untrack', '/'], ['Guides', INDEX.path]]),
    ],
  };
  return `${head({ lang: 'en', title: INDEX.title, description: INDEX.description, path: INDEX.path, type: 'website', jsonld })}
<body>
<div class="app">
  ${top('en')}
  <main>
  <article>
  <h1>${esc(INDEX.h1)}</h1>
  <p class="lead">${esc(INDEX.lead)}</p>
  ${tryBox('en')}
  <!--DONATE_PILL-->
  </article>
  <nav class="more" aria-label="Guides">
    <h2>All guides</h2>
    ${cards(PAGES)}
  </nav>
  </main>
  ${foot('en')}
</div>
<!--DONATE_SHEET-->
<script src="/guide.js" defer></script>
</body>
</html>
`;
}

function renderSitemap() {
  const urls = [['/', MODIFIED], [INDEX.path, MODIFIED], ...PAGES.map((p) => [p.path, p.modified || MODIFIED])];
  const body = urls.map(([p, d]) => `  <url><loc>${ORIGIN + p}</loc><lastmod>${d}</lastmod></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

// URL path → file inside dist/ (Cloudflare serves foo.html at /foo and dir/index.html at /dir/)
export const fileFor = (path) => (path.endsWith('/') ? `${path.slice(1)}index.html` : `${path.slice(1)}.html`);

export function renderSite() {
  const files = { [fileFor(INDEX.path)]: renderIndex(), 'sitemap.xml': renderSitemap() };
  for (const p of PAGES) files[fileFor(p.path)] = renderGuide(p);
  return files;
}

export { PAGES, INDEX };

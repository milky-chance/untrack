// Small service worker: makes the app installable (PWA) and usable offline.
// Always tries the network first; the cache is only a fallback.
const CACHE = 'untrack-web-v1';
const SHELL = ['/', '/app.js', '/engine.js', '/rules.js', '/shortlinks.js', '/explain.js', '/manifest.webmanifest', '/icon.svg', '/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('untrack-web-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  // Share menu opens /?text=…&url=… — load the page WITHOUT the query so the shared
  // text never leaves the phone. The page still reads it from its own address bar.
  if (req.mode === 'navigate' && url.search) {
    const clean = url.origin + url.pathname;
    event.respondWith(fetch(clean).catch(async () => (await caches.match(clean)) || caches.match('/')));
    return;
  }
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && !url.search) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => (await caches.match(req, { ignoreSearch: true })) || caches.match('/')),
  );
});

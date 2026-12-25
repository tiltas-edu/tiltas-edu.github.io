// Tiltas service worker. BASE, VERSION and FILES (URL -> content hash) are put above this line by
// scripts/offline.mjs at build time. The whole site is kept on the device (a few MB, ~0.4 MB gzipped per
// language), so every page works without the internet. Progress is in localStorage and never touched here.
//  - install: copy unchanged files from the previous copy, download only changed ones; any failure -> try again later.
//  - pages: the network first (fresh content online), the saved copy when offline or slow.
//  - other files (hashed scripts, styles, fonts, icons): the saved copy first.
/* eslint-env serviceworker */
const CACHE = `tiltas-${VERSION}`;
const META = `${BASE}/__offline-files.json`;
const SLOW_MS = 3000;

async function previous() {
  for (const name of await caches.keys()) {
    if (name === CACHE || !name.startsWith('tiltas-')) continue;
    const cache = await caches.open(name);
    const meta = await cache.match(META);
    if (meta) return { cache, files: await meta.json() };
  }
  return null;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const old = await previous();
    const todo = [];
    for (const [url, hash] of Object.entries(FILES)) {
      const kept = old && old.files[url] === hash ? await old.cache.match(url) : undefined;
      if (kept) await cache.put(url, kept);
      else todo.push(url);
    }
    // A few downloads at a time, so a weak phone connection is not flooded.
    let next = 0;
    const worker = async () => {
      while (next < todo.length) {
        const url = todo[next++];
        const res = await fetch(url, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`${url}: ${res.status}`);
        await cache.put(url, res);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    await cache.put(META, new Response(JSON.stringify(FILES), { headers: { 'Content-Type': 'application/json' } }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== CACHE && name.startsWith('tiltas-')) await caches.delete(name);
    await self.clients.claim();
  })());
});

/** "/ru/tasks/x" -> "/ru/tasks/x/": pages are saved under their folder URL. */
function pageKey(url) {
  const p = url.pathname;
  return p.endsWith('/') || /\.[a-z0-9]+$/i.test(p) ? p : `${p}/`;
}

async function page(request, url) {
  const saved = await caches.match(pageKey(url), { cacheName: CACHE });
  const net = fetch(request);
  if (!saved) return net;
  const slow = new Promise((resolve) => setTimeout(() => resolve(saved), SLOW_MS));
  return Promise.race([net.then((r) => (r.ok ? r : saved)).catch(() => saved), slow]);
}

async function file(request, url) {
  const saved = await caches.match(url.pathname, { cacheName: CACHE });
  return saved || fetch(request);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(`${BASE}/`)) return;
  // Recordings are not saved, and Safari asks for them in parts: the browser loads them itself.
  if (url.pathname.startsWith(`${BASE}/audio/`)) return;
  event.respondWith(request.mode === 'navigate' ? page(request, url) : file(request, url));
});

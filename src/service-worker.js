// Template: vite.config.ts copies this to dist/sw.js and fills in the placeholders.
/// <reference lib="webworker" />

const VERSION = '__VERSION__';
const PRECACHE = [] /* __PRECACHE__ */;
const CACHE_PREFIX = 'account-book-';
const CACHE = CACHE_PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  // Cache first: everything the app needs is precached, so it opens offline.
  // A new deploy ships a new sw.js, which re-caches and takes over.
  if (request.mode === 'navigate') {
    event.respondWith(
      caches
        .match(new URL('./index.html', self.registration.scope).href, { cacheName: CACHE, ignoreVary: true })
        .then((cached) => cached || fetch(request)),
    );
    return;
  }
  event.respondWith(
    // ignoreVary: hosts may send `Vary: Origin`, and module scripts are requested with an Origin header.
    caches
      .match(request, { cacheName: CACHE, ignoreSearch: true, ignoreVary: true })
      .then((cached) => cached || fetch(request)),
  );
});

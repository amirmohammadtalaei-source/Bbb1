// Basic service worker - cache shell and assets for offline
const CACHE_NAME = 'study-rewards-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/favicon.ico'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((resp) => resp || fetch(event.request).then((res) => {
      return caches.open(CACHE_NAME).then((cache) => {
        try { cache.put(event.request, res.clone()); } catch(e) {}
        return res;
      });
    })).catch(() => caches.match('/'))
  );
});

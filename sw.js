/* Helldiver Frontline — Auto-Updating Network-First PWA Service Worker (v0.5.0) */
const CACHE_NAME = 'helldiver-frontline-v0.5.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css?v=0.5.0',
  './js/assets.js?v=0.5.0',
  './js/data.js?v=0.5.0',
  './js/audio.js?v=0.5.0',
  './js/engine.js?v=0.5.0',
  './js/renderer.js?v=0.5.0',
  './js/ui.js?v=0.5.0'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then(c =>
      Promise.all(CORE_ASSETS.map(url =>
        fetch(url, { cache: 'no-store' })
          .then(res => res && res.ok ? c.put(url, res) : null)
          .catch(() => null)
      ))
    )
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const reqUrl = new URL(e.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  e.respondWith(
    fetch(e.request, { cache: 'no-store' })
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

const CACHE = 'hf-cache-v0.4.0';
const CORE = ['./', './index.html', './css/style.css?v=0.4.0', './js/assets.js?v=0.4.0', './js/data.js?v=0.4.0', './js/audio.js?v=0.4.0', './js/engine.js?v=0.4.0', './js/renderer.js?v=0.4.0', './js/ui.js?v=0.4.0'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'no-store' })))).catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Strict Network-First (cache: 'no-store') so iOS Home Screen WebApp always pulls the newest push when online
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const req = e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-store' }) : new Request(e.request, { cache: 'no-store' });
  e.respondWith(
    fetch(req).then(res => {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});

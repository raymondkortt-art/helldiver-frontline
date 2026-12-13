const CACHE = 'hf-cache-v0.3.2';
const CORE = ['./', './index.html', './css/style.css?v=0.3.2', './js/assets.js?v=0.3.2', './js/data.js?v=0.3.2', './js/audio.js?v=0.3.2', './js/engine.js?v=0.3.2', './js/renderer.js?v=0.3.2', './js/ui.js?v=0.3.2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network-first so mobile Safari/PWA always gets the latest pushed build when online
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});

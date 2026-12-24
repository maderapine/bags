// Bags offline support: newest files when online, saved copies when offline or on a slow connection.
const CACHE = 'bags-v5';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bags-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.url.endsWith('.apk')) return;   // the Android download is never cached
  const saved = () => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? c.match('./index.html') : undefined)));
  const live = fetch(e.request).then(async r => {
    if (r.ok) { const c = await caches.open(CACHE); await c.put(e.request, r.clone()); return r; }   // never save error pages
    return (await saved()) || r;
  });
  e.waitUntil(live.catch(() => {}));
  const slow = new Promise(res => setTimeout(res, 3000)).then(saved).then(r => r || live);
  e.respondWith(Promise.race([live, slow]).catch(() => saved().then(r => r || Response.error())));
});

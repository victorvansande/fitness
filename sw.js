// Zonder bereik in de zaal moet de hub ook openen: eerst het net, anders de laatst bewaarde versie. GitHub zelf blijft hier buiten.
const C = 'fitness-hub';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), sleutel = e.request.mode === 'navigate' ? self.registration.scope : e.request;
    try { const r = await fetch(u.href, { cache: 'no-cache', signal: AbortSignal.timeout(5000) }); if (r.ok) e.waitUntil(c.put(sleutel, r.clone())); return r; }
    catch (f) { const r = await c.match(sleutel); if (r) return r; throw f; }
  })());
});

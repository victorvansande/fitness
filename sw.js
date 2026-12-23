// Zonder bereik in de zaal moet de hub ook openen: eerst het net, anders de laatst bewaarde versie. GitHub zelf blijft hier buiten.
const C = 'fitness-hub';
// Alles wat de hub nodig heeft, meteen bij het eerste bezoek bewaard: anders opent een pas geïnstalleerd icoon niet zonder bereik.
// Een test kijkt na of deze lijst klopt met de map.
const ALLES = ['./', 'manifest.webmanifest', 'css/style.css', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png',
  'fonts/figtree-latin-400-normal.woff2', 'fonts/figtree-latin-500-normal.woff2', 'fonts/figtree-latin-600-normal.woff2', 'fonts/figtree-latin-700-normal.woff2',
  'js/app.js', 'js/data.js', 'js/demo.js', 'js/fitbit.js', 'js/grafiek.js', 'js/lichaam.js', 'js/opslag.js', 'js/qr.js', 'js/reken.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(ALLES.map(u => new Request(u, { cache: 'no-cache' }))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Antwoordt het net niet binnen drie seconden, dan komt de rest van de pagina meteen uit de bewaarde versie: zo wacht je één keer en niet per bestand.
let traag = 0;
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), sleutel = e.request.mode === 'navigate' ? self.registration.scope : e.request, oud = await c.match(sleutel);
    if (oud && Date.now() < traag) return oud;
    // Pas antwoorden als het hele bestand binnen is: de tijdslimiet kapt ook een bestand af dat al onderweg is, en dan is er geen weg terug meer.
    try { const r = await fetch(u.href, { cache: 'no-cache', signal: AbortSignal.timeout(oud ? 3000 : 20000) }), heel = new Response(await r.arrayBuffer(), { status: r.status, headers: { 'Content-Type': r.headers.get('Content-Type') || '' } }); if (r.ok) e.waitUntil(c.put(sleutel, heel.clone())); return heel; }
    catch (f) { if (!oud) throw f; traag = Date.now() + 15000; return oud; }
  })());
});

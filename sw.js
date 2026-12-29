// Netz zuerst (damit Updates ankommen), sonst der letzte gespeicherte Stand.
const CACHE = 'kachelwand';
const SHELL = ['./', 'app.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'assets/ctfl/schwammhirn.svg', 'assets/ctfl/ctfl-logo.svg',
  ...['main', 'stage', 'panel', 'store', 'content', 'visuals', 'geometry', 'version', 'config', 'mqtt', 'link', 'remote', 'nostr', 'vendor/secp256k1',
    'visuals/kit', 'visuals/kueste', 'visuals/treff', 'visuals/labor', 'visuals/norden'].map((f) => `js/${f}.js`)];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const own = new URL(request.url).origin === location.origin;
  if (request.method !== 'GET' || request.headers.has('range') || request.url.includes('version.json')) return;
  if (!own && request.destination !== 'image') return;
  e.respondWith(answer(e, request, own));
});

async function answer(e, request, own) {
  const cache = await caches.open(CACHE);
  const net = fetch(request, own ? { cache: 'no-cache' } : undefined).then((res) => {
    if (res.ok || res.type === 'opaque') e.waitUntil(cache.put(request, res.clone()).catch(() => {}));
    return res;
  });
  net.catch(() => {});
  const saved = await cache.match(request, { ignoreSearch: own });
  if (!saved) return net;
  const slow = new Promise((resolve) => setTimeout(resolve, 4000, saved));
  return Promise.race([net.catch(() => saved), slow]);
}

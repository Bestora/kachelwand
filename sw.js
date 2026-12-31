// Die App kommt immer vollständig aus einem Paket je Version. Ein neues Paket gilt erst,
// wenn alle Dateien geladen sind; vorher läuft das alte weiter. So startet sie auch offline.
const VERSION = '28';
const CACHE = 'kachelwand-' + VERSION, IMAGES = 'bilder';
const SHELL = ['./', 'app.html', 'app.js?v=28', 'css/app.css?v=28', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png',
  'assets/ctfl/schwammhirn.svg', 'assets/ctfl/ctfl-logo.svg', 'assets/ctfl/rakede.webp', 'assets/ctfl/hotb-schrift.svg', 'assets/ctfl/hotb-schirm.svg'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(install());
});

/** Erst alles laden, dann speichern, dann nachzählen. Fehlt etwas, gilt das Paket nicht. */
async function install() {
  const files = await Promise.all(SHELL.map(async (u) => {
    const fresh = new URL(u, location); fresh.searchParams.set('v', VERSION); // am CDN-Zwischenspeicher vorbei
    const res = await fetch(fresh, { cache: 'reload' });
    if (!res.ok) throw new Error(u);
    return [new URL(u, location).href, res];
  }));
  const cache = await caches.open(CACHE);
  for (const [url, res] of files) await cache.put(url, res);
  for (const [url] of files) if (!(await cache.match(url))) throw new Error('Paket unvollständig: ' + url);
}

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE && k !== IMAGES) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const own = new URL(request.url).origin === location.origin;
  if (request.method !== 'GET' || request.headers.has('range') || request.url.includes('version.json')) return;
  if (own) e.respondWith(shell(request));
  else if (request.destination === 'image') e.respondWith(image(e, request));
});

async function shell(request) {
  const own = await (await caches.open(CACHE)).match(request, { ignoreSearch: true });
  // Kurz nach einem Update antwortet manchmal noch der alte Dienst, dessen Paket schon gelöscht ist.
  return own || (await caches.match(request, { ignoreSearch: true })) || fetch(request);
}

/** Bilder aus Links: Netz zuerst, bei Ausfall oder nach 4 s der gespeicherte Stand. */
async function image(e, request) {
  const cache = await caches.open(IMAGES);
  const net = fetch(request).then((res) => {
    if (res.ok || res.type === 'opaque') e.waitUntil(cache.put(request, res.clone()).catch(() => {}));
    return res;
  });
  net.catch(() => {});
  const saved = await cache.match(request);
  if (!saved) return net;
  return Promise.race([net.catch(() => saved), new Promise((resolve) => setTimeout(resolve, 4000, saved))]);
}

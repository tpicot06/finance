// Coquille : réseau d'abord (les mises à jour arrivent), cache si hors ligne.
// Tuiles déjà vues : cache d'abord, plafonné.
const SHELL = 'guideia-shell-1', TILES = 'guideia-tiles-1', MAX_TILES = 800;
const FILES = ['./', 'app.js', 'lib.js', 'souvenir.js', 'film.js', 'video.js', 'backup.js', 'vendor/mp4-muxer.js', 'vendor/aac.worker.js', 'vendor/patrick-hand.woff2', 'style.css', 'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/anthropic.js', 'icon-180.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('guideia-') && k !== SHELL && k !== TILES) await caches.delete(k);
  await self.clients.claim();
})()));
async function tile(req) {
  const c = await caches.open(TILES), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) {
    await c.put(req, r.clone());
    const keys = await c.keys();
    if (keys.length > MAX_TILES) await Promise.all(keys.slice(0, 100).map(k => c.delete(k)));
  }
  return r;
}
async function shell(req) {
  const c = await caches.open(SHELL);
  try {
    const r = await fetch(req);
    if (r.ok) await c.put(req, r.clone());
    return r;
  } catch (err) {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.host === 'tile.openstreetmap.org') e.respondWith(tile(e.request));
  else if (u.href.startsWith(self.registration.scope)) e.respondWith(shell(e.request));
});

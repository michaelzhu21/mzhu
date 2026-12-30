// ditto.io offline cache.
// Pages come from the network when it answers, so a deploy shows up on the next visit; the cached
// copy is the fallback when offline or very slow. Files stamped with ?v= (see build/stamp.js) never
// change, so they come straight from the cache, and older stamps of the same file are dropped.
const CACHE = 'ditto-1';
const SPRITES = /^https:\/\/(cdn\.jsdelivr\.net\/gh\/PokeAPI\/sprites|raw\.githubusercontent\.com\/PokeAPI\/sprites|play\.pokemonshowdown\.com\/sprites)[@/]/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') return e.respondWith(fresh(req, url.origin + url.pathname));
    if (url.searchParams.has('v')) return e.respondWith(kept(req, url));
    return;
  }
  // game sprites never change either
  if (req.destination === 'image' && SPRITES.test(req.url)) e.respondWith(kept(req));
});

async function kept(req, url) {
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) {
    await c.put(req, res.clone());
    if (url) for (const k of await c.keys()) { const u = new URL(k.url); if (u.pathname === url.pathname && u.search !== url.search) c.delete(k); }
  }
  return res;
}

async function fresh(req, key) {
  const c = await caches.open(CACHE), net = fetch(req);
  net.then(res => { if (res.ok) c.put(key, res.clone()); }, () => {});
  try {
    return await Promise.race([net, new Promise((_, no) => setTimeout(() => no(new Error('slow')), 6000))]);
  } catch (err) {
    return (await c.match(key)) || net;
  }
}

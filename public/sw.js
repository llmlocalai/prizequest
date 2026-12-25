// Offline copy of the app. The page itself and the contest data are asked from the network first; hashed files never change, so they come from the copy.
const CACHE = 'prize-watch-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = u.origin + u.pathname, fixed = u.pathname.includes('/assets/');
  e.respondWith((async () => {
    const c = await caches.open(CACHE), had = await c.match(key);
    if (fixed && had) return had;
    try { const r = await fetch(e.request); if (r.ok) await c.put(key, r.clone()); return r; } catch (err) { if (had) return had; throw err; }
  })());
});

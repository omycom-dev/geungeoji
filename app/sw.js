// 웹판을 홈 화면에 두었을 때: 새것을 먼저 받고, 끊겨 있으면 마지막 것을 보여 준다. 지문이 붙은 자료(?v=)는 한 번만 받는다
const V = 'gg-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== V) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/ver.json')) return; const fixed = u.search.startsWith('?v=');
  e.respondWith((async () => {
    const c = await caches.open(V), key = u.origin + u.pathname + (fixed ? u.search : ''); if (fixed) { const h = await c.match(key); if (h) return h; }
    try { const r = await fetch(e.request); if (r.ok && r.status === 200) { const copy = r.clone(); e.waitUntil((async () => { if (fixed) for (const k of await c.keys()) { const x = new URL(k.url); if (x.pathname === u.pathname && x.search !== u.search) await c.delete(k); } await c.put(key, copy); })().catch(() => {})); } return r; }
    catch (x) { const h = await c.match(key, { ignoreSearch: true }); if (h) return h; throw x; }
  })());
});

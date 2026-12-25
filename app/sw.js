// 웹판을 홈 화면에 두었을 때: 새것을 먼저 받고, 끊겨 있거나 답이 늦으면 마지막 것을 보여 준다. 지문이 붙은 자료(?v=)는 한 번만 받는다
const V = 'gg-2', KEEP = [V, 'gg-land-1']; // 지도 조각(gg-land-1)은 지도 엔진이 따로 챙긴다
let kept = 0; // 첫 장을 보관한 것으로 연 때. 그 뒤 1분은 나머지도 보관한 것으로 맞춰 새것과 섞이지 않게 한다
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (!KEEP.includes(k)) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/ver.json') || u.pathname.includes('/land/') && !u.pathname.includes('/app/')) return;
  const fixed = u.search.startsWith('?v='), page = e.request.mode === 'navigate', code = page || /\.(js|css)$/.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(V), key = u.origin + u.pathname + (fixed ? u.search : ''), old = () => c.match(key, { ignoreSearch: !fixed });
    if (fixed || !page && Date.now() - kept < 6e4) { const h = await old(); if (h) return h; }
    const net = fetch(e.request, code ? { cache: 'no-cache' } : {}); net.catch(() => {});
    const keep = r => { if (r.ok && r.status === 200) { const copy = r.clone(); e.waitUntil((async () => { if (fixed) for (const k of await c.keys()) { const x = new URL(k.url); if (x.pathname === u.pathname && x.search !== u.search) await c.delete(k); } await c.put(key, copy); })().catch(() => {})); } return r; };
    if (page) { // 엘리베이터처럼 신호가 약한 곳에서 오래 멈춰 있지 않게 3.5초만 기다린다
      const r = await Promise.race([net.catch(() => 0), new Promise(ok => setTimeout(ok, 3500))]); if (r?.ok) { kept = 0; return keep(r); }
      const h = await old(); if (h) { kept = Date.now(); return h; } return net;
    }
    try { return keep(await net); } catch (x) { const h = await c.match(key, { ignoreSearch: true }); if (h) return h; throw x; }
  })());
});

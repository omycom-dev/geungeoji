// 내 기록: 기기에 저장하고, 웹판에서는 본인만 볼 수 있는 저장소에 함께 보관한다
import { DB, gOf, dOf } from './data.js';
const K = 'geungeoji.v1';
const blank = () => ({ at: 0, look: '', sky: '', taste: null, homes: [], watch: [], works: [], prof: { cash: 0, income: 0, first: false, homes: 0, other: 0 }, notes: [], quotes: [], fam: ['나'], seen: '', recent: [], grade: {}, visited: false, sigArea: '', picks: [], now: { sd: '', g: [], sz: '', mx: 0, kd: '', bad: false, o: 'mix' }, al: { on: true, g: [], sd: '', th: 20, mx: 0, small: false }, star: [], nowAt: '', lastRec: {}, vis: [], visDay: '', snd0: null, hi: 0 });
const native = () => window.GG;
export const S = blank();
export function load() {
  try { const raw = native()?.load?.() || localStorage.getItem(K); if (raw) Object.assign(S, blank(), JSON.parse(raw)); } catch { /* 저장소를 못 쓰면 이번 화면에서만 기억한다 */ }
}
const subs = new Set(); export const onSync = f => subs.add(f);
let tm = null, doc = null;
export function save() {
  S.at = Date.now(); const raw = JSON.stringify(S);
  try { native()?.save ? native().save(raw) : localStorage.setItem(K, raw); } catch { /* 위와 같음 */ }
  if (doc) { clearTimeout(tm); tm = setTimeout(() => doc.set({ raw, at: S.at }).catch(() => {}), 1200); }
}
export async function initSync() { // 웹판: data/users/<내 id>/state 는 본인만 읽는다
  if (!window.claude?.use) return;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; const d = db.doc(`data/users/${id}/state`), s = await d.get();
    if (s.exists) { const v = s.data(); if (v.at > S.at) { Object.assign(S, blank(), JSON.parse(v.raw)); try { localStorage.setItem(K, v.raw); } catch { /* 무시 */ } subs.forEach(f => f()); } else if (S.at > v.at) d.set({ raw: JSON.stringify(S), at: S.at }).catch(() => {}); doc = d; }
    else if (!s.metadata?.fromCache) { doc = d; if (S.at) d.set({ raw: JSON.stringify(S), at: S.at }).catch(() => {}); }
  } catch { /* 저장소가 없으면 기기 저장만 쓴다 */ }
}
// 자료가 새로 나와 순번이 바뀌어도 같은 단지를 찾도록 이름으로 묶는다
export const keyOf = c => [gOf(c).n, dOf(c).n, c.n, c.jb].join('|');
let ix = null; export const reindex = () => { ix = null; }; export const byKey = k => { if (!ix) { ix = new Map(); for (const c of DB.C) ix.set(keyOf(c), c); } return ix.get(k) || null; };
export const typeOf = (c, a) => c.t.map(j => DB.T[j]).sort((x, y) => Math.abs(x.a - a) - Math.abs(y.a - a))[0];
export const watchHook = { f() {} }; // 앱판: 위젯과 새 거래 알림에 목록을 넘긴다
export const watching = c => S.watch.some(w => w.k === keyOf(c));
export function toggleWatch(c, t) { const k = keyOf(c), i = S.watch.findIndex(w => w.k === k); if (i >= 0) S.watch.splice(i, 1); else S.watch.unshift({ k, a: t.a, p0: t.est, at: Date.now(), th: 5 }); save(); watchHook.f(); return i < 0; }
export function visit(c) { const k = keyOf(c); S.recent = [k, ...S.recent.filter(x => x !== k)].slice(0, 12); save(); }

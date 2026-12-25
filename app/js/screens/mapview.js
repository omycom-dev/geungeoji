// 지도와 뒤에 깔리는 도시. 첫 화면, 지도, 매물·단지 화면의 창, 결산 이야기가 한 장면을 나눠 쓰고 카메라만 날아다닌다
import { Land, fnv, SKY } from '../land.js';
import { ramp, teal, updn, cheap, rgb, GAM, SKIES } from '../paint.js';
import { DB, gOf, addr, commute, regionIndex, ymOf } from '../data.js';
import { $, $$, esc, ic, toast, sheet, closeSheet, won, wonS, near as say, pct, cls, n, seg, toggle, pyeong, wonR, midX } from '../ui.js';
import { nav, on } from '../nav.js';
import { S, save, keyOf, byKey } from '../store.js';
import { hits, vw, byKeyNow } from '../now.js';
import { SITE, FR } from '../fresh.js';
import { nRow, offBox } from './now.js';
import { SIG } from './today.js';
import { shareGrades, gradeOf } from './board.js';
import { short, cRow, stamp, worth, walk, workStations, tagsOf } from '../parts.js';
import { maxPrice } from '../calc.js';

let R = null, el = null, mode = 'now', flat = false, sel = null, found = null, labs = new Map(), lastSet = 0, snap = 0, net = null;
let tmM = 71, tmOn = 0, view = 'today', from = '', pend = null, heroRg = 0, ready = null, dead = false, pageEl = null;
export const mapState = () => ({ mode, view });
export const tiles = f => (window.__land ?? (window.GG ? SITE + 'land/' : FR.live ? '../land/' : 'land/')) + f;
export const eng = () => R, isDead = () => dead, hasNet = () => net !== false && !R?.off;
export const flt = { hh: 0, age: 0, max: 0, sub: false };
export const lay = () => S.lay || (S.lay = { rail: 0, trees: 1, line: 1, name: 1 });
let nowC = new Map(), nowD = new Map(), nowG = new Map(), pinIx = new Map(), PINS = [], heroO = null, flagEl = null; // 지금 나온 급매와 첫 화면이 바라보는 집
const EOK84 = p => p * 84, NO = [0, 0, 0, 0], a1 = (c, a) => [c[0], c[1], c[2], a];
let q = {};
function prep() {
  const p = DB.ppaSorted, lo = p[Math.floor(p.length * .03)], hi = p[Math.floor(p.length * .997)];
  const rank = v => { let a = 0, b = p.length; while (a < b) { const m = (a + b) >> 1; p[m] < v ? a = m + 1 : b = m; } return a / p.length; };
  const lowC = new Map(), lowD = new Map(); for (const r of SIG.low) { const c = DB.T[r[0]].c, d = DB.C[c].d; if (!lowC.has(c) || lowC.get(c)[4] > r[4]) lowC.set(c, r); lowD.set(d, (lowD.get(d) || 0) + 1); }
  const uvD = DB.D.map(d => { let s = 0, w = 0; for (const i of d.c) for (const j of DB.C[i].t) { const t = DB.T[j]; if (t.fair && t.est) { const k = 1 + t.n12; s += Math.max(-.3, Math.min(.3, t.uv)) * k; w += k; } } return w > 3 ? s / w : null; });
  offers(); q = { h: v => Math.max(.015, Math.pow(Math.max(0, (v - lo) / (hi - lo)), .92)), rank, lowC, lowD, uvD };
}
// 급매를 단지·동·구마다 묶고 자리마다 점을 찍는다
export function offers() {
  nowC = new Map(); nowD = new Map(); nowG = new Map(); pinIx = new Map(); PINS = hits({ ...S.now, sd: '', g: [], o: 'mix' }); const B = [];
  for (const o of PINS) { const c = o.key && byKey(o.key), d = c ? c.d : near(o), g = DB.D[d]?.g; o._d = d; if (c) { const x = nowC.get(c.i); if (!x || x.sc < o.sc) nowC.set(c.i, o); } nowD.set(d, (nowD.get(d) || 0) + 1); nowG.set(g, (nowG.get(g) || 0) + 1); pinIx.set(o.id, B.length); B.push([o.x, o.y, o.k === 'z' ? 1 : o.k === 'p' ? 2 : 0, 13, c ? c.i : -1]); }
  R?.pins(B); if (heroO && R) R.selB = pinIx.get(heroO.id) ?? -1;
}
const near = o => { let b = 0, m = 1e18; for (const d of DB.D) { const e = (d.x - o.x) ** 2 + (d.y - o.y) ** 2; if (e < m) { m = e; b = d.i; } } return b; };
const tmin = {}; function times() { const ws = workStations(), key = ws.map(w => w.i).join(); if (tmin.key === key) return tmin; tmin.key = key; tmin.ws = ws; tmin.c = DB.C.map(c => Math.max(...ws.map(w => commute(c, w.i).min))); tmin.d = DB.D.map(d => { let s = 0, w = 0; for (const i of d.c) { const k = 1 + DB.C[i].n12; s += tmin.c[i] * k; w += k; } return w ? s / w : 99; }); return tmin; }
const GC = i => ramp(1 - (i - 1) / 8);
const ok = c => { if (flt.hh && c.hh < flt.hh) return false; if (flt.age && !(c.by && DB.y - c.by <= flt.age)) return false; if (flt.sub && c.st[0][1] > 80) return false; if (flt.max && !(c.ppa && DB.T[c.m].est * 10 <= flt.max)) return false; return true; };
const main = c => DB.T[c.m];

// ---- 내 예산: 그 돈으로 살 수 있는 가장 넓은 집
const BUD = [1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6500, 7000, 7500, 8000, 9000, 10000, 11000, 12000, 13000, 14000, 15000, 17000, 20000, 25000, 30000, 40000];
const bud = () => S.bud || 6000, SZN = ['어려워요', '10평대', '24평 안팎', '33평 안팎', '40평 넘게'], szk = a => a >= 95 ? 4 : a >= 74 ? 3 : a >= 50 ? 2 : a >= 20 ? 1 : 0;
const bz = { v: 0 }; function buds() {
  const v = bud(); if (bz.v === v && bz.n === DB.C.length) return bz; bz.v = v; bz.n = DB.C.length; bz.c = DB.C.map(c => { let b = null; for (const j of c.t) { const t = DB.T[j]; if (t.est && t.est <= v && (!b || t.a > b.a)) b = t; } return b; });
  bz.d = DB.D.map(d => { const L = d.c.map(i => [bz.c[i]?.a || 0, 1 + DB.C[i].n12, DB.C[i].ppa]).filter(x => x[2]); if (!L.length) return -1; const w = L.reduce((a, x) => a + x[1], 0); L.sort((a, b) => b[0] - a[0]); let s = 0; for (const x of L) { s += x[1]; if (s >= w * .34) return szk(x[0]); } return 0; }); return bz; // 그 동네 단지 셋 가운데 하나에서 살 수 있는 크기
}
const BC = k => teal([0, .12, .42, .72, 1][k]);

// 보기마다: 동과 단지의 색 [r,g,b,짙기], 글자, 범례, 정렬
const V = {
  now: { n: '지금 급매', t: '지금 실거래보다 싸게 살 수 있는 집', bare: 1, d: () => NO, c: c => nowC.has(c.i) ? a1(GAM, .46) : NO, v: o => 'c' in o ? (nowD.get(o.i) ? nowD.get(o.i) + '곳' : '') : nowC.has(o.i) ? wonS(vw(nowC.get(o.i)).pr) : '', lg: [rgb(GAM)], lt: ['', ''], sort: (a, b) => 'c' in a ? (nowD.get(b.i) || 0) - (nowD.get(a.i) || 0) : (nowC.get(b.i)?.sc || 0) - (nowC.get(a.i)?.sc || 0), only: o => 'c' in o ? nowD.has(o.i) : nowC.has(o.i) },
  budget: { n: '내 예산', t: '이 돈으로 살 수 있는 가장 넓은 집', d: d => { const k = buds().d[d.i]; return k < 0 ? NO : k ? a1(BC(k), 1) : [.60, .60, .63, .78]; }, c: c => { const t = buds().c[c.i]; return c.ppa ? t ? a1(BC(szk(t.a)), .36) : [.62, .62, .65, .5] : NO; }, v: o => { if ('c' in o) { const k = buds().d[o.i]; return k > 0 ? SZN[k].replace(' 안팎', '').replace(' 넘게', '+') : ''; } const t = buds().c[o.i]; return t ? `${pyeong(t.a)}평 ${wonS(t.est)}` : ''; }, lg: [1, 2, 3, 4].map(k => rgb(BC(k))), lt: ['10평대', '40평 넘게'], sort: (a, b) => b.ppa - a.ppa, only: o => 'c' in o ? buds().d[o.i] > 0 : !!buds().c[o.i] },
  price: { n: '집값', t: '전용 84㎡로 맞춘 집값', d: d => d.ppa ? a1(ramp(q.rank(d.ppa) ** 1.5), 1) : NO, c: c => c.ppa ? a1(ramp(q.rank(c.ppa) ** 1.5), .36) : NO, v: o => o.t ? wonS(main(o).est) : o.ppa ? wonS(Math.round(EOK84(o.ppa) / 100) * 100) : '', lg: [0, .2, .4, .6, .8, 1].map(x => rgb(ramp(x))), lt: ['싼 동네', '비싼 동네'], sort: (a, b) => b.ppa - a.ppa },
  time: { n: '출퇴근', t: '문 앞에서 역까지, 지하철로', d: d => { const m = times().d[d.i]; return d.ppa ? a1(ramp(1 - Math.min(1, Math.max(0, m - 15) / 75)), 1) : NO; }, c: c => a1(ramp(1 - Math.min(1, Math.max(0, times().c[c.i] - 12) / 75)), .36), v: o => Math.round('c' in o ? times().d[o.i] : times().c[o.i]) + '분', lg: [0, .25, .5, .75, 1].map(x => rgb(ramp(x))), lt: ['90분', '15분'], sort: (a, b) => 'c' in a ? times().d[a.i] - times().d[b.i] : times().c[a.i] - times().c[b.i] },
  low: { n: '싸게 팔린 곳', t: '두 달 새 시세보다 7% 넘게 싸게 팔린 거래', d: d => { const k = q.lowD.get(d.i) || 0; return k ? a1(ramp(.12 + Math.min(1, k / 10) * .88), 1) : NO; }, c: c => { const r = q.lowC.get(c.i); return r ? a1(GAM, r[4] < -120 ? .8 : .5) : NO; }, v: o => 'c' in o ? (q.lowD.get(o.i) ? q.lowD.get(o.i) + '건' : '') : q.lowC.get(o.i) ? pct(q.lowC.get(o.i)[4] / 1000, 0) : '', lg: [.12, .4, .7, 1].map(x => rgb(ramp(x))), lt: ['1건', '많음'], sort: (a, b) => ('c' in a ? (q.lowD.get(b.i) || 0) - (q.lowD.get(a.i) || 0) : (q.lowC.get(a.i)?.[4] ?? 9) - (q.lowC.get(b.i)?.[4] ?? 9)), only: o => 'c' in o ? q.lowD.has(o.i) : q.lowC.has(o.i) },
  grade: { n: '급지', t: '실거래로 나눈 아홉 급지', d: d => d.ppa ? a1(GC(DB.grade(d.ppa)), 1) : NO, c: c => { const g = S.grade[keyOf(c)] || c.gr; return g ? a1(GC(g), .36) : NO; }, v: o => { const g = 'gr' in o ? S.grade[keyOf(o)] || o.gr : o.ppa ? DB.grade(o.ppa) : 0; return g ? g + '급지' : ''; }, lg: [9, 8, 7, 6, 5, 4, 3, 2, 1].map(i => rgb(GC(i))), lt: ['9급지', '1급지'], sort: (a, b) => b.ppa - a.ppa },
  value: { n: '조건 대비', t: '역·연식·규모가 비슷한 집들과 견준 값', d: d => { const u = q.uvD[d.i]; return u == null ? NO : a1(cheap(u, .16), 1); }, c: c => { const t = main(c); return t.fair && t.est ? a1(cheap(t.uv, .24), .36) : NO; }, v: o => { const u = 'c' in o ? q.uvD[o.i] : main(o).fair && main(o).est ? main(o).uv : null; return u == null ? '' : pct(u, 0); }, lg: [-1, -.5, 0, .5, 1].map(x => rgb(cheap(x, 1))), lt: ['조건보다 싸다', '비싸다'], sort: (a, b) => 'c' in a ? (q.uvD[a.i] ?? 9) - (q.uvD[b.i] ?? 9) : main(a).uv - main(b).uv, only: o => 'c' in o ? q.uvD[o.i] != null : main(o).fair && main(o).n12 >= 4 && main(o).uv > -.28 },
  move: { n: '석 달 변화', t: '시군구 가격지수의 석 달 변화', d: d => d.ppa ? a1(updn(DB.G[d.g].m3, .05), 1) : NO, c: c => a1(updn(gOf(c).m3, .05), .6), v: o => pct(DB.G[o.g].m3), lg: [-1, -.5, 0, .5, 1].map(x => rgb(updn(x, 1))), lt: ['내림', '오름'], sort: (a, b) => DB.G[b.g].m3 - DB.G[a.g].m3 },
  tm: { n: '타임머신', t: '6년 동안 오르내린 집값', d: d => { if (!d.ppa) return NO; const x = DB.G[d.g].ix, k = tmM < 6 ? 0 : x[tmM] / x[tmM - 6] - 1; return a1(updn(k, .09), 1); }, c: c => { if (!c.ppa) return NO; const x = DB.G[c.g].ix, k = tmM < 6 ? 0 : x[tmM] / x[tmM - 6] - 1; return a1(updn(k, .09), .8); }, v: o => { if (!o.ppa) return ''; const x = (o.ix ? o : DB.G[o.g]).ix; return wonS(Math.round(EOK84(o.ppa * x[tmM] / x[71]) / 100) * 100); }, lg: [-1, -.5, 0, .5, 1].map(x => rgb(updn(x, 1))), lt: ['반년 새 내림', '오름'], sort: (a, b) => b.ppa - a.ppa },
  fit: { n: '찾은 집', t: '말로 찾은 조건에 맞는 단지', bare: 1, d: d => found?.d.has(d.i) ? a1(teal(.35 + Math.min(1, found.d.get(d.i) / 4) * .5), .8) : NO, c: c => found?.c.has(c.i) ? a1(teal(.8), .42) : NO, v: o => 'c' in o ? (found?.d.get(o.i) ? found.d.get(o.i) + '곳' : '') : found?.c.has(o.i) ? wonS(found.v.get(o.i)) : '', lg: [rgb(teal(.8))], lt: ['조건에 맞는 단지', ''], sort: (a, b) => 'c' in a ? 0 : found.c.get(b.i) - found.c.get(a.i), only: o => 'c' in o ? found?.d.has(o.i) : found?.c.has(o.i) },
};

const cv = () => $('#stage'), wide = () => innerWidth >= 980, OX = () => wide() ? 480 / innerWidth : 0, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const isWide = wide;
export const sky = () => { const k = S.sky; return k === 'gold' || k === 'dusk' || k === 'dawn' ? 'gold' : k === 'night' ? 'night' : 'day'; }; // 밤 그림을 쓰던 판에서 고른 값도 알아듣는다
export const nightSky = () => sky() === 'night';
export function setSky(k) { S.sky = k; save(); document.body.dataset.sky = sky(); R?.sky(env(), 1200); nav.theme?.(); }
// 지금 화면에 맞는 빛과 겹쳐 그릴 것
function env(k = sky()) { const E = SKY[k], m = view === 'map' || (view === 'cover' && wide()), v = V[mode], p = m && !v.bare, L = lay(); return { ...E, gr: p ? [E.gr[0] * .45, E.gr[1] * 1.03, E.gr[2] + .13] : view === 'map' ? [E.gr[0] * .82, E.gr[1] * .97, E.gr[2] + .035] : E.gr, paint: m ? p ? .72 : mode === 'fit' ? .5 : 0 : 0, line: m ? p ? .85 : L.line ? .34 : 0 : 0, rail: view === 'map' && (L.rail || mode === 'time') ? 1 : 0, pin: m && mode === 'now' ? 1 : 0, trees: L.trees }; }

// ---------------------------------------------------------------- 세우기
export function start(fetchJson) { document.body.dataset.sky = sky(); ready = fetchJson('data/geo.json').then(geo => { prep(); mount(geo); }).catch(e => { console.error(e); dead = true; noStage(); }); return ready; }
const noStage = () => { document.body.classList.add('noland'); cv().hidden = true; };
function mount(geo) {
  GEO = geo;
  if (!window.WebGL2RenderingContext || !window.DecompressionStream) { dead = true; noStage(); return; }
  try { R = new Land(cv(), geo, DB.D, DB.C, { st: DB.ST, e: DB.E, ln: DB.lines }, { sh1: window.__sh1, base: 'land/', url: tiles(''), pack: !window.GG && !FR.live && !window.__land, keys: DB.C.map(c => fnv(keyOf(c))) }); } catch (e) { console.error(e); noStage(); dead = true; R = null; return; }
  // 처음 보는 기기는 가볍게 그려 보고, 빠르면 곧바로 또렷한 그림으로 올린다. 세 번 버거웠던 기기는 사흘 동안 가벼운 채로 시작한다
  if (Date.now() - (S.slow || 0) < 2592e5) { R.fit = 36; R.heavy(); } else if (!S.fast) R.heavy(1); R.cb.still = v => { S.fast = v ? 0 : 1; S.slow = v && R?.keep ? Date.now() : v ? S.slow : 0; save(); };
  offers(); R.hold = true; R.cb.frame = place; R.cb.tile = () => { if (view === 'map' || wide()) { clearTimeout(lastSet); lastSet = setTimeout(relabel, 120); } }; R.cb.net = v => { net = v; if (!v || R.off) cut = true; else if (cut) { cut = false; setTimeout(revive, 0); } if (view === 'map' && el) netBar(); };
  R.cb.idle = () => { compass(); relabel(); if (view === 'map' && !sel && mode !== 'tm' && mode !== 'budget' && el) panel(); }; R.cb.pick = h => { if (view === 'full') { pageEl?._pick?.(h); return; } if (view === 'map') pick(h); else if (wide() && h && view !== 'win') { nav.tab('map'); pick(h); } };
  const me = R; R.cb.lost = () => { if (dead || R !== me) return; /* 치운 판에서 뒤늦게 온 소식은 흘린다 */ const c = cv(), nw = c.cloneNode(); nw.classList.remove('on'); c.replaceWith(nw); R.destroy(); labs.clear(); $('#labs').replaceChildren(); mount(geo); if (R) { S.fast = 0; save(); R.heavy(); R.keep = ++lostN > 1; } go(view, 1, pageEl); }; // 그림 장치가 한 번 멈췄으면 가벼운 그림으로 다시 세운다
  const die = () => { if (!R) return; dead = true; R.destroy(); R = window.__relief = null; noStage(); labs.clear(); $('#labs').replaceChildren(); flagEl?.remove(); flagEl = null; if (el && view === 'map') noMap(); pageEl?._dead?.(); }; R.cb.fail = e => { console.error(e); die(); };
  R.cb.blind = () => { if (blinds++) die(); else setTimeout(me.cb.lost, 700); }; // 온통 검게 나오면 그림 장치가 잠깐 탈이 났을 수 있으니 한 번은 다시 세워 본다
  window.__relief = R; const h = HERO(); Object.assign(R.cam, { ...h, d: 900, pitch: 1.2, ox: OX(), oy: 0 }); Object.assign(R.env, env()); go(view, 1, pageEl);
}
// 그림을 까는 크기: 첫 화면과 매물 화면은 위쪽 창만큼만 그려 배터리를 아낀다
function room(h) { const c = cv(), s = h ? Math.round(h) + 'px' : ''; if (c.style.height !== s) { c.style.height = s; R?.resize(); } }
// 끊겼던 인터넷이 돌아오면 멀리서 보던 화면을 그 동네로 다시 데려간다
let cut = false, lostN = 0, blinds = 0, GEO = null; const revive = () => { if (!R || R.lost) return; if (view === 'win' && pageEl && !pageEl._real) pageEl._scene?.(1); else if (view === 'today' && heroO && !wide()) heroAt(heroO, 1); else if (view === 'full') $('#rty', pageEl)?.click(); };
addEventListener('online', () => R?.again());
addEventListener('resize', () => { if (!R) return; R.cam.ox = view === 'map' || wide() ? OX() : R.cam.ox; if (view === 'today') go('today', 1); else if (view === 'win') pageEl?._scene?.(1); else room(0); R.resize(); if (el && view === 'map') size(snap); });

// ---------------------------------------------------------------- 어느 화면이 도시를 쓰는지
// today 첫 화면, map 지도, win 매물·단지 화면의 창, full 그림이 가득한 화면(해, 창밖, 걷는 길), film 이야기, cover 가려짐
export function go(v, now, pg) {
  if (v === 'cover' && wide() && !from && R) { go('today', now); view = 'cover'; return; } // 넓은 화면에서 다른 탭으로 바로 들어와도 옆에 도시가 서 있게
  if (snb && R) { snq.unshift(snb.q); unsnap(); }
  if (R) R.arr = null; const was = view; view = v; pageEl = pg || null; document.body.dataset.view = v; const labsOn = v === 'map' || (wide() && v !== 'film' && v !== 'full' && v !== 'win'); $('#labs').style.opacity = labsOn ? 1 : 0; if (!R) return; if (v !== 'today' || wide()) cv().style.transform = '';
  if (was === 'full' && v !== 'full') { R.unlook(); R.floor(0); } if (v !== 'win' && v !== 'full') R.floor(0);
  if (v === 'cover' && !wide()) { R.stop(); if (snq.length) setTimeout(shoot, 500); return; } R.mute = !(v === 'map' || v === 'full' || (wide() && v !== 'film')); if (v !== 'map') stopTm();
  if (v === 'win' && !wide()) { R.sky(env(), 1); pageEl?._scene?.(now); R.start(); return; }
  if (v === 'full') { R.fly = null; R.vel = null; R.set(() => NO, () => NO, 1); room(0); R.sky(env(), now ? 1 : 500); R.start(); pageEl?._scene?.(now); return; }
  if (v === 'win') { room(0); R.start(); pageEl?._scene?.(now); from = from || 'today'; return; }
  if (v === 'today') {
    const w = wide(); R.mark(-1); if (sel) { sel = null; if (el && mode !== 'tm') panel(); } room(w ? 0 : ($('#hero')?.offsetHeight || 340) + 30); R.sky(env(), now ? 1 : 900); R.set(() => NO, i => nowC.has(i) ? a1(GAM, .5) : NO, 1); R.start();
    if (heroO) heroAt(heroO, now || was !== 'today'); else if (!R.shown) { R.arrive(show, 2600); } else R.to({ ...HERO(), ox: w ? OX() : 0, oy: 0 }, now || calm ? 1 : 1500);
  } else if (v === 'map') { room(0); R.choose(-1); R.selB = -1; if (!R.shown) R.arrive(show, 2600); paint(now ? 1 : 600); R.sky(env(), 600); R.start(); if (pend) { const f = pend; pend = null; f(); } else if (from !== 'map' && from !== 'mapcover') { Object.assign(R.cam, { ...HOME(), d: HOME().d * 1.12 }); R.to(HOME(), now || calm ? 1 : 900); } else R.to({ ox: OX(), oy: 0, pitch: flat ? 0 : Math.min(R.cam.pitch, 1.2) }, 300); netBar(); }
  else R.start();
  if (v !== 'cover') from = v; else if (from === 'map') from = 'mapcover';
}
// 소개 화면이 덮고 있는 동안에는 지도 조각만 받아 두고 그리지 않는다. 처음 켤 때 그림 장치에 일이 몰리지 않게 한다
let veil = false, due = false;
const show = () => { if (veil) { due = true; return; } R.hold = false; R.dirty = true; };
export const cover = v => { veil = v && !wide(); if (!veil && due) { due = false; if (R && !R.dead) show(); } };
const HOME = () => ({ x: 330, y: 60, d: wide() ? 4700 : 5000, pitch: flat ? 0 : .80, yaw: flat ? 0 : -.22, ox: OX(), oy: 0 });
const HERO = () => [{ x: 640, y: 40, d: 2300, pitch: 1.24, yaw: -.34 }, { x: 60, y: -700, d: 1900, pitch: 1.22, yaw: .3 }, { x: -2900, y: -1100, d: 2300, pitch: 1.22, yaw: .3 }][heroRg];
export const hero = r => { heroRg = r; };

// ---- 단지나 매물 하나를 겨눈다. 가려지지 않고 해가 드는 쪽에서
const span = i => { const B = R.of(i); if (!B.length) return 9; let r = 5; for (const b of B) r = Math.max(r, Math.hypot(b.x - R.pos[i * 2], b.y - R.pos[i * 2 + 1])); return r; };
// 자리: 단지를 알면 그 단지, 모르면 적힌 좌표. real 은 실제 건물을 찾았는지
export const placeOf = (o, c) => { const i = c ? c.i : -1; return { i, x: i >= 0 && R ? R.pos[i * 2] : o.x, y: i >= 0 && R ? R.pos[i * 2 + 1] : o.y }; };
export function aim(o, c, { oy = -.12, ox = 0, ms = 0, k = 1, still = false, end, pre } = {}) {
  if (!R) return; const p = placeOf(o, c), go1 = (okk, k1 = 0) => { // 조각이 다 온 다음: 정확한 자리와 각도로
    if (R.dead) return; const q2 = placeOf(o, c), real = p.i >= 0 && R.of(p.i).length > 0; if (!okk && !real && (hasNet() || !R.done) && k1 < 6) { if (!k1) pre?.({ real: false, wait: true, cam: R.cam }); R.arrive(f => go1(f, k1 + 1), 4000); return; } // 느린 인터넷: 받는 중이라고 알리고 더 기다린다
    const r = real ? span(p.i) : 12, d = Math.max(62, Math.min(190, r * 3.4 + 34)) * k, bv = real ? R.bestView(p.i, d) : { yaw: -.3, pitch: 1.33 }, cam = { x: q2.x, y: q2.y, d, yaw: bv.yaw, pitch: Math.min(bv.pitch, 1.36), ox, oy };
    if (!real && R.off) { cam.d = 2600; cam.pitch = 1.12; } pre?.({ real, ok: okk && !R.off, cam }); if (!ms || calm) { Object.assign(R.cam, cam); R.tzs = 0; R.dirty = true; if (!calm && !still) { R.cam.d = d * 1.16; R.to(cam, 1500, { end }); } else end?.(); } else R.to(cam, 700, { end });
  };
  R.choose(p.i); const far = Math.hypot(p.x - R.cam.x, p.y - R.cam.y);
  if (ms && R.shown && !calm && net) { R.to({ x: p.x, y: p.y, d: 130 * k, pitch: 1.24, ox, oy }, Math.min(2600, ms + far * .25), { arc: Math.min(1.6, far / 900), end: () => R.arrive(go1, 2500) }); }
  else { R.fly = null; Object.assign(R.cam, { x: p.x, y: p.y, d: net === false ? 2600 : 130 * k, pitch: net === false ? 1.12 : 1.24, yaw: -.3, ox, oy }); R.tzs = 0; if (net === false) { pre?.({ real: false, ok: false, cam: R.cam }); R.dirty = true; } else R.arrive(go1, R.shown ? 3200 : 4500); }
}

// ---- 첫 화면
export function heroAt(o, now) {
  heroO = o; if (!R || view !== 'today' || !o) return; const c = o.key && byKey(o.key), w = wide(); R.selB = -1; if (flagEl) flagEl._o = '';
  aim(o, c, { ox: w ? OX() : .24, oy: w ? -.10 : -.22, ms: now ? 0 : 1300, k: w ? 1.15 : 1, pre: s => { if (R.hold && !s.wait) show(); } });
}
export const heroNow = () => heroO;
// 지금 창에 보이는 실제 동네 그림(나누기 카드에 쓴다)
export const photo = () => { if (!R || !R.shown || R.lost || view !== 'win' || wide()) return null; try { R.draw(); return R.cv; } catch { return null; } };
// ---- 작은 사진: 내 집 카드와 넘기는 카드에 넣을 실제 동네 모습. 도시가 쉬는 동안 한 곳씩 찍고, 지도는 보던 자리로 돌려놓는다
// want 가 거짓이면 이미 넘어간 카드이니 건너뛴다. ht 는 찍을 때의 창 높이
const SNAP = new Map(), snq = []; let snb = null;
export function photoOf(i, f, cb, { want = null, ht = 212, k: near = .64 } = {}) { const k = `${i}:${f}:${ht}`; if (SNAP.has(k)) { cb(SNAP.get(k)); return; } if (dead || wide()) return; snq.push([k, i, f, cb, want, ht, near]); setTimeout(shoot, want ? 60 : 450); }
function shoot() {
  if (snb || view !== 'cover' || wide() || !R || R.lost || !net || !R.hB) return; let q1; do q1 = snq.shift(); while (q1 && q1[4] && !q1[4]()); if (!q1) return; const [k, i, f, cb, , ht, near] = q1; if (SNAP.has(k)) { cb(SNAP.get(k)); shoot(); return; }
  const me = snb = { cam: { ...R.cam }, q: q1 }; room(ht); R.hold = false; R.mute = true; R.sk = null; R.set(() => NO, () => NO, 1); Object.assign(R.env, SKY[sky()], { paint: 0, line: 0, rail: 0, pin: 0 }); R.selB = -1; R.mark(-1); R.start();
  const snap1 = (n = 0, f0 = R.fno) => { if (snb !== me) return; if (me.real && n < 50 && (!n || R.fno === f0 || !R.laid || R.jobs.length)) { if (!n) R.dirty = true; setTimeout(() => snap1(n + 1, f0), n ? 160 : 60); return; } let u = ''; /* 땅과 그림자까지 새로 칠한 다음에 찍는다 */ if (me.real) try { R.draw(); const s = R.cv, c = document.createElement('canvas'); c.width = 640; c.height = Math.round(640 * s.height / s.width); c.getContext('2d').drawImage(s, 0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', .84); } catch { /* 사진이 없으면 그림을 그대로 둔다 */ } unsnap(); if (u) { SNAP.set(k, u); if (SNAP.size > 48) SNAP.delete(SNAP.keys().next().value); cb(u); } shoot(); };
  aim(DB.C[i], DB.C[i], { oy: -.05, k: near, still: true, pre: s => { if (s.wait) return; me.real = s.real; if (s.real && f) R.floor(f); }, end: () => { if (snb === me) R.arrive(() => setTimeout(() => snap1(), 120), 2600); } });
}
function unsnap() { const s = snb; snb = null; R.fly = null; R.arr = null; R.floor(0); R.choose(sel?.c ?? -1); Object.assign(R.cam, s.cam); R.tzs = 0; if (view === 'cover') R.stop(); }
function flag() {
  if (!flagEl) { flagEl = document.createElement('div'); flagEl.className = 'lab c flag'; flagEl.setAttribute('aria-hidden', 'true'); document.body.insertBefore(flagEl, $('#app')); }
  const o = heroO, sc = $('#t-today')?.scrollTop || 0, on = view === 'today' && o && R.cam.d < 420 && !R.arr && sc < 40; flagEl.style.opacity = on ? 1 : 0; if (!on) return;
  if (flagEl._o !== o.id) { flagEl._o = o.id; flagEl.innerHTML = `<span>${esc(o.n.length > 11 ? o.n.slice(0, 10) + '…' : o.n)}</span><b>${won(vw(o).pr)}</b><em>${say(vw(o).gap)} 싸요</em>`; flagEl._l = wide() ? 0 : 12; const F0 = $('#frs')?.closest('.frs')?.getBoundingClientRect(); flagEl._t = Math.max(0, F0?.right || 0, ...['#hl', '#cnt'].map(k => $(k)?.getBoundingClientRect().right || 0)) + (wide() ? 10 : 6); flagEl._y = F0?.bottom || 0;
    const room = innerWidth - 8 - flagEl._t; for (const k of ['', 'f1', 'f2']) { flagEl.className = 'lab c flag ' + k; if ((flagEl._w = flagEl.offsetWidth) <= room) break; } flagEl._h = flagEl.offsetHeight; flagEl._no = flagEl._w > room; } // 제목 옆 자리가 좁으면 글자를 줄이고, 더 좁으면 싼 만큼만 적는다. 그래도 없으면 제목 옆에는 띄우지 않는다
  const c = o.key && byKey(o.key), p = c ? R.project(R.pos[c.i * 2], R.pos[c.i * 2 + 1], R.cHeight(c.i)) : R.project(o.x, o.y, R.zAt(o.x, o.y) + 6); if (!p) return; let y = p[1] - flagEl._h - 9; const top = ($('#t-today>.top')?.getBoundingClientRect().bottom || 60) + 2, by = y < flagEl._y + 4, lf = by ? flagEl._t : flagEl._l; if (by && flagEl._no) { flagEl.style.opacity = 0; return; } y = Math.max(top, y); const x = Math.min(innerWidth - flagEl._w - 8, Math.max(lf, p[0] - flagEl._w / 2)); flagEl.style.setProperty('--ax', Math.max(16, Math.min(flagEl._w - 16, p[0] - x)).toFixed(1) + 'px'); flagEl.style.transform = `translate(${x.toFixed(1)}px,${(y - sc).toFixed(1)}px)`;
}
export function heroScroll(y, H) { if (!R || view !== 'today' || wide()) return; cv().style.transform = y > 0 ? `translate3d(0,${(-y * .34).toFixed(1)}px,0)` : ''; if (y > H * 1.02) R.stop(); else if (!R.raf) R.start(); if (flagEl) flag(); }

// ---- 매물·단지 화면 위쪽의 창. 화면 요소 .win 이 있는 만큼 실제 동네가 보인다
export function windowOn(el2, o, c, { floor, tag, dong } = {}) {
  const W = $('.win', el2); if (!W) return; if (dead) { el2._dead?.(); return; }
  el2._stage = 'win'; el2._scene = now => {
    if (!R) return; const h = W.offsetHeight + 30; if (!wide()) { room(h); cv().style.transform = `translate3d(0,${(-el2.scrollTop * .34).toFixed(1)}px,0)`; } R.set(() => NO, () => NO, 1); R.sky(env(), 1); R.mark(-1); R.selB = -1; if (R.hold) R.hold = false;
    aim(o, c, { ox: wide() ? OX() : 0, oy: wide() ? -.08 : -.16, ms: wide() ? 1200 : 0, pre: s => { if (s.wait) { el2._seen?.(s); return; } el2._real = s.real; if (s.real && floor?.()) R.floor(floor(), dong?.() || 0); W.classList.add('live'); W.classList.toggle('far', !s.real); el2._seen?.(s); }, end: () => el2._tagOn?.() }); void now; void tag;
  };
  el2._floor = f => { if (view === 'win' && R && el2._real) R.floor(f, dong?.() || 0); };
  el2.addEventListener('scroll', () => { if (view !== 'win' || wide() || !R) return; const y = el2.scrollTop, H = W.offsetHeight; cv().style.transform = `translate3d(0,${(-y * .34).toFixed(1)}px,0)`; if (y > H + 20) R.stop(); else if (!R.raf) R.start(); }, { passive: true });
}
// 넓은 화면에서 단지를 열면 옆의 도시도 그 단지로 날아간다(위의 창이 대신한다)
export function focus() { /* windowOn 이 맡는다 */ }

// 이야기 화면이 쓰는 문
export const cine = {
  get ok() { return !!R; },
  to(c, ms = 2600, o) { if (!R) return; room(0); if (R.hold) show(); R.to({ ox: OX(), oy: 0, ...c }, calm ? 1 : ms, o); },
  // 가까운 거리에서 시작하는 장면: 조각을 먼저 받아 온 다음 조금 뒤에서 다가간다
  open(c) { if (!R) return; room(0); R.fly = null; const e = { ox: OX(), oy: 0, ...c }, far = net === false; if (far) { e.d = 2600; e.pitch = 1.2; } Object.assign(R.cam, e, { d: e.d * 1.3 }); R.tzs = 0; const run = () => { if (R.dead || view !== 'film') return; if (R.hold) show(); R.to(e, calm ? 1 : 4200, { end: () => cine.drift(.00005) }); }; far ? run() : R.arrive(run, 4000); },
  home(i, k = 1.5) { if (!R) return; room(0); const c = DB.C[i]; aim({ x: c.x, y: c.y }, c, { ox: OX(), oy: -.30, ms: 1500, k, pre: s => { if (R.hold && !s.wait) show(); }, end: () => cine.drift(.00007) }); },
  paint(f, ms = 1400) { if (R) R.set(i => { const c = f?.(DB.D[i]); return c ? [c[0], c[1], c[2], 1] : NO; }, () => NO, ms); },
  sky(k, on, ms = 900) { const E = SKY[k]; R?.sky({ ...E, gr: on ? [E.gr[0] * .45, E.gr[1] * 1.03, E.gr[2] + .13] : E.gr, rail: 0, paint: on ? .76 : 0, line: on ? .9 : 0, pin: 0 }, ms); },
  drift(v) { if (R) R.drift = calm ? 0 : v; }, selC(i) { R?.choose(i); }, top(i) { return R?.M && R.hB ? R.project(R.pos[i * 2], R.pos[i * 2 + 1], R.cHeight(i)) : null; },
};

// ---------------------------------------------------------------- 지도 화면
const ORDER = ['now', 'budget', 'price', 'time', 'low', 'grade', 'value', 'move', 'tm'];
export function render(root) {
  el = root; el.innerHTML = `<div class="mtop"><button class="mbar" data-act="go" data-to="find-complex">${ic('search', 20)}<span>단지, 동네, 역 이름</span></button><div class="hs" id="mm"></div></div>
  <div class="mfab"><button class="cmps" data-act="mnorth" aria-label="북쪽을 위로" hidden><i></i></button><button data-act="mlay" aria-label="지도 보기 고르기">${ic('layers', 23)}</button><button data-act="mflat" aria-label="2D 3D 바꾸기">${flat ? '2D' : '3D'}</button><button data-act="mhome" aria-label="전체 보기">${ic('target', 23)}</button><button data-act="mflt" aria-label="단지 거르기">${ic('filter', 23)}</button></div>
  <button class="mcred" data-act="go" data-to="src">© OpenStreetMap, Copernicus</button>
  <div class="msheet"><button class="grab" aria-label="목록 펼치기"><i></i></button><div class="in"></div></div>`;
  chipsUI(); const g = $('.grab', el); let y0 = null, h0 = 0; const ms = $('.msheet', el);
  g.addEventListener('pointerdown', e => { y0 = e.clientY; h0 = ms.offsetHeight; g.setPointerCapture(e.pointerId); ms.style.transition = 'none'; });
  g.addEventListener('pointermove', e => { if (y0 != null) { ms.style.height = Math.max(96, Math.min(el.clientHeight * .82, h0 + y0 - e.clientY)) + 'px'; fab(); } });
  g.addEventListener('pointerup', e => { const d = y0 - e.clientY; y0 = null; ms.style.transition = ''; size(Math.abs(d) < 6 ? (snap + 1) % 2 : d > 30 ? Math.min(2, snap + 1) : d < -30 ? Math.max(0, snap - 1) : snap); });
  const go1 = () => { if (!R) { noMap(); return; } size(wide() ? 2 : snap); mode === 'tm' ? player() : sel ? 0 : panel(); netBar(); }; if (R || dead) go1(); else ready?.then(go1);
}
const noMap = () => {
  size(2); panel(); const can = GEO && window.WebGL2RenderingContext && window.DecompressionStream; $('.msheet .in', el).insertAdjacentHTML('afterbegin', `<div class="empty"><b>${can ? '지금은 3D 지도를 그리지 못했어요' : '이 기기에서는 3D 지도를 그릴 수 없어요'}</b>대신 아래 목록에서 동네를 고르세요.${can ? '<button class="btn line" id="rdraw" style="margin-top:14px">다시 그려 보기</button>' : ''}</div>`);
  const b = $('#rdraw', el); if (b) b.onclick = () => { if (R) return; dead = false; blinds = 0; document.body.classList.remove('noland'); const c = cv(), nw = c.cloneNode(); nw.hidden = false; nw.classList.remove('on'); c.replaceWith(nw); mount(GEO); if (R) { size(snap === 2 ? 0 : snap); panel(); } else { noMap(); toast('아직 그릴 수 없어요. 앱을 껐다 켜면 될 때가 있어요'); } };
};
function netBar() { const b = $('.mtop', el); if (!b) return; let x = $('.mnet', b); const off = !hasNet() && FR.live; if (!off) { x?.remove(); return; } if (!x) b.insertAdjacentHTML('beforeend', '<p class="mnet">인터넷이 끊겨 멀리서 본 모습만 보여요</p>'); }
const chipsUI = () => { $('#mm', el).innerHTML = (found ? ['fit', ...ORDER] : ORDER).map(k => `<button class="chip" data-act="mmode" data-k="${k}" aria-pressed="${mode === k}">${V[k].n}</button>`).join(''); };
function paint(ms = 700, fast) { const v = V[mode]; if (!R) return; R.set(i => v.d(DB.D[i]), fast && R.cam.d > 3400 ? null : i => { const c = DB.C[i]; return (ok(c) && (c.n12 || c.hh >= 100)) || (mode === 'fit' && found?.c.has(i)) || (mode === 'now' && nowC.has(i)) ? v.c(c) : NO; }, ms); clearTimeout(lastSet); lastSet = setTimeout(relabel, 60); }
const HT = () => { const t = mode === 'tm' ? 218 : mode === 'budget' ? 214 : 92; return wide() ? [t + 58, Math.round(el.clientHeight * .5), el.clientHeight - 190] : [t, Math.round(el.clientHeight * (mode === 'tm' ? .36 : .46)), Math.round(el.clientHeight * .74)]; };
function size(s) { snap = s; $('.msheet', el).style.height = HT()[s] + 'px'; fab(); }
function fab() { const h = parseFloat($('.msheet', el).style.height) || 100, f = $('.mfab', el), b = Math.min(h, el.clientHeight * .5); f.style.bottom = `calc(${wide() ? h + 14 : b + 78}px + var(--sb))`; f.hidden = h > el.clientHeight * .6 || wide(); const c = $('.mcred', el); c.style.bottom = `calc(${b + 70}px + var(--sb))`; c.hidden = f.hidden; }
function compass() { const b = $('.cmps', el || document); if (!b || !R) return; const y = ((R.cam.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; b.hidden = Math.abs(y) < .5 || flat; $('i', b).style.transform = `rotate(${(y * 57.3).toFixed(0)}deg)`; }

// ---- 이름표: 겹치면 덜 중요한 것을 뺀다. 고른 것은 빼지 않는다
let want = [];
const few = () => mode === 'fit' && found && found.c.size <= 30;
function relabel() {
  if (!R || !R.w || !R.hB || view === 'film' || view === 'win' || view === 'full' || (view === 'cover' || view === 'today') && !wide()) return; const d = R.cam.d, v = V[mode], c0 = [], nm = lay().name; R.mat(); if (mode === 'budget') buds();
  if ((d > 4100 || view === 'today' && d > 700 || wide() && d > 3300) && !few()) for (const g of DB.G) { const L = DB.D.filter(x => x.g === g.i), dd = L.slice().sort((a, b) => b.n12 - a.n12)[0]; let val = mode === 'move' ? pct(g.m3) : mode === 'fit' ? (L.reduce((s, x) => s + (found?.d.get(x.i) || 0), 0) || '') : mode === 'now' ? (nowG.get(g.i) ? nowG.get(g.i) + '곳' : '') : mode === 'low' ? (L.reduce((s, x) => s + (q.lowD.get(x.i) || 0), 0) + '건') : mode === 'time' ? v.v(dd) : mode === 'value' ? '' : mode === 'budget' ? '' : v.v({ ...g, c: 1, g: g.i }); if (mode === 'budget') { const k = L.filter(x => bz.d[x.i] >= 3).length, m = L.filter(x => bz.d[x.i] >= 0).length; val = m ? k ? `33평 ${Math.round(k / m * 100)}%` : '' : ''; } if (mode === 'fit' && val) val += '곳'; if ((mode === 'fit' || mode === 'now') && !val) continue; c0.push({ k: 'g' + g.i, x: g.x, y: g.y, z: () => R.zAt(g.x, g.y), w: mode === 'price' || mode === 'grade' ? g.v12 * .25 + g.ppa * 22 : mode === 'now' ? (nowG.get(g.i) || 0) * 900 + g.v12 * .2 : g.v12 + (g.sd === 0 ? 3500 : 0), t: short(g), v: val, cl: 'g', o: g }); }
  else if (d > 1150 && !few()) for (const o of DB.D) { if (!o.ppa) continue; const val = v.v(o); if (v.only && !v.only(o)) continue; c0.push({ k: 'd' + o.i, x: o.x, y: o.y, z: () => R.heightAt(o.i), w: mode === 'low' ? (q.lowD.get(o.i) || 0) * 200 + o.n12 : mode === 'now' ? (nowD.get(o.i) || 0) * 400 : o.n12, t: o.n, v: val, cl: 'd', o }); }
  else for (const o of DB.C) { if ((!ok(o) || !(o.n12 || o.hh >= 100)) && !(mode === 'now' && nowC.has(o.i)) && !(mode === 'fit' && found?.c.has(o.i))) continue; const X = R.pos[o.i * 2], Y = R.pos[o.i * 2 + 1]; if (Math.abs(X - R.cam.x) > d * 1.6 || Math.abs(Y - R.cam.y) > d * 1.6) continue; const hot = mode === 'now' && nowC.has(o.i); if (v.only && !v.only(o) && !(mode === 'now' && nm && d < 420)) continue; const val = sel?.c === o.i && sel.p && (mode === 'price' || mode === 'now' && !hot) ? sel.p : mode === 'now' && !hot ? V.price.v(o) : v.v(o); if (!val) continue; c0.push({ k: 'c' + o.i, x: X, y: Y, i: o.i, z: () => R.cHeight(o.i), w: (mode === 'low' ? 900 : hot ? 4e5 + nowC.get(o.i).sc * 9000 : mode === 'fit' ? 2e5 * found.c.get(o.i) : 0) + (o.hh || 60) + o.n12 * 14, t: o.n, v: val, e: hot ? say(vw(nowC.get(o.i)).gap) + ' 싸요' : '', cl: 'c' + (sel?.c === o.i ? ' sel' : hot ? ' hot' : mode === 'now' ? ' q' : ''), o }); }
  if (d > 1150 && d < 9000) for (const [t, x, y] of [['한강', 92, 196], ['한강', -690, 640], ['한강', 1120, 620]]) c0.push({ k: 'r' + x, x, y, z: () => .2, w: 900, t, v: '', cl: 'rvr' });
  if (nm && d > 1150 && d < 9000) for (const [t, x, y] of MT) c0.push({ k: 'm' + t, x, y, z: () => R.zAt(x, y) + 2, w: 700, t, v: '', cl: 'mt' });
  if (d < 1150 && nm) for (const s of DB.ST) { if (Math.abs(s.x - R.cam.x) > d * 1.2 || Math.abs(s.y - R.cam.y) > d * 1.2) continue; c0.push({ k: 's' + s.i, x: s.x, y: s.y, z: () => R.zAt(s.x, s.y) + .4, w: 3e5, t: s.n.replace(/역$/, '') + '역', v: '', cl: 'stn', o: s }); }
  if (mode === 'time') for (const w of times().ws) c0.push({ k: 'w' + w.i, x: w.x, y: w.y, z: () => R.zAt(w.x, w.y) + 3, w: 1e9, t: w.n + '역', v: '', cl: 'pin' });
  if (sel?.c != null) { const o = DB.C[sel.c], i = c0.find(x => x.k === 'c' + o.i); if (i) i.w = 1e12; else c0.push({ k: 'c' + o.i, x: R.pos[o.i * 2], y: R.pos[o.i * 2 + 1], i: o.i, z: () => R.cHeight(o.i), w: 1e12, t: o.n, v: V.price.v(o), cl: 'c sel', o }); }
  c0.sort((a, b) => b.w - a.w); want = []; const W = wide(), ar = $('#app').getBoundingClientRect(), used = [], on1 = view === 'map' && el; if (on1 && !W && !$('.mfab', el).hidden) { const f = $('.mfab', el).getBoundingClientRect(); used.push([f.left - 6, f.top - 4, f.right + 6, f.bottom + 4]); const cr = $('.mcred', el).getBoundingClientRect(); if (cr.width) used.push([cr.left, cr.top, cr.right, cr.bottom]); } if (W) used.push([0, 0, ar.right + 6, innerHeight]);
  const top = W ? 20 : on1 ? $('.mtop', el).getBoundingClientRect().bottom + 2 : 80, bot = W ? innerHeight - 16 : innerHeight - 70 - (parseFloat($('.msheet', el)?.style.height) || 106);
  const boxOf = (c, p, m) => { const cc = c.cl[0] === 'c', tx = m ? 0 : Math.min(c.t.length, 9), vl = String(c.v).length, w = cc ? Math.max(tx * 12, vl * (m ? 8.6 : 10), c.e ? 62 : 0) / 2 + (m ? 10 : 13) : (tx * 13.2 + vl * 8.6) / 2 + 14, h = cc ? m ? 13 : c.cl === 'c q' ? 20 : 25 : 15, up = cc ? 14 : 5; return [p[0] - w, p[1] - h * 2 - up, p[0] + w, p[1] + 3]; };
  const hit = (r, me) => r[1] < top || (on1 && !W && innerWidth > 560 && r[1] < top && r[0] < ar.right && r[2] > ar.left) || used.some(u => u !== me && r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]), at = c => { const p = R.project(c.x, c.y, c.z()); return !p || p[0] < 14 || p[0] > R.w - 14 || p[1] > bot ? null : p; };
  // 찾은 집은 하나도 빠지지 않게: 값만 적은 작은 이름표, 자리가 없으면 점. 그다음 넉넉한 곳부터 이름을 붙인다
  if (few()) { const A = []; for (const c of c0) { if (c.cl[0] !== 'c') continue; const p = at(c); if (!p || p[1] < top) continue; let r = boxOf(c, p, 1); c.sm = 1; c.dot = hit(r) ? 1 : 0; if (c.dot) r = [p[0] - 7, p[1] - 7, p[0] + 7, p[1] + 7]; used.push(r); want.push(c); A.push([c, p, r]); } for (const [c, p, r] of A) { const q = boxOf(c, p, 0); if (hit(q, r)) continue; used[used.indexOf(r)] = q; c.sm = c.dot = 0; } }
  for (const c of c0) { if (few() && c.cl[0] === 'c') continue; const p = at(c); if (!p) continue; const r = boxOf(c, p, 0); if (hit(r)) continue; used.push(r); want.push(c); if (want.length >= (view === 'today' ? 22 : W ? 60 : 30)) break; }
  const box = $('#labs'), keep = new Set(want.map(w => w.k)); for (const [k, e] of labs) if (!keep.has(k)) { e.remove(); labs.delete(k); }
  for (const w of want) { let e = labs.get(w.k); const bt = w.cl[0] === 'c' || w.cl === 'g' || w.cl === 'd'; if (!e) { e = document.createElement(bt ? 'button' : 'div'); if (bt) { e.dataset.act = w.cl[0] === 'c' ? 'mpick' : w.cl === 'g' ? 'mgu' : 'mdg'; e.dataset.i = w.o.i; } labs.set(w.k, e); box.append(e); } e.className = 'lab ' + w.cl + (w.dot ? ' dot' : w.sm ? ' q' : '') + (mode === 'now' ? ' k-now' : ''); if (few() && w.cl[0] === 'c') e.setAttribute('aria-label', `${w.t} ${w.v}`); const nm1 = esc(w.t.length > 9 ? w.t.slice(0, 8) + '…' : w.t); e.innerHTML = w.dot ? '' : w.cl[0] === 'c' ? `<b>${esc(w.v)}</b>${w.e ? `<em>${esc(w.e)}</em>` : w.sm ? '' : nm1}` : w.cl === 'stn' ? `<i></i>${esc(w.t)}` : `${esc(w.t)}${w.v ? `<b>${esc(w.v)}</b>` : ''}`; e._w = e.offsetWidth; e._h = e.offsetHeight; }
  place();
}
const MT = [['북한산', -20, 1758], ['관악산', -148, -610], ['청계산', 700, -760], ['남산', 72, 568], ['도봉산', 310, 2210], ['수락산', 900, 2210], ['남한산성', 1800, -220], ['광교산', 320, -1690], ['아차산', 1080, 790]];
let rl = 0; function place() { flag(); if (view === 'win') { pageEl?._tag?.(R); return; } if (view === 'full') { pageEl?._frame?.(R); return; } const now = performance.now(); if (now - rl > 170) { rl = now; clearTimeout(lastSet); lastSet = setTimeout(relabel, 90); } for (const w of want) { const e = labs.get(w.k); if (!e) continue; if (w.i != null) { w.x = R.pos[w.i * 2]; w.y = R.pos[w.i * 2 + 1]; } const p = R.project(w.x, w.y, w.z()); if (!p) { e.style.visibility = 'hidden'; continue; } e.style.visibility = ''; const up = w.dot ? -(e._h || 16) / 2 : w.cl[0] === 'c' ? 13 : w.cl === 'stn' ? -9 : 4; e.style.transform = `translate(${(p[0] - (e._w || 40) / 2).toFixed(1)}px,${(p[1] - (e._h || 20) - up).toFixed(1)}px)`; } }

// ---- 고르기와 아래 판
function pick(h) { if (mode === 'tm') { if (h) setMode('price'); else return; } if (!h || h.t === 4) { if (sel) { clear(); panel(); } return; } if (h.t === 3) { const o = PINS[h.i], c = o.key && byKey(o.key); if (c) selC(c.i, R.cam.d > 1200); else selO(o); return; } if (h.t === 2) { selC(h.i); return; } if (sel?.c != null && R.cam.d < 1150) { clear(); panel(); return; } selD(h.i); }
function clear() { sel = null; if (R) { R.mark(-1); R.choose(-1); R.selB = -1; relabel(); } }
const tight = o => ({ x: o.x, y: o.y, d: o.d, pitch: flat ? 0 : 1.12, yaw: flat ? 0 : R.cam.yaw > 1 || R.cam.yaw < -1 ? -.3 : R.cam.yaw });
function fitC(i) { const h = (parseFloat($('.msheet', el)?.style.height) || 300) + 64, oy = wide() ? 0 : Math.min(.42, h / innerHeight * .72); return { ...tight({ x: R.pos[i * 2], y: R.pos[i * 2 + 1], d: 170 }), ox: OX(), oy }; }
// 단지 위에 붙는 빠른 보기 단추
const quick = i => dead || flat ? '' : `<div class="qk"><button data-act="go" data-to="sun-${i}">${ic('sun', 21)}해 드는 시간</button><button data-act="go" data-to="look-${i}">${ic('window', 21)}창밖 보기</button><button data-act="go" data-to="walk-${i}">${ic('walk', 21)}역까지 걷기</button></div>`;
function selC(i, fly) {
  const c = DB.C[i]; sel = { c: i }; R.mark(-1); R.choose(i); const t = main(c), g = gOf(c), w = worth(t), O = byKeyNow(keyOf(c));
  $('.msheet .in', el).innerHTML = `<div style="display:flex;gap:14px;align-items:flex-start;padding-top:4px"><div style="flex:1;min-width:0"><h2>${esc(c.n)}</h2><p class="sub sm">${esc(addr(c))}, ${c.by || '?'}년${c.hh ? ', ' + n(c.hh) + '세대' : ''} ${tagsOf(c)}</p></div>${stamp(w, true)}</div>
   <div style="display:flex;align-items:baseline;gap:8px;margin-top:10px"><span class="sub sm">${pyeong(t.a)}평 시세</span><span style="font-size:27px;font-weight:780;letter-spacing:-.034em">${t.est ? won(t.est) : '거래 없음'}</span></div>
   ${offBox(O)}<div class="btns" style="margin-top:12px"><button class="btn" data-act="cx" data-c="${c.i}" data-t="${t.i}">자세히 보기</button></div>${quick(i)}
   <div style="margin-top:12px">${[['가까운 역', `${DB.ST[c.st[0][0]].n}역 ${walk(c.st[0][1])}`], [times().ws.map(w1 => w1.n).join('·') + '역까지', `약 ${times().c[i]}분`], ['석 달 지역 변화', `<span class="${cls(g.m3)}">${pct(g.m3)}</span>`], ['급지', gradeUI(c)]].map(x => `<div class="kv"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>`; size(wide() ? 2 : 1); $('.msheet .in', el).scrollTop = 0; if (fly || R.cam.d > 1150) R.to(fitC(i), 1700, { arc: .35, end: () => relabel() }); else R.to({ oy: fitC(i).oy }, 400); setTimeout(relabel, 30); gradeOf(keyOf(c)).then(v => { if (v && sel?.c === i) $('.msheet .in', el).insertAdjacentHTML('beforeend', `<div class="kv"><span>함께 보는 사람들의 급지</span><b>평균 ${v.avg.toFixed(1)}급지 <span class="dim sm">${v.n}명</span></b></div>`); });
}
function selO(o) { sel = { o: o.id }; R.choose(-1); R.selB = pinIx.get(o.id) ?? -1; R.to({ ...tight({ x: o.x, y: o.y, d: 420 }), oy: wide() ? 0 : .3 }, 1300, { arc: .3 }); $('.msheet .in', el).innerHTML = `<h3 style="padding-top:4px">이 근처에 나온 집</h3>${nRow(o)}<p class="note">정확한 동 위치를 아직 몰라 동네 가운데쯤에 표시했어요.</p>`; size(wide() ? 2 : 1); }
const gradeUI = c => { const k = keyOf(c), m = S.grade[k]; return `<span style="display:inline-flex;align-items:center;gap:6px"><button class="ib" style="width:36px;height:36px;font-size:20px" data-act="gr" data-c="${c.i}" data-d="1" aria-label="낮추기">−</button>${m || c.gr}급지${m && m !== c.gr ? ` <span class="tag w">내 생각</span>` : ''}<button class="ib" style="width:36px;height:36px;font-size:20px" data-act="gr" data-c="${c.i}" data-d="-1" aria-label="올리기">+</button></span>`; };
function selD(i) { const d = DB.D[i], g = DB.G[d.g]; sel = { d: i }; R.mark(i); R.choose(-1); const L = d.c.map(k => DB.C[k]).filter(c => ok(c) && c.ppa && (!V[mode].only || V[mode].only(c))).sort(V[mode].sort);
  $('.msheet .in', el).innerHTML = `<div class="hd" style="padding-top:2px"><div><h2>${esc(d.n)}</h2><p class="sub sm">${esc(g.n)}, 단지 ${d.c.length}곳</p></div><button class="chip on" data-act="mzoom" data-i="${i}">가까이 보기</button></div>
   <div class="tri" style="margin-top:4px"><div><small>33평 환산</small><b>${wonR(d.ppa * 84)}</b></div><div><small>석 달 변화</small><b class="${cls(g.m3)}">${pct(g.m3)}</b></div><div><small>1년 거래</small><b>${n(d.n12)}건</b></div></div>
   <div style="margin-top:10px">${L.slice(0, 30).map(c => cRow(c, main(c), mode === 'price' ? '' : `<b>${esc(String(V[mode].v(c)))}</b><span class="s">${won(main(c).est)}</span>`)).join('') || '<p class="empty">조건에 맞는 단지가 없어요</p>'}</div>`; size(wide() ? 2 : 1); $('.msheet .in', el).scrollTop = 0; }
const inV = o => { if (!R || !R.M) return true; const p = R.project(o.x, o.y, R.hB ? R.zAt(o.x, o.y) : 0); return p && p[0] > 0 && p[0] < R.w && p[1] > 60 && p[1] < R.h - 120; };
function panel() {
  const v = V[mode], b = $('.msheet .in', el), nr = R && R.cam.d < 1150; let L; if (R && !R.M && R.w) R.mat(); if (mode === 'budget') { budget(); return; }
  if (mode === 'now') { const A = hits({ ...S.now, sd: '', g: [], o: 'mix' }), Vw = A.filter(o => inV(o)), X = Vw.length ? Vw : A; b.innerHTML = `<div class="hd" style="margin-bottom:2px"><h3 style="font-size:18px">${!R ? '지금' : Vw.length ? '이 화면에' : '이 근처에는 없고, 전체에'} 싼 집 ${n(X.length)}곳</h3></div>${R ? '<p class="sub sm leg2"><span><i class="a"></i>경매</span><span><i class="z"></i>줍줍</span><span><i class="p"></i>담은 매물</span></p>' : ''}${X.slice(0, 40).map(o => nRow(o)).join('') || '<p class="empty">조건에 맞는 집이 없어요</p>'}`; return; }
  if (mode === 'fit') { const A = [...(found?.c.keys() || [])].map(i => DB.C[i]).sort(v.sort); b.innerHTML = `<div class="hd" style="margin-bottom:2px"><h3 style="font-size:18px">조건에 맞는 단지 ${n(found?.n || A.length)}곳</h3></div>${found && found.n > A.length ? `<p class="sub sm">잘 맞는 순서로 ${A.length}곳을 지도에 올렸어요</p>` : ''}${A.map(c => { const t = DB.T[found.t.get(c.i)]; return cRow(c, t, `<b>${won(found.v.get(c.i))}</b><span class="s">1년 ${n(t.n12)}건</span>`); }).join('') || '<p class="empty">조건을 말로 적으면 이곳에 나와요</p>'}`; return; }
  if (nr) L = DB.C.filter(c => c.ppa && ok(c) && c.n12 >= 2 && inV(c) && (!v.only || v.only(c))).sort(v.sort).slice(0, 40).map(c => cRow(c, main(c), mode === 'price' ? '' : `<b>${esc(String(v.v(c)))}</b><span class="s">${won(main(c).est)}</span>`)).join('');
  else L = DB.D.filter(d => d.ppa && d.n12 >= 20 && inV(d) && (!v.only || v.only(d))).sort(v.sort).slice(0, 40).map(d => dRow(d, String(v.v(d)))).join('');
  const f = [flt.hh && n(flt.hh) + '세대 이상', flt.age && flt.age + '년 이내', flt.sub && '역 가까이', flt.max && wonS(flt.max / 10) + ' 이하'].filter(Boolean);
  b.innerHTML = `<div class="hd" style="margin-bottom:2px"><h3>${mode === 'price' && nr ? '단지마다 가장 많이 팔리는 평형의 시세' : v.t}</h3>${mode === 'time' ? `<button class="more" data-act="stations">${times().ws.map(w => w.n).join('·')}역 기준${ic('edit', 16)}</button>` : ''}</div>${v.lg.length > 1 ? `<div class="lg" style="background:linear-gradient(90deg,${v.lg.join(',')})"></div><div class="lgt"><span>${v.lt[0]}</span><span>${v.lt[1]}</span></div>` : ''}${f.length ? `<p class="note" style="margin-top:8px">거르는 중: ${f.join(', ')}</p>` : ''}<h3 style="margin-top:18px">지금 보이는 ${nr ? '단지' : '동네'}</h3>${L || '<p class="empty">화면을 옮기면 이곳에 나와요</p>'}${mode === 'value' ? '<p class="note">조건 대비 값은 모델 계산이라 보통 7~8% 빗나가요. 방향, 전망, 재건축 기대는 담지 못해요.</p>' : ''}`;
}
const dRow = (d, v, s = '') => `<button class="row" data-act="mdong" data-i="${d.i}"><span class="g"><span class="t">${esc(d.n)}</span><span class="s" style="display:block">${esc(DB.G[d.g].n)}, 1년 ${n(d.n12)}건</span></span><span class="r"><b>${esc(v)}</b>${s ? `<span class="s">${s}</span>` : ''}</span></button>`;
// 예산 지도: 돈을 밀면 살 수 있는 동네가 열린다
function budget() {
  const b = $('.msheet .in', el), P = S.prof, k = Math.max(0, BUD.findIndex(x => x >= bud())); b.innerHTML = `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px"><span class="sub" style="font-weight:600">이 돈이면</span><b id="bgv" style="font-size:27px;font-weight:800;letter-spacing:-.034em"></b></div><input type="range" id="bgr" min="0" max="${BUD.length - 1}" value="${k}" aria-label="집 살 돈"><div class="bgl">${[1, 2, 3, 4].map(i => `<span><i style="background:${rgb(BC(i))}"></i>${SZN[i]}</span>`).join('')}</div><p class="sub sm" id="bgs" style="margin-top:10px"></p>${P.cash ? `<button class="btn soft" id="bgm" style="margin-top:12px"></button>` : `<button class="btn soft" data-act="go" data-to="t-loan" style="margin-top:12px">내 돈과 대출로 얼마까지 되는지 보기</button>`}<div id="bgd"></div>`;
  const r = $('#bgr', b), my = P.cash ? Math.round(maxPrice(P.cash, { area: 84, homes: (P.homes || 0) + 1, regulated: false, first: !!P.first, income: P.income || 0, other: P.other || 0 }) / 10) : 0, d = (ms, list) => { const v = BUD[+r.value]; S.bud = v; r.style.setProperty('--p', r.value / (BUD.length - 1) * 100 + '%'); $('#bgv', b).textContent = won(v); const Z = buds(), c = [0, 0, 0, 0, 0]; let m = 0; Z.d.forEach(x => { if (x >= 0) { c[x]++; m++; } }); $('#bgs', b).innerHTML = `33평을 살 수 있는 동네가 <b style="color:var(--ink)">${n(c[3] + c[4])}곳</b>, 24평까지면 <b style="color:var(--ink)">${n(c[2] + c[3] + c[4])}곳</b>이에요 <span class="dim">(전체 ${n(m)}곳)</span>`; paint(ms, 1); if (list) { save(); paint(200); lst(); } }, lst = () => { const L = DB.D.filter(x => bz.d[x.i] >= 3 && x.n12 >= 20).sort((a, c) => c.ppa - a.ppa).slice(0, 12), M = DB.D.filter(x => bz.d[x.i] === 2 && x.n12 >= 20).sort((a, c) => c.ppa - a.ppa).slice(0, 8); $('#bgd', b).innerHTML = `${L.length ? `<h3 style="margin-top:20px">33평을 살 수 있는 가장 비싼 동네</h3>${L.map(x => dRow(x, wonS(Math.round(x.ppa * 84 / 100) * 100), '33평 평균')).join('')}` : ''}${M.length ? `<h3 style="margin-top:20px">24평까지 되는 가장 비싼 동네</h3>${M.map(x => dRow(x, wonS(Math.round(x.ppa * 59 / 100) * 100), '24평 평균')).join('')}` : ''}<p class="note">그 동네 단지 셋 가운데 하나 넘게 이 값 안에서 살 수 있으면 색을 칠했어요. 최근 실거래로 계산한 시세 기준이고, 세금과 복비는 빼고 셈했어요.</p>`; };
  r.oninput = () => d(120); r.onchange = () => d(120, 1); d(1, 1); const m = $('#bgm', b); if (m) { m.textContent = my ? `내 돈과 대출이면 ${won(my)}까지` : '내 돈으로 계산'; m.onclick = () => { if (!my) return; let i = BUD.findIndex(x => x > my); i = i < 0 ? BUD.length - 1 : Math.max(0, i - 1); r.value = i; d(300, 1); }; }
}
export function setMode(k) { if (!V[k]) return; if (!R || !el) { mode = k; pend = () => setMode(k); return; } if (k !== 'tm') stopTm(); mode = k; clear(); chipsUI(); midX($(`#mm [data-k=${k}]`, el), 1); prep(); R.sky(env(), 500); if (k === 'tm') { tmM = 71; paint(500); size(0); player(); R.to({ ...HOME(), d: wide() ? 5000 : 5600, y: 20 }, 1100, { end: () => { if (mode === 'tm' && view === 'map') { tmM = 0; playTm(); } } }); return; } paint(500); size(wide() ? 2 : snap === 2 ? 1 : k === 'budget' ? 0 : snap); panel(); if (k === 'budget' && R.cam.d < 2000) R.to(HOME(), 1100); }
export function flyTo(o, d = 1500) { if (!R || !el) { pend = () => flyTo(o, d); return; } if (o.pr != null && o.id) { const c = o.key && byKey(o.key); if (c) showC(c.i); else selO(o); return; } R.to({ x: o.x, y: o.y, d, pitch: flat ? 0 : Math.max(.8, Math.min(1.05, R.cam.pitch)), ox: OX(), oy: wide() ? 0 : .12 }, 1300); }
export function showC(i) { if (!R || !el) { pend = () => showC(i); return; } if (mode === 'tm') { mode = 'price'; stopTm(); chipsUI(); paint(300); } selC(i, true); }
// 점들이 위 단추와 아래 판 사이에 다 들어오는 카메라. 넓게 흩어졌으면 바깥 열에 하나는 놓아 준다
function within(P) {
  const w = wide(), q = k => { const a = P.map(p => p[k]).sort((x, y) => x - y), m = P.length > 14 ? Math.floor(a.length * .1) : 0, u = a[0], v = a[a.length - 1], u1 = a[m], v1 = a[a.length - 1 - m]; return v - u < (v1 - u1) * 1.7 + 200 ? [u, v] : [u1, v1]; }, [x0, x1] = q(0), [y0, y1] = q(1), pt = flat ? 0 : .72, H = innerHeight, k = .7529 / H;
  const t = w ? 60 : $('.mtop', el).getBoundingClientRect().bottom + 52, b = w ? H - 60 : H - 78 - (parseFloat($('.msheet', el).style.height) || 300), W = w ? innerWidth - 480 - 120 : innerWidth - 124;
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, d: Math.max(330, Math.min(9000, Math.max((x1 - x0) / (W * k), (y1 - y0) * (flat ? 1 : .76) / (Math.max(90, b - t) * k)))), pitch: pt, yaw: 0, ox: w ? OX() : -.13, oy: w ? 0 : 1 - (t + b) / H };
}
export function showResults(res, total = res.length) { const mx = Math.max(...res.map(r => r.s)), mn = Math.min(...res.map(r => r.s)); found = { c: new Map(), d: new Map(), v: new Map(), t: new Map(), n: total }; res.forEach(r => { found.c.set(r.c.i, (r.s - mn) / (mx - mn || 1)); found.v.set(r.c.i, r.v); found.t.set(r.c.i, r.t.i); found.d.set(r.c.d, (found.d.get(r.c.d) || 0) + 1); }); if (!R || !el) { mode = 'fit'; pend = () => showResults(res, total); return; } setMode('fit'); size(wide() ? 2 : 0); R.to(within(res.map(r => [R.pos[r.c.i * 2], R.pos[r.c.i * 2 + 1]])), 1300); }
// ---- 타임머신
let SE = null; const seoul = () => SE || (SE = regionIndex(g => g.sd === 0));
function player() {
  $('.msheet .in', el).innerHTML = `<div class="pl"><button class="play" data-act="tmplay" id="tmb" aria-label="재생"></button><div><div class="when" id="tmw"></div><p class="sub sm" id="tms" style="line-height:1.4"></p></div></div><input type="range" id="tmr" min="0" max="71" value="${tmM}" aria-label="달" style="margin-top:4px"><div class="lgt" style="margin:-6px 0 0">${[0, 14, 28, 43, 57, 71].map((i, k) => { const [y, m] = ymOf(i); return `<span>${k ? String(y).slice(2) : y}.${m}</span>`; }).join('')}</div><div class="lg" style="background:linear-gradient(90deg,${V.tm.lg.join(',')});margin-top:16px"></div><div class="lgt"><span>반년 새 내림</span><span>오름</span></div><p class="note">색은 반년 동안의 변화, 이름표는 33평(전용 84㎡)으로 맞춘 그때 집값이에요. 동네 값은 시군구 지수로 거슬러 올라가 계산했어요.</p>`;
  $('#tmr', el).oninput = e => { stopTm(); tmM = +e.target.value; tmShow(140); }; tmShow(0);
}
function tmShow(ms) { if (ms) paint(ms, 1); const x = seoul(), k = tmM < 6 ? null : x[tmM] / x[tmM - 6] - 1, r = $('#tmr', el); if (!r) return; r.value = tmM; r.style.setProperty('--p', tmM / 71 * 100 + '%'); $('#tmw', el).textContent = `${ymOf(tmM)[0]}년 ${ymOf(tmM)[1]}월`; $('#tms', el).innerHTML = `서울은 지금 값의 <b>${Math.round(x[tmM] / x[71] * 100)}%</b>${k == null ? '' : `, 반년 새 <b class="${cls(k)}">${pct(k)}</b>`}`; $('#tmb', el).innerHTML = ic(tmOn ? 'pause' : 'playf', 23); }
function stopTm() { if (tmOn) { clearInterval(tmOn); tmOn = 0; if (el && $('#tmr', el)) { paint(200); tmShow(0); } } }
function playTm() { if (tmM >= 71) tmM = 0; clearInterval(tmOn); tmOn = setInterval(() => { if (tmM >= 71 || mode !== 'tm') { stopTm(); return; } tmM++; tmShow(250); }, 250); tmShow(250); }
export function refresh() { if (R && el && view === 'map' && mode !== 'tm') { prep(); paint(300); panel(); } }
export function fresh() { prep(); if (!R) return; if (view === 'today') R.set(() => NO, i => nowC.has(i) ? a1(GAM, .5) : NO, 1); else if (view === 'map' && mode !== 'tm') { paint(300); panel(); } }

// ---- 보기 고르는 판
const LG = { now: `background:${rgb(GAM)}`, budget: `background:linear-gradient(135deg,${[1, 2, 3, 4].map(k => rgb(BC(k))).join(',')})` };
function layers() {
  const L = lay(), w = sheet(`<h2>지도 보기</h2><p class="sub sm" style="margin:14px 0 8px">무엇을 색으로 볼까요</p><div class="lyg">${ORDER.map(k => `<button data-k="${k}" aria-pressed="${mode === k}"><i style="${LG[k] || `background:linear-gradient(135deg,${V[k].lg.join(',')})`}"></i>${V[k].n}</button>`).join('')}</div><p class="sub sm" style="margin:20px 0 6px">하늘</p>${seg('lsk', SKIES, sky())}<div style="margin-top:10px">${toggle('lra', '지하철 노선', L.rail)}${toggle('lna', '역과 산 이름', L.name)}${toggle('lli', '동네 경계선', L.line)}${toggle('ltr', '나무', L.trees)}</div>`, { tall: 0 });
  $$('.lyg button', w).forEach(b => b.onclick = () => { closeSheet(); setMode(b.dataset.k); }); $('#lsk', w).addEventListener('seg', e => setSky(e.detail)); for (const [id, k] of [['lra', 'rail'], ['lna', 'name'], ['lli', 'line'], ['ltr', 'trees']]) $(`[data-tog=${id}]`, w).addEventListener('tog', e => { L[k] = e.detail ? 1 : 0; save(); R?.sky(env(), 400); relabel(); });
}
let gt = 0;
on({
  mmode: d => setMode(d.k), mlay: () => layers(), mnorth: () => R?.to({ yaw: 0 }, 500, { end: compass }), mhome: () => { clear(); size(wide() ? 2 : 0); R?.to(HOME(), 1300); mode === 'tm' ? player() : panel(); }, tmplay: () => tmOn ? stopTm() : playTm(),
  mflat: (d, b) => { flat = !flat; b.textContent = flat ? '2D' : '3D'; R?.to({ pitch: flat ? 0 : R.cam.d < 1150 ? 1.1 : .82, yaw: flat ? 0 : -.22 }, 800, { end: compass }); },
  mgu: d => { const g = DB.G[d.i]; R?.to({ x: g.x, y: g.y, d: 2500, oy: wide() ? 0 : .1 }, 1100); }, mdg: d => selD(+d.i),
  mdong: d => { const o = DB.D[d.i]; flyTo(o, 1900); selD(+d.i); }, mzoom: d => { const o = DB.D[d.i]; size(wide() ? 2 : 0); clear(); flyTo(o, 620); }, mpick: d => { if (view === 'map') selC(+d.i); else { nav.tab('map'); showC(+d.i); } },
  gr: d => { const c = DB.C[d.c], k = keyOf(c), v = Math.max(1, Math.min(9, (S.grade[k] || c.gr) + +d.d)); if (v === c.gr) delete S.grade[k]; else S.grade[k] = v; save(); clearTimeout(gt); gt = setTimeout(shareGrades, 1500); selC(c.i); if (mode === 'grade') paint(400); },
  mflt: () => { sheet(`<h2>단지 거르기</h2><p class="sub sm" style="margin:16px 0 6px">세대수</p>${seg('fh', [[0, '전체'], [300, '300+'], [500, '500+'], [1000, '1천+'], [3000, '3천+']], flt.hh)}<p class="sub sm" style="margin:16px 0 6px">지은 지</p>${seg('fa', [[0, '전체'], [5, '5년'], [10, '10년'], [15, '15년'], [25, '25년']], flt.age)}<p class="sub sm" style="margin:16px 0 6px">시세 상한</p>${seg('fm', [[0, '전체'], [50000, '5억'], [90000, '9억'], [150000, '15억'], [250000, '25억']], flt.max)}<div style="margin-top:8px">${toggle('fs', '역까지 걸어서 15분 안', flt.sub)}</div><button class="btn" data-act="fltok" style="margin-top:18px">지도에 적용</button>`); $('#fh').addEventListener('seg', e => flt.hh = +e.detail); $('#fa').addEventListener('seg', e => flt.age = +e.detail); $('#fm').addEventListener('seg', e => flt.max = +e.detail); $('[data-tog=fs]').addEventListener('tog', e => flt.sub = e.detail); },
  fltok: () => { closeSheet(); paint(500); if (!sel) panel(); toast(flt.hh || flt.age || flt.max || flt.sub ? '조건에 맞는 단지만 남겼어요' : '모든 단지를 보여 줘요'); },
});

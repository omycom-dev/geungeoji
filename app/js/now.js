// 지금 살 수 있는 값: 법원 경매, 아파트 잔여세대(줍줍), 내가 담은 매물. 금액 단위 10만원
import { DB, atFloor, conf, detail, dayStr, gOf, dOf } from './data.js';
import { S, save, byKey, typeOf, keyOf } from './store.js';

export const NOW = { ok: false, at: '', court: {}, apply: {}, cnt: {}, a: [], z: [], L: [], notice: [] };
export const BAD = new Set(['dep', 'lien', 'prov', 'land2', 'deep']);
// 위험 신호: [짧은 말, 풀이, 무게(2 위험, 1 확인, 0 참고, -1 좋은 소식)]
export const RISK = {
  dep: ['세입자 보증금을 떠안을 수 있어요', '낙찰가와 별도로 세입자에게 보증금을 돌려줘야 할 수 있다고 법원 비고에 적혀 있어요.', 2],
  lien: ['유치권 신고가 있어요', '공사비를 못 받았다는 사람이 집을 붙잡고 있을 수 있어요. 대출도 어려워져요.', 2],
  prov: ['가등기나 가처분이 있어요', '낙찰받은 뒤에 소유권을 잃을 수도 있어요. 말소되는 권리인지 꼭 확인하세요.', 2],
  land2: ['법정지상권 문제가 있어요', '땅과 건물의 주인이 달라 다툼이 생길 수 있어요.', 2],
  deep: ['싼 이유가 숨어 있을 수 있어요', '시세의 62% 아래로 나왔을 때도 아무도 사지 않았어요. 떠안을 보증금이나 권리 문제가 없는지 매각물건명세서부터 보세요.', 2],
  low: ['감정가가 시세보다 한참 낮아요', '감정한 지 오래됐거나 다른 이유가 있을 수 있어요. 실제 낙찰가는 시작가보다 많이 오를 거예요.', 1],
  land: ['대지권이 아직 등기되지 않았어요', '새 단지에 흔한 일이지만 분양대금이 다 치러졌는지 확인하세요.', 1],
  sep: ['토지에 별도 등기가 있어요', '땅에만 걸린 빚이나 권리가 있어요. 말소되는지 확인하세요.', 1],
  viol: ['위반건축물로 적혀 있어요', '이행강제금이 나오거나 대출이 막힐 수 있어요.', 1],
  cond: ['특별매각조건이 붙어 있어요', '입찰 보증금이 최저가의 20~30%일 수 있어요.', 1],
  re: ['낙찰자가 잔금을 못 낸 적이 있어요', '왜 포기했는지 살펴보세요. 입찰 보증금이 더 높을 수 있어요.', 1],
  redev: ['재건축·재개발 구역이에요', '조합원 자격이 이어지는지, 분담금이 얼마인지 조합에 물어보세요.', 1],
  fee: ['밀린 관리비가 있어요', '공용 부분 관리비는 낙찰자가 낼 수 있어요.', 1],
  use: ['집이 아닌 용도로 쓰이고 있어요', '내보내기와 원상복구 비용을 따로 잡으세요.', 1],
  extra: ['덧지은 부분이 함께 팔려요', '다용도실이나 창고처럼 덧붙은 부분이 값에 들어 있어요.', 0],
  ok: ['세입자 쪽이 권리를 포기하기로 했어요', '보증금을 떠안지 않는다는 확약서가 법원에 들어와 있어요. 명세서에서 한 번 더 확인하세요.', -1],
};
const HOUR = 36e5, KST = 9 * HOUR; export const kday = (t = Date.now()) => new Date(t + KST).toISOString().slice(0, 10);
const at = (d, h = 0, m = 0) => Date.parse(`${d}T00:00:00Z`) - KST + (h * 60 + m) * 6e4, iso = s => s.includes('-') ? s : `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
const dn = d => Math.round((Date.parse(iso(d)) - Date.parse(kday())) / 864e5); // 오늘부터 며칠 뒤
export const md = d => { d = iso(d); return `${+d.slice(5, 7)}월 ${+d.slice(8)}일`; };
const WD = ['일', '월', '화', '수', '목', '금', '토']; export const wd = d => WD[new Date(iso(d) + 'T00:00:00Z').getUTCDay()];

// 하나로 맞춘 모양. r: 최근 실거래(없으면 주변 시세)와의 차이
function done(o) {
  const b = o.lt?.length ? o.lt[0][1] : o.near || 0; o.base = b; o.bt = o.lt?.length ? '최근 실거래' : '주변 새 아파트 시세'; o.gap = b ? b - o.pr : 0; o.r = b && o.pr ? o.pr / b - 1 : 0; o.age = o.lt?.length ? -dn(o.lt[0][0]) : 0; o.old = o.age > 365;
  // 그 단지에서 실제로 팔린 값이 있을 때만 '실거래보다 싸다'고 말한다
  o.rl = o.dep ? (o.pr + o.dep) / b - 1 : null; o.bad = o.fl.some(f => BAD.has(f)); o.hit = !!o.lt?.length && o.pr > 0 && o.pr < b && (!o.est || o.pr < o.est) && !o.old && !(o.dep && o.rl > -.02);
  const cost = o.e ? o.e[1] : o.pr, d = b ? 1 - cost / Math.min(b, o.est || b) : 0; // 추천 순서: 예상 낙찰가로도 싼 정도 × 믿을 만한 정도
  o.sc = Math.max(0, Math.min(.42, d)) * (o.k === 'z' ? 1.35 : o.k === 'p' ? 1.25 : 1) * (o.cf >= 3 ? 1 : o.cf === 2 ? .9 : .7) * (o.hh >= 500 ? 1.12 : o.hh >= 200 ? 1 : o.hh ? .84 : .7) * (o.a >= 40 ? 1 : .55) * (o.age <= 60 ? 1.05 : o.age <= 180 ? 1 : .85) * (o.fl.some(f => (RISK[f]?.[2] || 0) === 1) ? .85 : 1) * (o.isNew ? 1.08 : 1);
  return o;
}
const sdOf = g => g.startsWith('서울') ? 0 : g.startsWith('인천') ? 2 : 1;
function court(i) {
  const h = +i.hm.slice(0, 2) || 10, m = +i.hm.slice(2) || 0, end = at(iso(i.dt), h, m) + 80 * 6e4; if (Date.now() > end) return null;
  const first = i.h?.[0], prev = i.h?.length > 1 ? i.h[i.h.length - 2][1] : 0;
  return done({ k: 'a', id: i.id, n: i.n, g: i.g, d: i.d, key: i.k, a: i.a, f: i.f, x: i.x, y: i.y, by: i.by, hh: i.hh, pr: i.pr, lt: i.lt, est: i.est, e: i.e, cf: i.cf, n12: i.n12, je: i.je, fl: i.fl, dep: i.dep, dg: i.dg || 0, rr: i.rr, ap: i.ap, yu: i.yu, cs: i.cs, ct: i.ct, dp: i.dp, tel: i.tel, pl: i.pl, dt: i.dt, hm: i.hm, end, dd: dn(i.dt), sd: sdOf(i.g), fs: i.fs, isNew: dn(i.fs) > -2 && NOW.first < i.fs, cut: prev && prev > i.pr ? prev : 0, kind: '경매' });
}
function zoop(z) { // 잔여세대 공고 하나에 타입이 여럿이면 가장 이득이 큰 것을 앞세운다
  const end = at(z.b, 17, 30); if (Date.now() > end) return null;
  const U = z.u.map(u => done({ k: 'z', id: z.id + '-' + u.ty, n: z.n, g: z.g, d: z.d, key: z.k, a: u.a, ty: u.ty, f: 0, x: z.x, y: z.y, by: +String(z.mv).slice(0, 4) || 0, hh: 0, pr: u.p, lt: u.lt || [], near: u.nr?.p || 0, nr: u.nr, est: u.est || 0, e: null, cf: u.lt ? 3 : 1, n12: 0, fl: [], dep: 0, cnt: u.n, sp: u.sp || 0, z, dt: z.b, end, dd: dn(z.a), sd: sdOf(z.g), fs: z.fs, isNew: dn(z.fs) > -2 && NOW.first < z.fs, kind: '줍줍' }));
  return U;
}
// 담은 매물: 붙여넣거나 공유해서 담은 것. 비교하는 실거래는 자료가 새로 올 때마다 바뀐다
export function picks() {
  return S.picks.map((p, i) => { const c = byKey(p.k); if (!c) return null; const t = typeOf(c, p.a), g = gOf(c); return done({ k: 'p', id: 'P' + p.id, i, n: c.n, g: g.n, d: dOf(c).n, key: p.k, a: t.a, f: p.f || 0, x: c.x, y: c.y, by: c.by, hh: c.hh, pr: p.p, lt: p.lt || [], near: 0, est: Math.round(atFloor(t, p.f || 0)) || 0, e: null, cf: conf(t), n12: t.n12, je: t.je, fl: [], dep: 0, at: p.at, tx: p.tx, end: 9e15, dd: null, sd: g.sd, fs: kday(p.at), isNew: false, kind: '담은 매물' }); }).filter(Boolean);
}
export function setNow(j) {
  NOW.ok = true; NOW.at = j.at; NOW.day = j.day; NOW.court = j.court || {}; NOW.apply = j.apply || {}; NOW.cnt = j.cnt || {}; NOW.raw = j; NOW.first = [...j.a, ...j.z].reduce((m, x) => x.fs < m ? x.fs : m, '9999'); build();
}
export function build() {
  if (!NOW.raw) return; const j = NOW.raw; NOW.a = j.a.map(court).filter(Boolean); NOW.notice = j.z.map(z => { const u = zoop(z); return u && { z, u }; }).filter(Boolean); NOW.z = NOW.notice.flatMap(x => x.u.filter(u => u.pr && u.base));
  NOW.L = [...NOW.a, ...NOW.z, ...(DB.ready ? picks() : [])];
}
export const find = id => NOW.L.find(o => o.id === id) || NOW.notice.flatMap(x => x.u).find(o => o.id === id) || null;
export const FL0 = { sd: '', g: [], sz: '', mx: 0, kd: '', bad: false, o: 'mix' };
// 화면에 보일 값. 기준을 '예상 낙찰가'로 바꾸면 경매만 그 값으로 견준다
export const vw = (o, F = S.now) => { if (F.b !== 'e' || o.k !== 'a' || !o.e) return o; const p = o.e[1], k = p >= 100000 ? 1000 : p >= 10000 ? 100 : 10, pr = Math.round(p / k) * k; return { pr, gap: o.base ? o.base - pr : 0, r: o.base ? pr / o.base - 1 : 0, exp: true }; };
const good = (o, F) => F.b !== 'e' || o.k !== 'a' || !!o.e && vw(o, F).gap > 0 && (!o.est || vw(o, F).pr < o.est);
export const pass = (o, F) => (F.sd === '' || o.sd === +F.sd) && (!F.g?.length || F.g.includes(o.g)) && (!F.sz || (F.sz === 's' ? o.a < 40 : F.sz === 'm' ? o.a >= 40 && o.a < 66 : F.sz === 'l' ? o.a >= 66 && o.a <= 86 : o.a > 86)) && (!F.mx || o.pr <= F.mx) && (!F.kd || o.k === F.kd) && (F.bad || !o.bad);
export const ORD = { mix: ['추천 순', (a, b) => b.sc - a.sc], gap: ['많이 싼 순', (a, b) => a.r - b.r], won: ['차액 큰 순', (a, b) => b.gap - a.gap], end: ['마감 가까운 순', (a, b) => a.end - b.end || b.sc - a.sc], new: ['새로 나온 순', (a, b) => (b.fs > a.fs) - (b.fs < a.fs) || b.sc - a.sc], low: ['싼 값부터', (a, b) => a.pr - b.pr] };
export function hits(F = S.now) { const e = F.b === 'e', k = F.o || 'mix', f = !e ? ORD[k][1] : k === 'gap' ? (a, b) => vw(a, F).r - vw(b, F).r : k === 'won' ? (a, b) => vw(b, F).gap - vw(a, F).gap : k === 'low' ? (a, b) => vw(a, F).pr - vw(b, F).pr : ORD[k][1]; return NOW.L.filter(o => o.hit && good(o, F) && pass(o, F)).sort(f); }
// 첫 화면 카드: 같은 단지는 하나만, 지역이 한쪽으로 몰리지 않게
export function best(n = 14, F = S.now) { const per = {}, out = []; for (const o of hits({ ...F, o: 'mix' })) { const c = o.key || o.id; if (per[c]) continue; per[c] = 1; per[o.g] = (per[o.g] || 0) + 1; if (per[o.g] > 2 && !F.g?.length) continue; out.push(o); if (out.length >= n) break; } return out; }
export const byKeyNow = k => NOW.L.filter(o => o.key === k && o.k !== 'p');
// 이 값에 쓰면 이길 가능성: 예상 낙찰가의 20·50·80% 자리를 곧게 이어 어림한다
export function chance(o, bid) { if (!o.e) return null; const [a, b, c] = o.e, P = [[o.pr, .04], [a, .2], [b, .5], [c, .8], [c + (c - b) * 1.6 + 1, .97]].sort((x, y) => x[0] - y[0]); if (bid <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (bid <= P[i][0]) { const [x0, y0] = P[i - 1], [x1, y1] = P[i]; return y0 + (y1 - y0) * (x1 > x0 ? (bid - x0) / (x1 - x0) : 1); } return .97; }
// 담기: 지금의 최근 실거래 세 건을 함께 적어 둔다
export async function pick(t, price, floor, text, fetchText) {
  const c = DB.C[t.c], D = (await detail(c, fetchText))[c.t.indexOf(t.i)], k = keyOf(c), same = S.picks.findIndex(p => p.k === k && p.a === t.a && p.f === (floor || 0)); const o = { id: Date.now().toString(36), k, a: t.a, f: floor || 0, p: Math.round(price), at: Date.now(), tx: String(text || '').slice(0, 300), lt: recs(D) }; if (same >= 0) S.picks.splice(same, 1); S.picks.unshift(o); S.picks = S.picks.slice(0, 60); save(); build(); return o;
}
export const recs = D => D.rec.filter(r => !r.direct).sort((a, b) => a.d - b.d).slice(0, 3).map(r => ['20' + dayStr(r.d).replace(/\./g, ''), r.p, r.f]);
export async function refreshPicks(fetchText) { let ch = false; for (const p of S.picks) { const c = byKey(p.k); if (!c) continue; try { const t = typeOf(c, p.a), D = (await detail(c, fetchText))[c.t.indexOf(t.i)], v = recs(D); if (JSON.stringify(v) !== JSON.stringify(p.lt)) { p.lt = v; ch = true; } } catch { /* 연결이 없으면 지난 비교를 그대로 둔다 */ } } if (ch) { save(); build(); } return ch; }

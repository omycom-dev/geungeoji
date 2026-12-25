// 값 따지기: 들은 값을 그 집 실거래로 따져 '이 값에 사면 안 되는 이유'을 센 것부터 낸다.
// 이유가 없으면 없다고, 자료가 모자라면 모자라다고 따로 말한다. 금액 단위 10만원
import { DB, gOf, atFloor, conf, err, idxAt, dayStr } from './data.js';
import { NOW } from './now.js';
import { rivals } from './value.js';
import { buyCost, feeMax, jeonseSafety, RULES } from './calc.js';
import { won, near, n, pyeong, wonR } from './ui.js';
import { feeOf } from './fee.js';

const r5 = v => Math.round(v / 50) * 50, md = d => { const s = dayStr(d); return `${+s.slice(3, 5)}월 ${+s.slice(6)}일`; };
// 그 거래가 지금, 이 층이었다면 얼마였을지: 층 차이와 그 뒤 동네 값 흐름을 맞춘다
export const alike = (t, r, f) => { const g = gOf(DB.C[t.c]); return r.p * atFloor(t, f) / atFloor(t, r.f) * g.ix[71] / idxAt(g, r.d); };
// 견줄 거래: 넉 달 안의 것. 세 건이 안 되면 한 해까지 넓힌다. 직거래는 뺀다
export function pickDeals(t, D, f) {
  const all = D?.rec || [], A = all.filter(r => !r.direct), w = A.filter(r => r.d <= 120), days = w.length >= 3 ? 120 : 365, L = A.filter(r => r.d <= days).map(r => ({ ...r, q: alike(t, r, f) }));
  return { L, days, cut: all.length >= 8 && all[all.length - 1].d <= days, direct: all.filter(r => r.direct && r.d <= days).length, old: A.length - L.length, all: A.length };
}
// 앱에는 크기마다 최근 여덟 건까지 담는다. 그보다 많이 팔린 곳은 '넉 달 8건'이 아니라 '최근 신고된 8건'이라고 해야 맞다
export const spanOf = W => W.cut ? '최근 신고된' : W.days === 120 ? '최근 넉 달' : '지난 한 해';
const mid = a => { const s = a.slice().sort((x, y) => x - y), k = s.length; return k ? (s[(k - 1) >> 1] + s[k >> 1]) / 2 : 0; };

// lv: 2 반대, 1 살펴볼 것, 0 괜찮음, -1 자료 부족. m: 걸린 돈
export function weigh(t, p, f1, D, o = {}) {
  const c = DB.C[t.c], f = f1 || (c.top > 2 && c.top <= 10 ? Math.ceil(c.top / 2) : 0), g = gOf(c), v = t.est ? atFloor(t, f) : 0, W = pickDeals(t, D, f), thin = !W.L.length && v > 0, old = thin && (D?.rec || []).find(r => !r.direct), e = thin ? Math.max(.1, err(t)) : W.days > 120 ? Math.max(.06, err(t)) : err(t), far = Math.max(.08, e * 1.7), Q = W.L.map(r => r.q), md0 = mid(Q), R = [], add = (k, lv, h, s, m = 0) => R.push({ k, lv, t: h, s, m });
  let ref = v ? W.L.length >= 3 ? Math.max(v * (1 - e * 2), Math.min(v * (1 + e * 2), md0)) : v : md0; if (ref && t.pk && ref > t.pk) ref = W.days === 120 ? t.pk : Math.sqrt(ref * t.pk); /* 최근 거래 셋이 넘으면 그 가운뎃값을 믿되 시세에서 너무 멀어지지 않게 하고, 6년 최고가를 넘는 값은 기준으로 삼지 않는다 */ const d = ref && p ? p / ref - 1 : 0, less = W.L.filter(r => r.q < p * .995).sort((a, b) => a.q - b.q), fl = f1 ? `${f1}층` : '가운데층';
  // 1. 값
  if (!p) add('price', -1, '값을 넣으면 따져 드려요', '');
  else if (!ref) add('price', -1, '견줄 거래가 없어요', '한 해 안에 신고된 같은 크기 거래가 없어요. 이 값이 맞는지는 아무도 숫자로 말할 수 없으니, 중개사에게 근거가 된 거래를 물어보세요.');
  // 한 해 넘게 팔리지 않은 크기: 옛 거래를 동네 흐름으로 맞춘 어림뿐이라, 크게 벗어난 값만 반대하고 나머지는 자료가 모자라다고 한다
  else if (thin && Math.abs(d) <= e * 2) add('price', 1, d > e ? `어림 시세보다 ${near(p - ref)} 비싸요` : d < -e ? `어림 시세보다 ${near(ref - p)} 싸요` : '견줄 최근 거래가 없어요', `한 해 안에 신고된 같은 크기 거래가 없어요. ${old ? `마지막 거래는 20${dayStr(old.d).slice(0, 2)}년 ${+dayStr(old.d).slice(3, 5)}월 ${old.f}층 ${won(old.p)}이고, ` : ''}그 뒤 동네 흐름과 비슷한 단지로 어림한 ${fl} 시세는 ${won(ref)}쯤이에요. 이 값의 근거가 된 거래를 중개사에게 물어보세요.`, Math.max(0, p - ref));
  else if (d < -.2) add('price', 2, '너무 싸요. 이유부터 들으세요', `${fl} 시세 ${won(ref)}보다 ${near(ref - p)} 싸요. 세입자, 하자, 지분, 미끼 매물이 아닌지 듣기 전에는 계약금을 보내지 마세요.`, 0);
  else if (d > e) add('price', 2, `${near(p - ref)} 비싸요`, `${less.length && W.L.length >= 3 ? `${spanOf(W)} ${n(W.L.length)}건을 ${fl}으로 맞추면 ${less.length === W.L.length ? '모두' : `${n(less.length)}건이`} 이 값보다 쌌어요. ` : ''}${fl}으로 맞춘 시세는 ${won(ref)}이에요.`, p - ref);
  else if (d < -e) add('price', 0, `시세보다 ${near(ref - p)} 싸요`, `${fl} 시세 ${won(ref)}과 견준 값이에요. ${W.days > 120 ? '최근 넉 달 거래가 적어 한 해 거래로 셈했으니 어림으로 보세요.' : '왜 싼지만 확인되면 볼 만해요.'}`);
  else add('price', less.length > W.L.length / 2 && W.L.length >= 3 ? 1 : 0, '제값 언저리예요', less.length && W.L.length >= 3 ? `그래도 ${fl}으로 맞추면 ${n(W.L.length)}건 ${less.length === W.L.length ? '모두' : `가운데 ${n(less.length)}건은`} 이보다 쌌어요. 깎을 근거로 쓸 수 있어요.` : `${fl} 시세 ${won(ref)}의 오차 안이에요.`, less.length ? Math.max(0, p - less[0].q) : 0);
  // 2. 급매라는 말
  if (p && ref && o.flags?.some(x => x === '급매라고 적힘')) d > -Math.max(.03, e) ? add('ad', d > e ? 2 : 1, '급매라고 보기 어려워요', `글에는 급매라고 적혔지만 ${d > .005 ? '최근 거래와 견주면 오히려 비싸요.' : d > -.005 ? '최근 거래와 차이가 거의 없어요.' : `시세보다 ${Math.round(-d * 100)}% 싼 정도예요. 이만한 차이는 층이나 집 상태로도 나요.`}`, 0) : add('ad', 0, '급매라고 할 만해요', '최근 거래보다 낮은 값이에요.');
  // 3. 같은 단지가 경매로 나왔으면
  const au = p ? NOW.L.filter(x => x.k === 'a' && x.key === o.key && Math.abs(x.a - t.a) <= 6 && x.e) : []; if (au.length) { const x = au[0], w = x.e[1]; if (w < p * .97) add('court', 1, '같은 단지가 경매로 나와 있어요', `${+x.dt.slice(4, 6)}월 ${+x.dt.slice(6)}일 입찰, ${x.f ? x.f + '층, ' : ''}예상 낙찰가 ${wonR(w)}이에요. 권리 확인이 따로 필요하지만 값을 깎을 때 말해 볼 만해요.`, p - w); }
  // 4. 같은 돈이면. 가깝고 나은 점이 둘 넘고 나쁜 점이 거의 없는 곳만 센다. 많으면 그만큼 이 값이 비싸다는 뜻이다
  if (p && v) { const V = rivals({ pr: p, est: v, base: p, a: t.a, by: c.by, hh: c.hh, x: c.x, y: c.y }, c).filter(x => x.v <= p && x.far <= 8 && x.c.hh >= Math.max(300, (c.hh || 0) * .2) && x.G.length > 1 && x.B.every(b => b[0] < .3) && !/\d동|~/.test(x.c.n)).slice(0, 4); if (V.length) { const x = V[0]; add('rival', 1, `같은 돈으로 조건이 나은 곳이 ${V.length > 3 ? '여럿' : ['', '한 곳', '두 곳', '세 곳'][V.length]} 있어요`, `${x.c.n} ${pyeong(x.t.a)}평은 ${won(x.v)}인데 ${x.G.slice(0, 2).map(q => q[1]).join(', ')}.`); R[R.length - 1].rv = V; } else add('rival', 0, '같은 돈으로 뚜렷이 더 나은 곳은 없었어요', '가까운 8km 안 비슷한 크기에서 찾았어요.'); }
  // 5. 본전값: 네 해 살고 팔 때 전세로 산 것과 비기는 값
  let ev = null; if (p && t.je && t.je < p) { const Y = 4, b = buyCost({ price: p * 10, area: t.a, homes: 1, regulated: !!g.reg, first: false }).total / 10, tie = (p - t.je) * RULES.baseRate / 100 * Y, s0 = p + b + tie, sf = feeMax('sale', s0 * 10).max * 1.1 / 10, w = s0 + sf, y = (w / p) ** (1 / Y) - 1, g6 = (g.ix[71] / g.ix[0]) ** (1 / (71 / 12)) - 1; ev = { Y, w, y, g6, b, tie, sf };
    add('even', y > g6 + .002 ? 1 : 0, y > g6 + .002 ? `해마다 ${(y * 100).toFixed(1)}%는 올라야 본전이에요` : `해마다 ${(y * 100).toFixed(1)}%면 본전이에요`, `${Y}년 뒤 ${wonR(w)}에 팔아야 전세로 살았을 때와 비겨요. 세금과 복비 ${near(b + sf)}, 더 묶이는 돈의 이자 ${near(tie)}을 더한 값이에요(기준금리 ${RULES.baseRate}%). 이 동네는 지난 6년에 ${Math.abs(g6) < .0005 ? '제자리였어요' : `해마다 ${(Math.abs(g6) * 100).toFixed(1)}% ${g6 < 0 ? '내렸' : '올랐'}어요`}.`, y > g6 ? Math.max(0, w - p * (1 + Math.max(0, g6)) ** Y) : 0); }
  // 6. 동네 값이 움직이는 쪽
  if (p) g.m3 < -.006 ? add('flow', 1, '동네 값이 내리는 중이에요', `${g.s} 지수가 석 달 동안 ${(-g.m3 * 100).toFixed(1)}% 내렸어요. 이 집 값으로 치면 ${near(-g.m3 * p)}이에요.`, -g.m3 * p) : add('flow', 0, g.m3 > .006 ? '동네 값은 오르는 중이에요' : '동네 값은 제자리예요', `${g.s} 지수가 석 달 동안 ${Math.abs(g.m3) < .0005 ? '그대로예요' : `${(Math.abs(g.m3) * 100).toFixed(1)}% ${g.m3 > 0 ? '올랐' : '내렸'}어요`}.`);
  // 7. 꼭대기
  if (p && t.pk) p > t.pk * 1.002 ? add('peak', 1, '6년 최고가보다 비싸요', `가장 비쌌던 거래는 20${String(t.pym).slice(0, 2)}년 ${+String(t.pym).slice(2)}월 ${won(t.pk)}이에요. 이 값이면 이 크기에서 가장 비싼 거래가 돼요.`, p - t.pk) : add('peak', 0, p > t.pk * .995 ? '6년 최고가와 거의 같아요' : `6년 최고가보다 ${Math.round((1 - p / t.pk) * 100)}% 낮아요`, `20${String(t.pym).slice(0, 2)}년 ${+String(t.pym).slice(2)}월 ${won(t.pk)}이 가장 비쌌어요.`);
  // 8. 팔린 횟수. 점수를 매기지 않고 센 그대로 말한다
  t.n12 <= 3 ? add('deal', 1, `한 해에 ${n(t.n12)}건 팔린 크기예요`, `${c.hh ? `${n(c.hh)}세대 단지에서 모든 크기를 더하면 ${n(c.n12)}건이에요. ` : ''}팔고 싶을 때 오래 걸릴 수 있고, 시세도 ${conf(t) === 1 ? '크게 ' : ''}빗나갈 수 있어요.`) : add('deal', 0, `한 해에 ${n(t.n12)}건 팔렸어요`, `시세를 믿을 만한 정도는 ${['없음', '낮음', '보통', '높음'][conf(t)]}이에요.`);
  // 9. 값을 띄운 흔적
  if (c.xh) add('fake', 1, `최고가로 신고했다 취소한 계약이 ${n(c.xh)}건 있어요`, '최근 두 해 기록이에요. 중개사가 말하는 최고가가 그 계약은 아닌지 물어보세요.');
  const aged = (D?.rec || []).filter(r => !r.direct && r.d > 150 && r.d < 720), late = aged.filter(r => !r.reg).length > aged.length / 2 ? null : aged.find(r => !r.reg && v && alike(t, r, f) > v * 1.05); if (late) add('late', 1, '등기되지 않은 비싼 거래가 있어요', `${md(late.d)} ${won(late.p)} 거래가 다섯 달이 지나도록 등기되지 않았어요. 그 값을 근거로 삼지 마세요.`);
  // 10. 규제와 세입자
  if (g.reg) { const ten = o.flags?.some(x => x === '세입자가 있음'); add('reg', 1, ten ? '세입자가 있는 허가구역 집이에요' : '허가를 받고 2년 동안 직접 살아야 해요', ten ? '토지거래허가구역이라 무주택자만 입주를 미룰 수 있어요. 세입자 만기와 갱신 요구부터 확인하세요.' : `${g.s}는 토지거래허가구역이에요. 허가를 받아야 계약이 효력을 가져요.`); }
  const S = { 2: 0, 1: 1, [-1]: 2, 0: 3 }; R.sort((a, b) => S[a.lv] - S[b.lv] || b.m - a.m);
  // 넘기지 말 값: 최근 거래를 이 층으로 맞춘 가운뎃값. 부를 값: 실제로 가장 싸게 팔린 값(동떨어진 거래는 뺀다)
  const top = ref ? Math.min(ref, p || ref) : 0, low = W.L.filter(r => r.q > ref * .88 && r.q < top * .995).sort((a, b) => a.q - b.q)[0], u = ref < 3000 ? 10 : 50, dn = x => Math.floor(x / u + 1e-9) * u, cap = ref ? dn(ref) : 0, ask = ref ? Math.min(dn(low ? low.q : top * (1 - Math.max(.03, e * .6))), dn(top) - u) : 0;
  return { R, no: R.filter(x => x.lv === 2).length, see: R.filter(x => x.lv === 1).length, ok: R.filter(x => x.lv === 0).length, na: R.filter(x => x.lv < 0).length, v, ref, e, d, cap: thin ? 0 : cap, ask: thin ? 0 : ask, low, less, W, ev, far, thin };
}
// 판정 한 줄. no 반대, cut 깎아야 할 값, ok 괜찮은 값, na 자료 부족
export const verdict = w => { const P = w.R.find(r => r.k === 'price'); if (!P || P.lv < 0 || w.thin && P.lv < 2) return w.no ? ['no', '이 값에는 반대해요'] : ['na', '자료가 모자라요']; if (w.no) return ['no', P.lv < 2 ? '보증금이 위험해요' : w.d < -.2 ? '너무 싸요. 이유부터 들으세요' : '이 값에는 반대해요']; return w.d > (w.tol || .01) || w.hi ? ['cut', '조금 깎아야 해요'] : w.d < -w.e ? ['ok', '싼 편이에요. 이유만 확인하세요'] : ['ok', '값은 괜찮아요']; };

// ---- 전세와 월세. 전세 시세 어림은 다음 달 신규 계약과 견줘 절반이 5%, 열에 여덟이 11% 안에 들었다(2026년 8~11월 4만 6천 건). 그래서 매매보다 넉넉한 틀로 말한다
export function weighRent(t, deal, p, m, f, D) {
  const c = DB.C[t.c], g = gOf(c), R = [], add = (k, lv, h, s, q = 0) => R.push({ k, lv, t: h, s, m: q }), v = t.est ? atFloor(t, f) : 0, L = (D?.jr || []).filter(r => r.d <= 365), rc = L.filter(r => r.d <= 180), low = rc.filter(r => r.p < p * .985), rt = RULES.baseRate + 2, E = { hi: .08, cut: .03, lo: -.12 }; let d = 0, hi = false, mo = null;
  const near3 = L.length ? ` ${md(L[0].d)}에는 ${L[0].f}층이 ${won(L[0].p)}에 계약했어요.` : '';
  if (deal === 'jeonse') {
    if (!p) add('price', -1, '전세금을 넣으면 따져 드려요', ''); else if (!t.je) add('price', -1, '견줄 전세가 없어요', '최근 신고된 같은 크기 전세가 없어요.');
    else { d = p / t.je - 1; hi = d > -.02 && rc.length >= 2 && low.length === rc.length; const all = hi || rc.length >= 2 && low.length === rc.length ? ` 최근 신규 계약 ${n(rc.length)}건은 모두 이보다 쌌어요.` : '', b = `같은 크기 전세는 ${won(t.je)}쯤이에요(한 해 신규 ${n(t.nj)}건).`;
      d > E.hi ? add('price', 2, `전세 시세보다 ${near(p - t.je)} 비싸요`, b + (all || near3), p - t.je) : d > E.cut ? add('price', 1, `전세 시세보다 ${near(p - t.je)} 비싸요`, b + (all || near3), p - t.je) : hi ? add('price', 1, '최근 계약보다 비싸요', b + all, Math.max(0, p - low[0].p)) : d < E.lo ? add('price', 1, `전세 시세보다 ${near(t.je - p)} 싸요`, '싼 이유를 먼저 물으세요. 빚이 많거나 곧 팔 집일 수 있어요.' + near3) : add('price', 0, '전세는 제값이에요', b + near3); }
  } else if (!p && !m) add('price', -1, '보증금과 월세를 넣으면 따져 드려요', ''); else if (!t.wn) add('price', -1, '견줄 월세가 없어요', '최근 신고된 같은 크기 월세가 없어요.');
  else { const x = m + p * 10 * rt / 1200, y = t.wm + t.wd * 10 * rt / 1200, b = `같은 크기는 ${t.wd ? `보증금 ${won(t.wd)}에` : '보증금 없이'} 월 ${n(t.wm)}만원이 보통이에요(한 해 ${n(t.wn)}건).`, r = ` 보증금 차이는 해마다 ${rt}% 이자로 바꿔 견줬어요.`; d = x / y - 1; mo = { x, y, g: Math.round(x - y) };
    d > E.hi + .02 ? add('price', 2, `월세로 치면 ${n(mo.g)}만원 비싸요`, b + r, (x - y) * 2.4) : d > E.cut + .02 ? add('price', 1, `월세로 치면 ${n(mo.g)}만원 비싸요`, b + r, (x - y) * 2.4) : d < E.lo ? add('price', 1, `월세로 치면 ${n(-mo.g)}만원 싸요`, `${b} 싼 이유를 먼저 물으세요. 층, 수리 상태, 집주인 빚을 확인하세요.`) : add('price', 0, '월세는 제값이에요', b + r); }
  if (v && p) { const s = jeonseSafety({ value: v * 10, deposit: p * 10 }); s.lv >= 2 ? add('safe', 2, `보증금이 집값의 ${Math.round(s.ratio * 100)}%예요`, '집값이 내리거나 경매로 넘어가면 보증금을 다 못 돌려받을 수 있어요. 등기부의 빚을 더하면 더 위험해져요.', p) : add('safe', s.lv === 1 ? 1 : 0, `보증금이 집값의 ${Math.round(s.ratio * 100)}%예요`, s.lv === 1 ? '등기부에 빚이 더 있으면 위험해져요. 전세보증보험에 들 수 있는지 먼저 확인하세요.' : '집값에 견주면 여유가 있어요. 그래도 등기부의 빚은 꼭 확인하세요.'); }
  g.m3 < -.006 ? add('flow', 1, '동네 집값이 내리는 중이에요', `${g.s} 지수가 석 달 동안 ${(-g.m3 * 100).toFixed(1)}% 내렸어요. 보증금을 돌려받을 때를 생각해 두세요.`) : 0;
  const S = { 2: 0, 1: 1, [-1]: 2, 0: 3 }; R.sort((a, b) => S[a.lv] - S[b.lv] || b.m - a.m); const ref = deal === 'jeonse' ? t.je : 0;
  return { R, no: R.filter(x => x.lv === 2).length, see: R.filter(x => x.lv === 1).length, ok: R.filter(x => x.lv === 0).length, na: R.filter(x => x.lv < 0).length, v, ref, mo, e: -E.lo, tol: deal === 'jeonse' ? E.cut : E.cut + .02, hi, d, cap: ref ? r5(ref) : 0, ask: 0, less: low, W: { L: deal === 'jeonse' ? L : [], days: 365, direct: 0, old: 0, all: L.length } };
}

// ---- 가서 물어볼 것: 이 집 자료에서 나온 것부터
export function asks(v, t, w) {
  const c = DB.C[t.c], g = gOf(c), age = c.by ? DB.y - c.by : 0, sale = v.deal === 'sale', L = [], add = (k, q, y) => L.push({ k, q, y }), has = x => v.fl?.includes(x);
  const ch = w?.less?.find(r => r.q > w.ref * .88 && r.p < v.p); if (sale && ch && w.d > -.01) add('deal', `${md(ch.d)}에 ${ch.f}층이 ${won(ch.p)}에 팔렸던데, 이 집은 왜 더 비싼가요?`, '값을 깎을 때 첫 질문이에요');
  if (has('세입자가 있음')) add('ten', '세입자 만기가 언제이고, 갱신 요구를 이미 썼나요?', '들어갈 수 있는 날이 달라져요'); if (sale && g.reg) add('reg', '토지거래허가 신청은 누가 하고, 입주는 언제까지 해야 하나요?', '허가구역이라 2년 실거주가 필요해요');
  if (!sale) { add('debt', '근저당은 얼마이고, 잔금 날 모두 지우나요?', '보증금보다 먼저 받아 가는 빚이에요'); add('ins', '전세보증보험에 들 수 있게 도와주시나요?', '안 된다면 이유를 들으세요'); }
  if (age >= 20) add('pipe', '배관과 창틀은 언제 바꿨나요? 영수증을 볼 수 있을까요?', `${age}년 된 집이라 수리비가 크게 갈려요`); if (v.f && c.top > 2 && v.f >= c.top && v.f <= c.top + 1) add('roof', '꼭대기 층인데 천장에 물이 샌 적이 있나요?', '고친 기록도 함께 물어보세요'); if (v.f && v.f <= 2) add('low', '하수구가 넘치거나 벌레가 나온 적이 있나요?', '낮은 층에서 자주 생겨요');
  if (c.park && c.park < 1) add('car', '밤 열 시가 넘으면 차는 어디에 대나요?', `세대당 ${c.park.toFixed(2)}대예요`); if (c.rent === 2) add('mix', '임대 동은 어디이고 관리비는 함께 내나요?', '임대가 섞인 단지예요');
  const fe = feeOf(c, t.a); fe ? add('bill', `관리비가 많은 달에 평균 ${n(fe.top)}만원이던데, 이 집은 얼마 나왔나요?`, `K-apt에 공개된 단지 평균이에요. 고지서를 보여 달라고 하세요${fe.gas ? '. 가스는 따로예요' : ''}`) : add('bill', '지난 1월과 8월 관리비 고지서를 볼 수 있을까요?', '난방과 냉방이 새는 집인지 보여요'); add('noise', '층간소음으로 관리실에 말한 적이 있나요?', '대답하는 태도까지 보세요'); add('why', sale ? '집주인은 왜 파나요? 언제까지 팔아야 하나요?' : '집주인은 왜 세를 놓나요? 팔 계획이 있나요?', sale ? '급할수록 값을 말해 볼 여지가 있어요' : '집주인이 바뀌면 다시 확인할 것이 생겨요');
  return L.slice(0, 7);
}

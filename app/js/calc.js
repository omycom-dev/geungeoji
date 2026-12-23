// 근거지 계산 엔진. 금액 단위는 모두 만원.
// 기준일 2026-12-23. 출처: 서울시 중개보수 요율표, 지방세법 제11조·제13조의2(시행 2026.7.1),
// 소득세법 제89·95·103·104조(법률 제22151호, 2026.12.22 공포), 금융위 8·13 금융 종합대책.

export const RULES = {
  asOf: '2026-12-23', baseRate: 3.25, mortgageAvg: 4.98,
  ltv: { reg: 0.4, non: 0.7, first: 0.7 }, dsr: 0.4,
  stress: { var: 3.0, mix: 2.4, cyc: 1.2, fix: 0 },
};

// ---- 중개보수 상한
const SELL = [[5000, .006, 25], [20000, .005, 80], [90000, .004], [120000, .005], [150000, .006], [Infinity, .007]];
const RENT = [[5000, .005, 20], [10000, .004, 30], [60000, .003], [120000, .004], [150000, .005], [Infinity, .006]];
export function feeMax(kind, amount, monthly = 0) {
  let base = amount;
  if (kind !== 'sale') { base = amount + monthly * 100; if (base < 5000) base = amount + monthly * 70; }
  const [, rate, cap] = (kind === 'sale' ? SELL : RENT).find(r => base < r[0]);
  const max = Math.min(base * rate, cap ?? Infinity);
  return { base, rate, cap: cap ?? null, max, vat: max * 0.1 };
}

// ---- 취득세 (개인, 유상취득, 주택). homes = 이번 집을 포함한 주택 수
export function acqTax({ price, area = 84, homes = 1, regulated = false, temp2 = false, first = false }) {
  let rate;
  const n = temp2 && homes === 2 ? 1 : homes;
  if (regulated ? n >= 3 : n >= 4) rate = 0.12;
  else if (regulated ? n === 2 : n === 3) rate = 0.08;
  else if (price <= 60000) rate = 0.01;
  else if (price <= 90000) rate = Math.round((price * 2 / 30000 - 3) * 100) / 10000;
  else rate = 0.03;
  const heavy = rate >= 0.08;
  const cut = first && !heavy && price <= 120000 ? Math.min(200, price * rate) : 0;
  const acq = price * rate - cut;
  const edu = price * (heavy ? 0.004 : rate * 0.1);
  const rural = area > 85 ? price * (rate === 0.12 ? 0.01 : rate === 0.08 ? 0.006 : 0.002) : 0;
  return { rate, acq, edu, rural, cut, total: acq + edu + rural };
}

// ---- 대출
export const pay = (p, r, y) => { const m = r / 1200, n = y * 12; return m ? p * m / (1 - (1 + m) ** -n) : p / n; };
export const principal = (mp, r, y) => { const m = r / 1200, n = y * 12; return m ? mp * (1 - (1 + m) ** -n) / m : mp * n; };
export function loanLimit({ price, regulated = true, first = false, homes = 0, sellOld = false, income = 0, other = 0, rate = RULES.mortgageAvg, type = 'cyc', years = 30 }) {
  let ltv = homes > 0 && !sellOld ? 0 : first ? RULES.ltv.first : regulated ? RULES.ltv.reg : RULES.ltv.non;
  const byLtv = price * ltv;
  const cap = price <= 150000 ? 60000 : price <= 250000 ? 40000 : 20000;
  const stress = RULES.stress[type];
  const byDsr = income > 0 ? Math.max(0, principal((income * RULES.dsr - other) / 12, rate + stress, Math.min(years, 30))) : Infinity;
  const limit = Math.max(0, Math.min(byLtv, cap, byDsr));
  const why = ltv === 0 ? '주택 보유' : limit === byDsr ? '소득(DSR)' : limit === cap ? '집값별 상한' : '집값 비율(LTV)';
  return { ltv, byLtv, cap, byDsr, limit: Math.floor(limit / 10) * 10, why, stress, monthly: pay(limit, rate, Math.min(years, 30)), rate, years };
}

// ---- 살 때 드는 돈
export function buyCost({ price, area, homes = 1, regulated, temp2, first, feeRate = null }) {
  const tax = acqTax({ price, area, homes, regulated, temp2, first });
  const f = feeMax('sale', price); const fee = feeRate == null ? f.max : price * feeRate;
  const etc = Math.round(price * 0.0012 + 60); // 법무사·채권 할인 어림
  return { tax, fee, vat: fee * .1, etc, total: tax.total + fee * 1.1 + etc };
}
// 현금으로 살 수 있는 최대 집값 (이분 탐색)
export function maxPrice(cash, o) {
  let lo = 0, hi = 800000;
  for (let i = 0; i < 34; i++) {
    const p = (lo + hi) / 2, need = p - loanLimit({ ...o, price: p }).limit + buyCost({ price: p, area: 84, homes: 1, regulated: o.regulated, first: o.first }).total;
    // 상한이 계단식이라 필요한 현금이 튀는 구간이 있어 더 낮은 해를 고른다
    if (need <= cash) lo = p; else hi = p;
  }
  return lo;
}

// ---- 양도소득세. year = 파는 해
const BR = [[1400, .06, 0], [5000, .15, 126], [8800, .24, 576], [15000, .35, 1544], [30000, .38, 1994], [50000, .40, 2594], [100000, .42, 3594], [Infinity, .45, 6594]];
export const progressive = (b, add = 0) => { if (b <= 0) return 0; const r = BR.find(x => b <= x[0]); return b * r[1] - r[2] + b * add; };
export const surcharge = (year, homes) => ({ 2027: [.05, .10], 2028: [.10, .15] }[year] || [.20, .30])[homes >= 3 ? 1 : 0];
export function gainTax({ sale, buy, cost = 0, hold = 0, live = 0, homes = 1, temp2 = false, regulated = true, boughtReg = false, year = 2026 }) {
  const gain = sale - buy - cost, notes = [];
  const one = homes === 1 || (homes === 2 && temp2);
  if (gain <= 0) return { gain, taxable: 0, ltd: 0, ltdRate: 0, basic: 0, base: 0, add: 0, tax: 0, exempt: false, notes: ['차익이 없어 세금이 없어요'] };
  const exemptOk = one && hold >= 2 && (!boughtReg || live >= 2);
  let taxable = gain, exempt = false;
  if (exemptOk) {
    if (sale <= 120000) return { gain, taxable: 0, ltd: 0, ltdRate: 0, basic: 0, base: 0, add: 0, tax: 0, exempt: true, notes: ['1세대 1주택, 12억 원 이하라 비과세예요'] };
    taxable = gain * (sale - 120000) / sale; exempt = true;
    notes.push('12억 원을 넘는 부분만 과세해요');
  } else if (one) notes.push(hold < 2 ? '2년을 채우지 않아 비과세가 안 돼요' : '규제지역에서 산 집이라 2년 실거주가 필요해요');
  const heavy = !one && regulated && hold >= 2;
  const H = Math.floor(Math.min(hold, 15)), Lv = Math.floor(Math.min(live, 15));
  let r = 0;
  if (!heavy && hold >= 3) {
    const t2 = one && live >= 2;
    if (year <= 2027) r = t2 ? Math.min(H, 10) * .04 + Math.min(Lv, 10) * .04 : Math.min(H * .02, .3);
    else if (year === 2028) r = t2 ? Math.min(H, 10) * .02 + Math.min(Lv, 10) * .06 : Math.max(Math.min(H * .01, .15), Math.min(Lv * .02, .3));
    else r = t2 ? Math.min(Lv, 10) * .08 : Math.min(Lv * .02, .3);
  }
  let ltd = taxable * r;
  const cap = year === 2028 ? 200000 : year >= 2029 ? 100000 : Infinity;
  if (ltd > cap) { ltd = cap; notes.push('장기공제 한도 ' + (cap / 10000) + '억 원에 걸려요'); }
  const long = one && live >= 10 && sale <= 300000 && year >= 2027;
  const basic = long ? 2500 : 250;
  if (long) notes.push('10년 이상 산 집이라 기본공제가 2,500만 원이에요');
  const base = Math.max(0, taxable - ltd - basic);
  const add = heavy ? surcharge(year, homes) : 0;
  let tax = progressive(base, add);
  if (hold < 1) tax = Math.max(tax, base * .7); else if (hold < 2) tax = Math.max(tax, base * .6);
  if (heavy) notes.push(`다주택 중과 +${Math.round(add * 100)}%p, 장기공제 없음`);
  return { gain, taxable, ltd, ltdRate: r, basic, base, add, tax: tax * 1.1, exempt, notes };
}
// 2026~2029년에 각각 팔 때 비교. 보유·거주 기간은 해마다 늘어난다
export function sellTimeline(o, { stay = true, growth = 0 } = {}) {
  return [2026, 2027, 2028, 2029].map((year, i) => {
    const sale = o.sale * (1 + growth / 100) ** i, hold = o.hold + i, live = o.live + (stay ? i : 0);
    const t = gainTax({ ...o, sale, hold, live, year }), fee = feeMax('sale', sale).max * 1.1;
    return { year, sale, hold, live, ...t, fee, net: sale - t.tax - fee - (o.loan || 0) };
  });
}

// ---- 전세 안전
export function jeonseSafety({ value, deposit, senior = 0 }) {
  const r = (deposit + senior) / value;
  const lv = r <= .6 ? 0 : r <= .7 ? 1 : r <= .8 ? 2 : 3;
  return { ratio: r, lv, word: ['여유 있음', '보통', '주의', '위험'][lv], worst: value * .8 - senior };
}

// ---- 경매: 목표 할인율을 지키는 입찰 상한
export function auction({ value, area = 84, target = .1, evict = 500, repair = 1500, arrears = 0, homes = 1, regulated = true, first = false, min = 0 }) {
  let bid = value * (1 - target);
  for (let i = 0; i < 30; i++) {
    const t = acqTax({ price: bid, area, homes, regulated, first }).total;
    bid = value * (1 - target) - t - evict - repair - arrears - 120;
  }
  bid = Math.max(0, Math.floor(bid / 10) * 10);
  const tax = acqTax({ price: bid, area, homes, regulated, first });
  return { bid, tax, extra: evict + repair + arrears + 120, total: bid + tax.total + evict + repair + arrears + 120, ok: bid >= min, deposit: min * .1 };
}

// ---- 청약 가점 (84점)
export function subscription({ noHome = 0, family = 0, account = 0, spouse = 0 }) {
  const a = noHome <= 0 ? 0 : noHome < 1 ? 2 : Math.min(32, 2 + Math.floor(noHome) * 2);
  const b = Math.min(35, 5 + family * 5);
  const own = account < .5 ? 1 : account < 1 ? 2 : Math.min(17, 2 + Math.floor(account));
  const sp = spouse <= 0 ? 0 : spouse < 1 ? 1 : spouse < 2 ? 2 : 3;
  const c = Math.min(17, own + sp);
  return { noHome: a, family: b, account: c, total: a + b + c };
}

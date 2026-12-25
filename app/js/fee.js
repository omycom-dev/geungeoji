// 관리비: K-apt 에 공개된 한 해치 관리비를 전용면적 1㎡로 나눠 둔 값에 이 집 크기를 곱한다. 돈은 만원
import { DB } from './data.js';

const MD = new Map(); let of = null;
// 같은 시군구에서 난방이 같은 단지끼리의 가운뎃값. 지역난방은 난방비가 들어 있고 개별난방은 빠져 있어서 섞지 않는다
function around(c) {
  if (of !== DB.C) { MD.clear(); of = DB.C; } const k = c.g + c.heat; if (MD.has(k)) return MD.get(k);
  const pick = f => DB.C.filter(q => q.fee && q.heat === c.heat && q.hh >= 100 && f(q)).map(q => q.fee[0]).sort((a, b) => a - b); let L = pick(q => q.g === c.g); const wide = L.length < 8; if (wide) L = pick(() => true);
  const r = { v: L[L.length >> 1] || 0, wide }; MD.set(k, r); return r;
}
export function feeOf(c, a) {
  if (!c?.fee) return null; const [avg, win, sum, ltr] = c.fee, r = v => Math.round(v * a / 1e4), m = around(c), gap = m.v ? avg / m.v - 1 : 0;
  return { avg: r(avg), win: r(win), sum: r(sum), top: Math.max(r(win), r(sum)), ltr: Math.round(ltr * a / 1e3) / 10, gap, wide: m.wide, gas: c.heat === '개별난방' };
}
export const feeSpan = () => (DB.fee || []).map(s => `${s.slice(0, 4)}년 ${+s.slice(5)}월`).join('~');

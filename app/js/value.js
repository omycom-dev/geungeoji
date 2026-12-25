// 이 값이 정말 이득인지 따지는 셈: 같은 돈이면 살 수 있는 다른 집, 이득이 사라지는 값, 얼마나 드문 값인지
import { DB, gOf, conf, err, commute, isWalk, walkMin } from './data.js';
import { workStations } from './parts.js';
import { S } from './store.js';
import { esc, won, near, off, n, pyeong } from './ui.js';

// ---- 같은 돈이면. 면적은 비슷하거나 넓고, 10km 안이거나 출근 시간이 비슷한 단지 가운데 하나라도 더 나은 곳
export function rivals(o, c) {
  const ws = workStations(), w0 = c ? Math.max(...ws.map(w => commute(c, w.i).min)) : 99, st0 = c ? c.st[0][1] : 200, by0 = o.by || c?.by || 2005, hh0 = o.hh || c?.hh || 0, gr0 = c?.gr || 9, lo = o.pr * .82, hi = Math.max(o.est || 0, o.base || 0, o.pr) * 1.06, L = [], x0 = c ? c.x : o.x, y0 = c ? c.y : o.y;
  for (const d of DB.C) {
    if (c && d.i === c.i || !d.ppa) continue; const far = Math.hypot(d.x - x0, d.y - y0) / 100; if (far > 25) continue; let best = null; for (const j of d.t) { const t = DB.T[j]; if (!t.est || t.est < lo || t.est > hi || t.n12 < 2 || conf(t) < 2 || t.a < o.a - 5 || t.a > o.a + 46) continue; if (!best || t.a > best.a || t.a === best.a && t.est > best.est) best = t; } if (!best) continue;
    const wk = Math.max(...ws.map(w => commute(d, w.i).min)); if (far > 10 && wk > w0 + 5) continue; const G = [], B = [], dp = pyeong(best.a) - pyeong(o.a), da = d.by ? d.by - by0 : 0, dw = w0 - wk, ds = isWalk(d.st[0][1]) ? Math.round(walkMin(Math.min(st0, 160)) - walkMin(d.st[0][1])) : 0;
    if (dp >= 3) G.push([Math.min(1.3, dp * .09), `${dp}평 넓어요`]); if (da >= 5) G.push([Math.min(1.1, da * .05), `${da}년 새 집이에요`]); if (dw >= 7) G.push([Math.min(1.1, dw * .035), `${S.works.length ? '출근이' : '강남까지'} ${dw}분 짧아요`]); if (ds >= 4) G.push([Math.min(.9, ds * .06), `역이 ${ds}분 가까워요`]); if (d.hh >= 900 && d.hh > hh0 * 2) G.push([.35, `${n(d.hh)}세대 대단지예요`]); if (d.gr && d.gr < gr0) G.push([(gr0 - d.gr) * .4, `더 비싼 동네예요(${d.gr}급지)`]);
    if (da <= -8) B.push([Math.min(.8, -da * .035), `${-da}년 더 오래됐어요`]); if (dw <= -10) B.push([Math.min(1, -dw * .03), `${S.works.length ? '출근이' : '강남까지'} ${-dw}분 길어요`]); if (d.st[0][1] > st0 + 60) B.push([.4, '역이 더 멀어요']); if (hh0 > 300 && d.hh && d.hh < hh0 / 3) B.push([.25, '작은 단지예요']); if (!G.length) continue;
    G.sort((p, q) => q[0] - p[0]); B.sort((p, q) => q[0] - p[0]); const s = G.reduce((a, g) => a + g[0], 0) - B.reduce((a, g) => a + g[0], 0) - far * .012; if (s < .25) continue; L.push({ c: d, t: best, v: best.est, s, G, B, far });
  }
  return L.sort((p, q) => q.s - p.s);
}
const rcard = r => `<button class="rv" data-act="cx" data-c="${r.c.i}" data-t="${r.t.i}"><span class="t">${esc(r.c.n)}</span><span class="s">${esc(gOf(r.c).s)}, ${pyeong(r.t.a)}평${r.c.by ? `, ${r.c.by}년` : ''}</span><b>${won(r.v)}</b><span class="g">${r.G.slice(0, 2).map(g => g[1]).join('<br>')}</span>${r.B[0] ? `<span class="b">대신 ${r.B[0][1]}</span>` : ''}</button>`;
// v 원이면 살 수 있는 곳. 값이 오르면 새로 열리는 집이 앞에 나온다
export function rivalHTML(R, v, v0) {
  const A = R.filter(r => r.v <= v), N = A.filter(r => r.v > v0), next = R.filter(r => r.v > v).sort((p, q) => p.v - q.v)[0], top = [...N.slice(0, 2), ...A.filter(r => !N.includes(r))].slice(0, 6); if (!R.length) return '<p class="empty">같은 값에 이 집보다 나은 점이 있는 단지를 찾지 못했어요</p>';
  return `<p class="sub sm" style="margin-top:4px"><b style="color:var(--ink)">${won(v)}</b>이면 이 집 말고 ${A.length ? `이런 단지 <b style="color:var(--ink)">${n(A.length)}곳</b>도 살 수 있어요` : '더 나은 단지는 아직 없어요'}</p><div class="hs rvs">${top.map(rcard).join('')}</div>${next ? `<p class="note" style="margin-top:12px">${near(next.v - v)} 더 쓰면 ${esc(next.c.n)} ${pyeong(next.t.a)}평도 열려요</p>` : ''}`;
}

// ---- 이득이 사라지는 값: 시세 낮은 쪽에서, 경매라서 더 드는 돈을 빼고 안 내도 되는 복비를 더한다
export function even(o, t) { if (!o.est) return null; const low = o.est * (1 - (t ? err(t) : .06)), fee = low * .0044, extra = 60; return { v: Math.floor((low + fee - extra - (o.dep || 0)) / 10) * 10, low: Math.round(low / 10) * 10, extra, fee: Math.round(fee) }; }

// ---- 얼마나 드문 값인지. rr = [6년 거래 수, 햇수×10, 시작가만큼 싼 거래, 예상 낙찰가만큼 싼 거래, 시세와의 차이(천분율) 표본]
// 가장 비싼 거래를 빼도 싼지는 최근 거래 여덟 건에서 본다
export function rare(o, D) {
  const rec = D ? D.rec.filter(r => !r.direct) : [], P = rec.map(r => r.p).sort((a, b) => b - a), rest = P.slice(1), med = rest.length > 1 ? (rest[(rest.length - 1) >> 1] + rest[rest.length >> 1]) / 2 : 0, v = o.e ? o.e[1] : o.pr, q = o.rr; if (!o.est || !q && !med) return null;
  return { m: q ? q[0] : 0, yr: q ? Math.max(1, q[1] / 10) : 0, k: q ? q[3] : 0, L: q ? q[4] : [], x0: o.pr / o.est - 1, x1: v / o.est - 1, med, top: P[0], cnt: P.length, v };
}
export function rareHTML(o, r) {
  const gap = r.med ? r.med - r.v : 0, wo = o.e ? '예상 낙찰가' : '이 값', drop = r.med && r.cnt >= 3 ? `<p class="sub sm" style="margin-top:8px;line-height:1.6">최근 ${n(r.cnt)}건에서 가장 비싼 거래(${won(r.top)})를 빼도 가운뎃값은 ${won(Math.round(r.med))}, ${gap > 0 ? `${wo}${o.e ? '가' : '이'} <b class="cut">${near(gap)} 싸요</b>` : `${wo}${o.e ? '가' : '이'} 더 비싸요`}.</p>` : ''; if (!r.L.length) return drop;
  const lo = Math.min(-.35, r.x0 - .04), hi = .25, W = 320, X = x => 6 + (Math.max(lo, Math.min(hi, x)) - lo) / (hi - lo) * (W - 12), dots = r.L.map((d, i) => `<circle cx="${X(d / 1000).toFixed(1)}" cy="${(34 + ((i * 37) % 23) - 11).toFixed(1)}" r="3"/>`).join(''), mark = (x, c, t, up) => `<g class="${c}"><path d="M${X(x).toFixed(1)} 14V58"/><text x="${Math.max(30, Math.min(W - 30, X(x))).toFixed(1)}" y="${up ? 9 : 71}" text-anchor="middle">${t}</text></g>`, y = Math.round(r.yr);
  const how = !r.k ? `${y}년 동안 ${n(r.m)}건이 팔렸는데 이만큼 싼 적은 <b>한 번도 없어요</b>. 드문 기회이거나, 싼 이유가 숨어 있을 수 있어요.` : r.k / r.m > .25 ? `이 정도 값은 <b>드물지 않아요</b>. ${y}년 동안 ${n(r.m)}건 가운데 ${n(r.k)}건이 이만큼 쌌어요.` : `${y}년 동안 ${n(r.m)}건 가운데 <b>${n(r.k)}건</b>만 이만큼 쌌어요. ${r.yr / r.k >= 1.5 ? `${Math.round(r.yr / r.k)}년에 한 번꼴이에요.` : `${Math.max(1, Math.round(r.yr * 12 / r.k))}달에 한 번꼴이에요.`}`;
  return `<svg viewBox="0 0 ${W} 74" class="rare" aria-hidden="true"><path class="ax" d="M${X(0).toFixed(1)} 16V56"/>${dots}${mark(r.x0, 'a', o.k === 'a' ? '시작가' : '이 값', 1)}${o.e && Math.abs(X(r.x1) - X(r.x0)) > 24 ? mark(r.x1, 'e', '예상 낙찰가', 0) : ''}</svg><div class="lgt" style="margin-top:0"><span>시세보다 ${off(lo)} 싸게</span><span>${off(hi)} 비싸게</span></div><p class="sayx" style="margin-top:12px;padding-top:12px">${o.e ? '예상 낙찰가로 보면 ' : ''}${how}</p>${drop}<p class="note">회색 점은 이 평형의 지난 실거래예요. 그때 그 층의 시세와 견줬고 직거래는 뺐어요.</p>`;
}

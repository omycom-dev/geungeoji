// 창밖 하늘선: 그 창 앞에서 둘레 건물과 산이 하늘을 어디까지 가리는지 방향마다 각도로 적어 둔다.
// 한 번 적어 두면 인터넷이 없는 곳에서도, 어느 철 어느 시각이든 해가 드는지 바로 셈할 수 있다
import { sunAt, SOL } from './paint.js';
const RD = Math.PI / 180; export const STEP = 2, HALF = 96, N = HALF * 2 / STEP + 1; // 창이 보는 쪽에서 좌우 96도, 2도마다
export const DIR8 = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'], dirName = az => DIR8[Math.round(((az % 360) + 360) % 360 / 45) % 8];
export const turn = d => ((d % 360) + 540) % 360 - 180; // −180~180
export const azOf = v => (Math.atan2(v[0], v[1]) / RD + 360) % 360;

// e: 창 바로 앞 자리, n: 바깥쪽을 보는 방향, own: 이 단지 번호. 방향마다 가려진 가장 높은 각도를 반씩 좁혀 찾고, 무엇이 가리는지도 적는다
export async function scan(R, e, n, own = -1, gone = () => false, me = null) {
  const az = azOf(n), L = R.near(e[0], e[1], 130), A = new Array(N).fill(0), B = new Array(N).fill(null); let t0 = performance.now();
  for (let i = 0; i < N; i++) {
    const a = (az - HALF + i * STEP) * RD, s = Math.sin(a), c = Math.cos(a); let [v, h] = R.rise(e, a, L), x = h && [me && h.x === me.x && h.y === me.y ? 0 : h.c === own ? 1 : 2, h.k], g = 0, k = 0; for (let q = 3; q < 1500; q *= 1.06) { const u = (R.zAt(e[0] + s * q, e[1] + c * q) - e[2]) / q; if (u > g) { g = u; k = q; } } g = Math.atan(g); if (g > v) { v = g; x = [3, k]; } v /= RD; if (v >= .4) { A[i] = Math.round(Math.min(89, v) * 10) / 10; B[i] = x; }
    if (performance.now() - t0 > 22) { await new Promise(r => setTimeout(r, 0)); if (gone()) return null; t0 = performance.now(); }
  }
  // 거실 창 8m 안에 높은 벽이 서는 일은 드물다. 그렇게 나오면 지도 자료가 틀렸을 수 있으니, 몇 m 앞인지 적어 두고 가서 확인하게 한다
  let nr = 0; for (let i = 0; i < N; i++) { const x = B[i]; if (x && (x[0] === 1 || x[0] === 2) && x[1] < .8 && A[i] > 25 && Math.abs(i * STEP - HALF) < 62) nr = nr ? Math.min(nr, x[1]) : x[1]; }
  return { az: Math.round(az * 10) / 10, a: A, b: B, nr: nr ? Math.max(1, Math.round(nr * 10)) : 0 };
}
// 해가 창 쪽에 떠 있는데도 못 드는 동안 무엇이 가리나. 가장 오래 가리는 것 하나를 말로. 거리는 가린 동안의 가운뎃값
export function why(H, m, d) {
  if (!H.b) return ''; const G = {}; for (let t = 7.5; t <= 17; t += 1 / 12) { const s = sunAt(m, d, t); if (s.el < 1) continue; const r = turn(s.az - H.az); if (Math.abs(r) >= 88 || lit(H, s)) continue; const b = H.b[Math.round((r + HALF) / STEP)]; if (!b) continue; const g = G[b[0]] ||= { n: 0, m: 0, a: t, z: t, d: [] }; g.n++; if (t > 10.5 && t < 13.5) g.m++; g.a = Math.min(g.a, t); g.z = Math.max(g.z, t); g.d.push(b[1]); }
  const g = Object.entries(G).sort((p, q) => q[1].n - p[1].n)[0]; if (!g || g[1].n < 5) return ''; const D = g[1].d.sort((p, q) => p - q), m10 = Math.max(5, Math.round(D[D.length >> 1] * 2) * 5); return `${g[1].z < 12 ? '오전에는' : g[1].a >= 12 ? '오후에는' : g[1].n > 40 ? '하루 대부분' : g[1].m ? '낮 한때' : '아침과 해 질 무렵에는'} ${{ 0: '이 동의 꺾인 면이', 1: `${m10}m 앞 같은 단지 동이`, 2: `${m10}m 앞 건물이`, 3: '산이나 언덕이' }[g[0]]} 가려요`;
}
export const pack = a => a.map(v => Math.round(Math.max(0, Math.min(89, v)) * 10).toString(36).padStart(2, '0')).join('');
export const unpack = s => s ? s.match(/../g).map(x => parseInt(x, 36) / 10) : null;
export const open = az => ({ az, a: new Array(N).fill(0) }); // 가리는 것을 모를 때
// 방향 rel(창 정면에서 오른쪽이 +)에서 가려진 높이
export const block = (H, rel) => { const x = (rel + HALF) / STEP; if (x < 0 || x > N - 1) return 90; const i = Math.min(N - 2, Math.floor(x)), f = x - i; return H.a[i] + (H.a[i + 1] - H.a[i]) * f; };
export const lit = (H, s) => { const r = turn(s.az - H.az); return s.el > .8 && Math.abs(r) < 88 && s.el > block(H, r); };

// 하루: 해가 드는 구간들. 시각은 한국 표준시
const D5 = 1 / 12; export function day(H, m, d) {
  const edge = (a, b, v) => { for (let k = 0; k < 7; k++) { const q = (a + b) / 2; if (lit(H, sunAt(m, d, q)) === v) b = q; else a = q; } return (a + b) / 2; }, runs = []; let on = null, up = 0, dn = 0; for (let t = 5; t <= 20; t += D5) { const s = sunAt(m, d, t); if (s.el > 0) { up ||= t; dn = t; } const v = lit(H, s); if (v && on == null) on = edge(t - D5, t, true); if (!v && on != null) { runs.push([on, edge(t - D5, t, false)]); on = null; } } if (on != null) runs.push([on, 20]);
  const R = runs.filter(r => r[1] - r[0] > .16), cut = (a, b) => R.map(r => Math.max(0, Math.min(b, r[1]) - Math.max(a, r[0]))), sum = a => a.reduce((x, y) => x + y, 0);
  return { runs: R, total: sum(R.map(r => r[1] - r[0])), court: sum(cut(8, 16)), cont: Math.max(0, ...cut(9, 15)), up, dn };
}
// 법원이 일조 다툼에서 보는 선: 동지에 8~16시 합쳐 네 시간, 또는 9~15시에 이어서 두 시간
export const grade = w => w.court >= 3.995 ? 2 : w.cont >= 1.995 ? 1 : 0;
export const SEAS = { win: ['동지', ...SOL.win], eq: ['춘분', ...SOL.eq], sum: ['하지', ...SOL.sum] };
export const hm = t => { const m = Math.round(t * 12) * 5, h = Math.floor(m / 60), k = m % 60; return `${h < 12 ? '오전' : h === 12 ? '낮' : '오후'} ${h % 12 || 12}시${k ? ` ${k}분` : ''}`; };
// 시각 두 개를 잇는다: 오전 9시 10분~11시, 오전 9시~오후 1시
export const span = r => { const a = hm(r[0]), b = hm(r[1]); return `${a}~${a.split(' ')[0] === b.split(' ')[0] ? b.replace(/^\S+ /, '') : b}`; };
export const hm0 = t => { const m = Math.round(t * 12) * 5; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
export const len = h => { const m = Math.round(h * 12) * 5; return m < 10 ? '거의 없음' : `${m >= 60 ? Math.floor(m / 60) + '시간' : ''}${m % 60 ? `${m >= 60 ? ' ' : ''}${m % 60}분` : ''}`; };
// 하루 막대: 6시부터 19시까지. 해가 드는 때를 칠한다
export function dayBar(w, now) { const X = t => (Math.max(6, Math.min(19, t)) - 6) / 13 * 100; return `<div class="dbar" role="img" aria-label="해 드는 때 ${w.runs.map(r => `${hm(r[0])}부터 ${hm(r[1])}`).join(', ') || '없음'}"><i class="nt" style="left:0;width:${X(w.up).toFixed(1)}%"></i><i class="nt" style="left:${X(w.dn).toFixed(1)}%;right:0"></i>${w.runs.map(r => `<i class="on" style="left:${X(r[0]).toFixed(1)}%;width:${(X(r[1]) - X(r[0])).toFixed(1)}%"></i>`).join('')}${now != null ? `<u style="left:${X(now).toFixed(1)}%"></u>` : ''}</div><div class="dtk">${[6, 9, 12, 15, 18].map(t => `<span style="left:${X(t).toFixed(1)}%">${t}시</span>`).join('')}</div>`; }

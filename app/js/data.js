// 실거래 데이터 읽기와 시세 계산. 금액 단위: 10만원(정수), 화면 표시는 ui.js의 won()
export const DB = { ready: false, C: [], T: [], G: [], D: [], ST: [], v: '', y: 2026, m: 12, y0: 2021, m0: 0 };
export let BASE = Date.UTC(2026, 11, 23); // 자료 기준일. 자료를 읽을 때 정해진다
const B36 = s => parseInt(s, 36);
const HEAT = ['', '개별난방', '지역난방', '중앙난방'], COR = ['', '계단식', '혼합식', '복도식'];
export const AMEN = [['초', '초등학교'], ['공', '공원'], ['테', '테니스장'], ['마', '대형마트'], ['백', '백화점'], ['병', '종합병원'], ['도', '도서관'], ['수', '수영장']];

export function setCore(core) {
  BASE = Date.parse(core.v + 'T00:00:00Z'); const [y0, m0] = core.m0.split('-').map(Number); DB.y0 = y0; DB.m0 = m0 - 1; DB.y = +core.v.slice(0, 4); DB.m = +core.v.slice(5, 7); DB.last = core.last || core.v; DB.first = null; cache.clear(); dj.clear();
  Object.assign(DB, { v: core.v, F: core.F.map(x => x / 100), bt: core.bt, rows: core.rows, lines: core.ln, B: core.b, fee: core.fee || null });
  DB.G = core.g.map((g, i) => ({ i, n: g[0], reg: g[1], ix: g[2], vol: g[3], m24: g[4], j12: g[5], sd: g[6], x: g[7], y: g[8], s: g[0].replace(/^(서울|인천) /, '') }));
  DB.D = core.d.map((d, i) => ({ i, n: d[0], g: d[1], x: d[2], y: d[3], c: [] }));
  DB.ST = core.st.map((s, i) => ({ i, n: s[0], x: s[1], y: s[2], l: s[3] }));
  DB.adj = DB.ST.map(() => []); DB.E = core.e;
  for (const [a, b, l, t] of core.e) { DB.adj[a].push([b, l, t]); DB.adj[b].push([a, l, t]); }
  for (const g of DB.G) {
    const x = g.ix, now = (x[71] + x[70]) / 2;
    g.now = x[71]; g.m1 = x[71] / x[70] - 1; g.m3 = x[71] / x[68] - 1; g.m6 = x[71] / x[65] - 1; g.y1 = x[71] / x[59] - 1; g.y3 = x[71] / x[35] - 1;
    g.peak = Math.max(...x); g.dd = x[71] / g.peak - 1; g.v12 = g.vol.slice(60).reduce((a, b) => a + b, 0);
    const s = k => g.m24.slice(k * 4, k * 4 + 4), last = [21, 22, 23].map(s);
    const sum = j => last.reduce((a, r) => a + r[j], 0);
    g.newHigh = sum(1) / Math.max(1, sum(0)); g.bargain = sum(2) / Math.max(1, sum(0)); g.cancel = sum(3);
  }
}
export function setComplexes(txt) {
  const C = [], T = [];
  for (const l of txt.split('\n')) {
    const f = l.split(','), i = C.length, k = f[12].split(':');
    const c = { i, g: +f[0], d: +f[1], n: f[2], jb: f[3], by: +f[4] || 0, hh: +f[5] || 0, x: +f[6], y: +f[7], geo: +f[8], st: [f[9], f[10], f[11]].map(s => s.split(':').map(Number)), am: k.map(Number), par: +f[13] || 0, heat: HEAT[+f[14]] || '', cor: COR[+f[15]] || '', bld: DB.B[+f[16]] || '', top: +f[17] || 0, ev: +f[18] || 0, rent: +f[19] || 0, x24: +f[20] || 0, xh: +f[21] || 0, cls: f[22] || '', fee: f[24] ? f[24].split(':').map(Number) : null, al: f[25] || '', t: [] };
    for (const s of f[23].split(' ')) {
      const a = s.split(':').map(v => v === '' ? 0 : +v);
      const t = { i: T.length, c: i, a: a[0], est: a[1] || 0, disp: (a[2] || 0) / 1000, src: a[3] || 0, n12: a[4] || 0, n3: a[5] || 0, nd: a[6] || 0, pk: a[7] || 0, pym: a[8] || 0, je: a[9] || 0, nj: a[10] || 0, nr: a[11] || 0, fair: a[12] || 0, wn: a[13] || 0, wd: a[14] || 0, wm: a[15] || 0 };
      t.jr = t.est && t.je ? t.je / t.est : 0; t.gap = t.est && t.je ? t.est - t.je : 0;
      t.uv = t.est && t.fair ? t.est / t.fair - 1 : 0; t.dd = t.est && t.pk ? t.est / t.pk - 1 : 0;
      T.push(t); c.t.push(t.i);
    }
    c.n12 = c.t.reduce((s, j) => s + T[j].n12, 0);
    const m = c.t.map(j => T[j]).filter(t => t.est).sort((a, b) => b.n12 - a.n12 || b.src - a.src)[0]; c.m = m ? m.i : c.t[0];
    c.ppa = m ? m.est / m.a : 0;
    c.park = c.hh && c.par ? c.par / c.hh : 0;
    DB.D[c.d].c.push(i); C.push(c);
  }
  DB.C = C; DB.T = T;
  // 동·구 평균(전용 ㎡당), 입지 등급
  const wavg = ids => { let s = 0, w = 0; for (const i of ids) { const c = C[i]; if (!c.ppa) continue; const k = 1 + c.n12; s += c.ppa * k; w += k; } return w ? s / w : 0; };
  for (const d of DB.D) { d.ppa = wavg(d.c); d.n12 = d.c.reduce((s, i) => s + C[i].n12, 0); }
  for (const g of DB.G) { const ids = C.filter(c => c.g === g.i).map(c => c.i); g.ppa = wavg(ids); g.nc = ids.length; }
  const p = C.filter(c => c.ppa).map(c => c.ppa).sort((a, b) => a - b); DB.ppaSorted = p;
  const cut = [.985, .95, .88, .78, .65, .5, .34, .18].map(q => p[Math.floor(p.length * q)]);
  DB.grade = v => { for (let i = 0; i < 8; i++) if (v >= cut[i]) return i + 1; return 9; }; DB.gradeCut = cut;
  for (const c of C) c.gr = c.ppa ? DB.grade(c.ppa) : 0;
  // 검색용 정규화
  for (const c of C) { c.k = norm(c.n); if (c.al) c.ka = norm(c.al); } // al: K-apt 에 적힌 이름. 매물 글과 사람들은 이 이름을 더 자주 쓴다
  DB.ready = true;
}
export const norm = s => s.toLowerCase().replace(/[\s()\[\]·.,\-_~/&']/g, '').replace(/이편한세상/g, 'e편한세상').replace(/아파트$/, '');
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = s => [...s].map(c => { const k = c.charCodeAt(0) - 0xac00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join('');
export const gOf = c => DB.G[c.g], dOf = c => DB.D[c.d];
export const addr = c => `${gOf(c).n} ${dOf(c).n}`;

export function searchComplex(q, limit = 20) {
  q = q.trim(); if (!q) return [];
  const isCho = /^[ㄱ-ㅎ\s]+$/.test(q), toks = q.split(/\s+/).map(norm).filter(Boolean), all = norm(q), out = [];
  for (const c of DB.C) {
    const g = gOf(c), d = dOf(c); let s = 0;
    if (isCho) { const k = c.ch || (c.ch = cho(c.k)); const p = k.indexOf(q.replace(/\s/g, '')); if (p < 0) continue; s = p === 0 ? 60 : 30; }
    else if (c.k === all || c.ka === all) s = 120; else if (c.k.startsWith(all) || c.ka?.startsWith(all)) s = 90; else if (c.k.includes(all) || c.ka?.includes(all)) s = 70;
    else { const hay = norm(g.n) + '|' + norm(d.n) + '|' + c.k + (c.ka ? '|' + c.ka : ''); let hit = 0, nm = 0; for (const t of toks) { if (hay.includes(t)) hit++; if (c.k.includes(t) || c.ka?.includes(t)) nm++; } if (hit < toks.length) continue; s = 40 + nm * 12; }
    s += Math.min(25, Math.sqrt(c.n12) * 2.4) + Math.min(10, c.hh / 300); out.push([s, c]);
  }
  return out.sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1]);
}
export function searchPlace(q) {
  const k = norm(q); if (k.length < 2) return [];
  const r = DB.G.filter(g => norm(g.n).includes(k)).map(g => ({ kind: 'g', o: g, t: g.n }));
  for (const d of DB.D) if (norm(d.n).startsWith(k)) r.push({ kind: 'd', o: d, t: `${DB.G[d.g].n} ${d.n}` });
  return r.slice(0, 6);
}

// ---- 층 보정
export const FB = ['1층', '2층', '3층', '4~5층', '6~10층', '11~15층', '16~20층', '21~30층', '31층 이상'];
export const fb = f => f <= 1 ? 0 : f === 2 ? 1 : f === 3 ? 2 : f <= 5 ? 3 : f <= 10 ? 4 : f <= 15 ? 5 : f <= 20 ? 6 : f <= 30 ? 7 : 8;
export const atFloor = (t, f) => t.est * Math.exp(f ? DB.F[fb(f)] : 0);
export const conf = t => !t.est ? 0 : t.src === 1 && t.n12 >= 6 && t.disp < .06 ? 3 : t.src === 1 && t.n12 >= 2 ? 2 : 1;
export const CONF = ['자료 없음', '낮음', '보통', '높음'];
export const err = t => [0, .075, .051, .032][conf(t)];

// ---- 상세(거래 내역)는 구별 파일을 필요할 때만 읽는다
const cache = new Map();
export const stale = { f() {} }; // 서버 자료가 바뀌었을 때 app.js가 다시 읽게 한다
export async function detail(c, fetchText) {
  if (!cache.has(c.g)) {
    const k = Math.floor(c.g / 3); // 세 시군구가 한 파일에 들어 있다
    cache.set(c.g, fetchText('data/t/' + String(k).padStart(2, '0') + '.txt').then(t => { if (t[0] === '#') { const i = t.indexOf('\n'), d = t.slice(1, i); t = t.slice(i + 1); if (d !== DB.v) { stale.f(d); throw new Error('자료 날짜가 다름 ' + d); } } return t.split('\n\n')[c.g % 3].split('\n'); }).catch(e => { cache.delete(c.g); throw e; }));
  }
  const L = await cache.get(c.g), first = DB.first || (DB.first = (() => { const f = {}; DB.C.forEach(x => { if (!(x.g in f)) f[x.g] = x.i; }); return f; })());
  const line = L[c.i - first[c.g]]; if (line == null) return c.t.map(() => ({ rec: [], q: [], h: null, jr: [] }));
  return line.split('/').map(p => {
    const [r, q, h, j] = p.split('|');
    return {
      rec: r ? r.split(' ').map(x => ({ d: B36(x.slice(0, 2)), p: B36(x.slice(2, 6)), f: B36(x.slice(6, 8)), direct: +x[8] & 1, reg: +x[8] & 2 })) : [],
      q: q.split('.').map(x => x ? B36(x) * 10 : 0),
      h: h ? { lo: B36(h.slice(0, 3)) * 10, st: B36(h.slice(3, 5)) * 10, c: [...h.slice(5)].map(B36) } : null,
      jr: j ? j.split(' ').map(x => ({ d: B36(x.slice(0, 2)), p: B36(x.slice(2, 6)), f: B36(x.slice(6, 8)) })) : [],
    };
  });
}
// 지수의 달 번호(0~71)와 이름표, 분기 이름표
export const ymOf = i => { const k = DB.y0 * 12 + DB.m0 + i; return [Math.floor(k / 12), k % 12 + 1]; };
export const mlabs = () => Array.from({ length: 72 }, (_, i) => { const [y, m] = ymOf(i); return `${String(y).slice(2)}.${String(m).padStart(2, '0')}`; });
export const recapYear = () => DB.m >= 11 ? DB.y : DB.y - 1; // 결산은 11월부터 그해 것을 보여 준다
export const decOf = y => (y - DB.y0) * 12 + 11 - DB.m0; // 그 해 12월의 번호
const qpos = () => (ymOf(71)[1] - 1) % 3; // 마지막 달이 분기의 몇 번째 달인지
export const qStart = i => 71 - qpos() - (23 - i) * 3;
export const qlabs = () => Array.from({ length: 24 }, (_, i) => { const [y, m] = ymOf(qStart(i)); return `${String(y).slice(2)}.${String(m).padStart(2, '0')}`; });
export const qIx = (g, i) => { let s = 0, n = 0; for (let k = 0; k < 3; k++) { const v = g.ix[qStart(i) + k]; if (v) { s += v; n++; } } return n ? s / n : g.ix[0]; };
export const dayStr = d => { const x = new Date(BASE - d * 864e5); return `${String(x.getUTCFullYear()).slice(2)}.${String(x.getUTCMonth() + 1).padStart(2, '0')}.${String(x.getUTCDate()).padStart(2, '0')}`; };
export const idxAt = (g, d) => { const x = new Date(BASE - d * 864e5); const m = (x.getUTCFullYear() - DB.y0) * 12 + x.getUTCMonth() - DB.m0; return g.ix[Math.max(0, Math.min(71, m))]; };
// 그 거래가 '그때 그 층' 예상가보다 얼마나 쌌나
export const recDiff = (t, r) => { const g = gOf(DB.C[t.c]); return r.p / (atFloor(t, r.f) * idxAt(g, r.d) / g.ix[71]) - 1; };

// ---- 출퇴근
const dj = new Map();
export function ride(si) {
  if (dj.has(si)) return dj.get(si);
  const best = new Float32Array(DB.ST.length).fill(1e9), seen = new Map(), Q = [[0, si, -1]];
  const push = x => { Q.push(x); let i = Q.length - 1; while (i) { const p = (i - 1) >> 1; if (Q[p][0] <= Q[i][0]) break;[Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } };
  const pop = () => { const r = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let i = 0; for (; ;) { let a = 2 * i + 1; if (a >= Q.length) break; if (a + 1 < Q.length && Q[a + 1][0] < Q[a][0]) a++; if (Q[i][0] <= Q[a][0]) break;[Q[a], Q[i]] = [Q[i], Q[a]]; i = a; } } return r; };
  while (Q.length) { const [d, u, l] = pop(), k = u * 100 + l; if (seen.has(k)) continue; seen.set(k, d); if (d < best[u]) best[u] = d; for (const [v, l2, t] of DB.adj[u]) { const nd = d + t + (l >= 0 && l2 !== l ? 5 : 0); if (!seen.has(v * 100 + l2)) push([nd, v, l2]); } }
  dj.set(si, best); return best;
}
export const walkMin = m10 => { const km = m10 / 100, w = km * 1.25 / .075; return w <= 20 ? w : 6 + km * 1.3 / .3; };
export const isWalk = m10 => m10 / 100 * 1.25 / .075 <= 20;
export function commute(c, si) { const b = ride(si); let m = 1e9, via = 0; let k = 1e9; for (const [s, d] of c.st) { const v = walkMin(d) + b[s], p = v + (isWalk(d) ? 0 : 5); if (p < k) { k = p; m = v; via = s; } } return { min: Math.round(m + 3), via }; } // 걸어갈 역이 있으면 버스보다 먼저 고른다
export const station = n => { n = n.replace(/역$/, ''); if (n === '서울') n = '서울역'; return DB.ST.find(s => s.n === n) || null; };

// ---- 비슷한 단지
export function peers(t, n = 6) {
  const c = DB.C[t.c]; const out = [];
  for (const o of DB.C) {
    if (o.i === c.i || !o.ppa) continue; const dx = (o.x - c.x) / 100, dy = (o.y - c.y) / 100, km = Math.hypot(dx, dy); if (km > 6) continue;
    const u = o.t.map(j => DB.T[j]).filter(u => u.est && u.n12 >= 1 && Math.abs(u.a - t.a) <= Math.max(6, t.a * .12)).sort((a, b) => Math.abs(a.a - t.a) - Math.abs(b.a - t.a) || b.n12 - a.n12)[0]; if (!u) continue;
    const s = km / 1.6 + Math.abs((o.by || 2000) - (c.by || 2000)) / 6 + Math.abs(Math.log((o.hh || 200) / (c.hh || 200))) / 1.4; out.push([s, u, km]);
  }
  return out.sort((a, b) => a[0] - b[0]).slice(0, n).map(([, u, km]) => ({ t: u, km }));
}

// ---- 지역 지수에서 1년 뒤 갈래(과거 5년간 12개월 변동의 분포)
export function scenario(g) {
  const r = []; for (let m = 12; m < 72; m++) r.push(g.ix[m] / g.ix[m - 12] - 1);
  const s = r.slice().sort((a, b) => a - b), q = p => s[Math.round((s.length - 1) * p)];
  return { low: q(.1), mid: q(.5), high: q(.9) };
}
export function regionIndex(filter) {
  const gs = DB.G.filter(filter), out = []; let W = 0; for (const g of gs) W += g.v12;
  for (let m = 0; m < 72; m++) { let s = 0; for (const g of gs) s += Math.log(g.ix[m] / 1000) * g.v12; out.push(Math.exp(s / W) * 1000); }
  return out;
}

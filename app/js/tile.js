// 지도 조각 풀기: 압축을 푼 자료를 그래픽 장치에 바로 올릴 수 있는 배열로 바꾼다. 화면과 뒷일꾼(tilew.js)이 함께 쓴다
import earcut from './earcut.js';
import { LOW } from './low.js';
export const inflate = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
export const parts = u => { const v = new DataView(u.buffer, u.byteOffset), n = v.getUint32(0, true), o = []; let p = 4 + n * 4; for (let i = 0; i < n; i++) { const l = v.getUint32(4 + i * 4, true); o.push(l ? u.slice(p, p + l) : null); p += (l + 3) & ~3; } return o; };
export const heights = u => { const d = new Int16Array(u.buffer, u.byteOffset, u.byteLength >> 1), n = Math.round(Math.sqrt(d.length)), o = new Float32Array(n * n); for (let r = 0; r < n; r++) { let v = r ? o[(r - 1) * n] : 0; for (let c = 0; c < n; c++) { v += d[r * n + c]; o[r * n + c] = v; } } return { n, a: o }; };
export function bi(h, u, v) { const n = h.n, a = h.a; u = Math.max(0, Math.min(n - 1.001, u)); v = Math.max(0, Math.min(n - 1.001, v)); const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * n + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + n] * (1 - f) + a[k + n + 1] * f) * g; }
export function inside(X, Y, x, y) { let k = false; for (let i = 0, j = X.length - 1; i < X.length; j = i++) if (Y[i] > y !== Y[j] > y && x < (X[j] - X[i]) * (y - Y[i]) / (Y[j] - Y[i]) + X[i]) k = !k; return k; }
const rd = u => { let p = 0; const take = (T, k) => { const w = T.BYTES_PER_ELEMENT, a = new T(u.buffer.slice(u.byteOffset + p, u.byteOffset + p + k * w)); p += k * w; return a; }; return { u32: k => take(Uint32Array, k), u16: k => take(Uint16Array, k), i16: k => take(Int16Array, k), u8: k => take(Uint8Array, k), skip: k => { p += k; } }; };
const sum1 = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] - 1; return s; };
class Rec { // 20바이트짜리 기록을 차곡차곡
  constructor(n) { this.a = new Uint8Array(n * 20); this.v = new DataView(this.a.buffer); this.n = 0; }
  at() { const o = this.n; if (o + 20 > this.a.length) { const b = new Uint8Array(this.a.length * 2); b.set(this.a); this.a = b; this.v = new DataView(b.buffer); } this.n += 20; return o; }
  out() { return this.a.slice(0, this.n); }
}
// 건물: 벽은 면마다 한 조각, 옥상은 삼각형. 큰 것부터 늘어서 있어 멀면 앞쪽만 그린다
// hash(값)→단지 번호, info(단지)→[준공연도, 색을 고를 씨앗]
export function build(u, ox, oy, gnd, hash, info, low) {
  const r = rd(u), [n, nc] = r.u32(2), cx = Array.from(r.u32(nc), h => hash(h)), fx = r.u16(n), fy = r.u16(n), H = r.u16(n), col = r.u16(n), ow = r.u16(n), num = r.u16(n), nv = r.u8(n), fl = r.u8(n), ty = r.u8(n); if (n % 2) r.skip(1); const tot = sum1(nv), dx = r.i16(tot), dy = r.i16(tot), H0 = low ? H.slice() : H; if (low) for (const i of low) if (i < n && !num[i]) { H[i] = 82; fl[i] = 2; ty[i] = 2; } // 차례(큰 것부터)는 원래 높이로 지킨다
  const W = new Rec(tot + n + 200), R = new Rec(tot + n + 200), wn = new Uint32Array(n + 1), rn = new Uint32Array(n + 1), size = new Float32Array(n), gz = new Int16Array(n), cen = new Float32Array(n * 2), own = new Int32Array(n), seen = new Map(), X = [], Y = []; let I = new Uint32Array(tot * 3 + 1200), ni = 0, k = 0, nw = 0, nr = 0;
  const wall = (x0, y0, x1, y1, z, h, a, b, c, d, o1, nm) => { const o = W.at(), v = W.v; v.setUint16(o, x0, true); v.setUint16(o + 2, y0, true); v.setUint16(o + 4, x1, true); v.setUint16(o + 6, y1, true); v.setInt16(o + 8, z, true); v.setInt16(o + 10, h, true); W.a[o + 12] = a; W.a[o + 13] = b; W.a[o + 14] = c; W.a[o + 15] = d; v.setUint16(o + 16, o1, true); v.setUint16(o + 18, nm, true); nw++; };
  const vert = (x, y, z, h, a, b, c, d, rr, g, bl, o1) => { const o = R.at(), v = R.v; v.setUint16(o, x, true); v.setUint16(o + 2, y, true); v.setInt16(o + 4, z, true); v.setInt16(o + 6, h, true); R.a[o + 8] = a; R.a[o + 9] = b; R.a[o + 10] = c; R.a[o + 11] = d; R.a[o + 12] = rr; R.a[o + 13] = g; R.a[o + 14] = bl; v.setUint16(o + 16, o1, true); return nr++; };
  const tri = e => { if (ni >= I.length) { const b = new Uint32Array(I.length * 2); b.set(I); I = b; } I[ni++] = e; };
  for (let i = 0; i < n; i++) {
    const m = nv[i]; X.length = Y.length = m; X[0] = fx[i]; Y[0] = fy[i]; for (let q = 1; q < m; q++, k++) { X[q] = X[q - 1] + dx[k]; Y[q] = Y[q - 1] + dy[k]; }
    let a2 = 0, sx = 0, sy = 0, bl = 0, bs = 0; for (let q = 0; q < m; q++) { const s = q + 1 === m ? 0 : q + 1; a2 += X[q] * Y[s] - X[s] * Y[q]; sx += X[q]; sy += Y[q]; const L = Math.hypot(X[s] - X[q], Y[s] - Y[q]); if (L > bl) { bl = L; bs = q; } } sx /= m; sy /= m;
    const c = own[i] = ow[i] ? cx[ow[i] - 1] : -1, [by, seed] = c >= 0 ? info(c) : [0, 0], wx = ox - 10 + sx * .01, wy = oy - 10 + sy * .01, z = Math.round(gnd(wx, wy) * 100), sd = (fx[i] * 7 + fy[i] * 13 + H[i]) & 255, ag = by ? by < 1996 ? 0 : by < 2012 ? 1 : 2 : ty[i] === 0 ? 1 : 0, o1 = c + 1, s0 = ty[i] === 0 && c >= 0 ? seed & 255 : sd, area = Math.abs(a2) * .5;
    size[i] = Math.max(H0[i] * .1, Math.sqrt(area) * .1); gz[i] = z; cen[i * 2] = wx; cen[i * 2 + 1] = wy;
    // 동 번호는 옆면 가운데 넓은 면에만(방향이 다른 세 면까지). 둥근 벽의 좁은 면마다 되풀이되지 않게. 16384 를 더한 면에 글자를 그린다
    const S0 = []; if (num[i] && ty[i] === 0 && H[i] >= 140) { const E = []; for (let q = 0; q < m; q++) { const s = q + 1 === m ? 0 : q + 1, ex = X[s] - X[q], ey = Y[s] - Y[q], L = Math.hypot(ex, ey); if (L >= 36 && L <= 150) E.push([L, q, ex / L, ey / L]); } E.sort((p, q) => q[0] - p[0]); const C = []; for (const e of E) { if (C.length > 2 || C.length && e[0] < 55) break; if (C.some(c => c[2] * e[2] + c[3] * e[3] > .64)) continue; C.push(e); S0[e[1]] = 16384; } }
    for (let q = 0; q < m; q++) { const s = q + 1 === m ? 0 : q + 1, nm = num[i] + (S0[q] || 0); if (a2 > 0) wall(X[q], Y[q], X[s], Y[s], z, H[i], ty[i], fl[i], s0, ag, o1, nm); else wall(X[s], Y[s], X[q], Y[q], z, H[i], ty[i], fl[i], s0, ag, o1, nm); }
    const zt = H[i] - (H[i] > 90 ? 11 : 3), rr = (col[i] >> 11) * 8.2, gg = (col[i] >> 5 & 63) * 4.05, bb = (col[i] & 31) * 8.2, b0 = nr, F = []; for (let q = 0; q < m; q++) { vert(X[q], Y[q], z, zt, ty[i], fl[i], s0, ag, rr, gg, bb, o1); F.push(X[q], Y[q]); } if (m === 3) { tri(b0); tri(b0 + 1); tri(b0 + 2); } else if (m === 4 && quad(X, Y)) { for (const e of [0, 1, 2, 0, 2, 3]) tri(b0 + e); } else for (const e of earcut(F)) tri(b0 + e);
    if (ty[i] === 0 && fl[i] >= 6 && bl > 60) { // 아파트 옥상의 계단실과 승강기 기계실
      const e = (bs + 1) % m, ux = (X[e] - X[bs]) / bl, uy = (Y[e] - Y[bs]) / bl; let lo = 1e9, hi = -1e9, v0 = 1e9, v1 = -1e9; for (let q = 0; q < m; q++) { const s = (X[q] - sx) * ux + (Y[q] - sy) * uy, w = -(X[q] - sx) * uy + (Y[q] - sy) * ux; lo = Math.min(lo, s); hi = Math.max(hi, s); v0 = Math.min(v0, w); v1 = Math.max(v1, w); } const len = hi - lo, wid = v1 - v0, nn = Math.max(1, Math.min(6, Math.round(len / 290))), hu = Math.min(36, len * .28), hv = Math.min(30, wid * .26);
      for (let g = 0; g < nn; g++) { const s = lo + len * (g + .5) / nn, w = (v0 + v1) / 2 + wid * .06, px = sx + ux * s - uy * w, py = sy + uy * s + ux * w; if (!inside(X, Y, px, py)) continue; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [Math.round(px + ux * hu * a - uy * hv * b), Math.round(py + uy * hu * a + ux * hv * b)]), h2 = H[i] + 32; for (let t = 0; t < 4; t++) { const a = q[t], b = q[(t + 1) % 4]; wall(a[0], a[1], b[0], b[1], z, h2, 9, 1, sd, 0, o1, 0); } const c0 = nr; for (const a of q) vert(a[0], a[1], z, h2, 9, 1, sd, 0, 0, 0, 0, o1); for (const t of [0, 1, 2, 0, 2, 3]) tri(c0 + t); }
    }
    wn[i + 1] = nw; rn[i + 1] = ni;
    if (c >= 0) { const s = seen.get(c) || { x: 0, y: 0, a: 0, h: 0, n: 0 }, ar = area * H[i]; s.x += wx * ar; s.y += wy * ar; s.a += ar; s.h = Math.max(s.h, (H[i] + z) * .01); s.n++; seen.set(c, s); }
  }
  return { n, wall: W.out(), roof: R.out(), ix: I.slice(0, ni), wn, rn, size, gz, cen, seen: [...seen], raw: { fx, fy, dx, dy, nv, H, gz, own, num, fl, ty } };
}
// 볼록한 네모인지
const quad = (X, Y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = (i + 1) % 4, b = (i + 2) % 4, c = (X[a] - X[i]) * (Y[b] - Y[a]) - (Y[a] - Y[i]) * (X[b] - X[a]); if (c > 0) s++; else if (c < 0) s--; } return Math.abs(s) === 4; };
export function rawRoads(u) { if (!u) return null; const r = rd(u), [n] = r.u32(1); if (!n) return null; const nv = r.u16(n), fx = r.u16(n), fy = r.u16(n), k = r.u8(n), w = r.u8(n), tot = sum1(nv); return { n, nv, fx, fy, k, w, tot, dx: r.i16(tot), dy: r.i16(tot) }; }
// 길: 큰길이 위로 오게 작은 길부터 늘어놓는다
export function roads(q) {
  if (!q) return null; const a = new Uint16Array(q.tot * 6), ord = Array.from({ length: q.n }, (_, i) => i).sort((x, y) => (q.k[y] & 127) - (q.k[x] & 127)), st = new Uint32Array(q.n); for (let i = 0, s = 0; i < q.n; i++) { st[i] = s; s += q.nv[i] - 1; } let o = 0;
  for (const i of ord) { let x = q.fx[i], y = q.fy[i], s = st[i]; for (let e = 1; e < q.nv[i]; e++, s++) { const X = x + q.dx[s], Y = y + q.dy[s]; a[o++] = x; a[o++] = y; a[o++] = X; a[o++] = Y; a[o++] = q.k[i]; a[o++] = q.w[i]; x = X; y = Y; } } return { n: q.tot, a };
}
// 물, 풀밭, 터: 큰 것 위에 작은 것이 오게. wide 는 0.25칸 단위의 수도권 전체 물
export function polys(u, wide) {
  if (!u) return null; const r = rd(u), [n] = r.u32(1); if (!n) return null; const sc = wide ? 25 : 1, nv = r.u16(n), fx = r.u16(n), fy = r.u16(n), ty = r.u8(n); if (n % 2) r.skip(1); const tot = sum1(nv), dx = r.i16(tot), dy = r.i16(tot), V = new Float32Array((tot + n) * 3), I = [], E = [], R = [], O = []; let k = 0, m = 0;
  for (let q = 0; q < n; q++) { const a = new Float32Array(nv[q] * 2); let x = fx[q], y = fy[q]; a[0] = x; a[1] = y; for (let e = 1; e < nv[q]; e++, k++) { x += dx[k]; y += dy[k]; a[e * 2] = x; a[e * 2 + 1] = y; } R.push(a); }
  for (let i = 0; i < n;) { let j = i + 1; while (j < n && ty[j] & 128) j++; let a = 0; const p = R[i]; for (let e = 0; e < p.length; e += 2) { const f = (e + 2) % p.length; a += p[e] * p[f + 1] - p[f] * p[e + 1]; } O.push([i, j, Math.abs(a)]); i = j; } O.sort((a, b) => b[2] - a[2]);
  for (const [a, b] of O) { const F = [], H = [], t = ty[a] & 127, m0 = m, tf = t + ((fx[a] * 31 + fy[a] * 17) % 97) / 100; for (let q = a; q < b; q++) { if (q > a) H.push(F.length / 2); const p = R[q]; for (let e = 0; e < p.length; e += 2) { F.push(p[e], p[e + 1]); V[m * 3] = p[e] * sc; V[m * 3 + 1] = p[e + 1] * sc; V[m * 3 + 2] = tf; m++; } if (t === 1) for (let e = 0; e < p.length; e += 2) { const f = (e + 2) % p.length; if (!wide && (p[e] <= 805 && p[f] <= 805 || p[e + 1] <= 805 && p[f + 1] <= 805 || p[e] >= 52195 && p[f] >= 52195 || p[e + 1] >= 52195 && p[f + 1] >= 52195)) continue; E.push(p[e] * sc, p[e + 1] * sc, p[f] * sc, p[f + 1] * sc, 0, 40); } } for (const e of earcut(F, H)) I.push(m0 + e); }
  return { v: V, i: new Uint32Array(I), e: E.length ? new Float32Array(E) : null };
}
// 나무: 풀이 짙은 칸에, 건물과 찻길을 피해 심는다
export function trees(u, key, ox, oy, own, pa) {
  if (!u) return null; const N = 256, S = 2, occ = new Uint8Array(N * N);
  const fill = (q, dx, dy) => { if (!q) return; let k = 0; for (let i = 0; i < q.nv.length; i++) { const m = q.nv[i], X = [], Y = []; let x = q.fx[i] * .01 - 10 + dx, y = q.fy[i] * .01 - 10 + dy, a = x, b = x, c = y, d = y; X.push(x); Y.push(y); for (let e = 1; e < m; e++, k++) { x += q.dx[k] * .01; y += q.dy[k] * .01; X.push(x); Y.push(y); if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; } if (b < 0 || a > 128 || d < 0 || c > 128) continue; for (let j = Math.max(0, Math.floor(c * S)); j <= Math.min(N - 1, Math.floor(d * S)); j++) for (let g = Math.max(0, Math.floor(a * S)); g <= Math.min(N - 1, Math.floor(b * S)); g++) if (!occ[j * N + g] && inside(X, Y, (g + .5) / S, (j + .5) / S)) occ[j * N + g] = 1; } };
  const line = (q, dx, dy) => { if (!q) return; let k = 0; for (let i = 0; i < q.n; i++) { let x = q.fx[i] * .01 - 10 + dx, y = q.fy[i] * .01 - 10 + dy; const w = q.w[i] * .005 + .06; for (let e = 1; e < q.nv[i]; e++, k++) { const X = x + q.dx[k] * .01, Y = y + q.dy[k] * .01, L = Math.hypot(X - x, Y - y), c = Math.max(1, Math.ceil(L / .45)); if (Math.max(x, X) > -1 && Math.min(x, X) < 129 && Math.max(y, Y) > -1 && Math.min(y, Y) < 129) for (let g = 0; g <= c; g++) { const px = x + (X - x) * g / c, py = y + (Y - y) * g / c, a = Math.max(0, Math.floor((px - w) * S)), b = Math.min(N - 1, Math.floor((px + w) * S)), f = Math.max(0, Math.floor((py - w) * S)), h = Math.min(N - 1, Math.floor((py + w) * S)); for (let j = f; j <= h; j++) for (let t = a; t <= b; t++) occ[j * N + t] = 1; } x = X; y = Y; } } };
  fill(own?.b, 0, 0); line(own?.r, 0, 0); if (pa) { fill(pa.b, pa.ox - ox, pa.oy - oy); line(pa.r, pa.ox - ox, pa.oy - oy); }
  let h = (key * 2654435761) | 0; const rnd = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, T = [];
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const k = j * 128 + i, c = u[k >> 2] >> (6 - (k & 3) * 2) & 3; if (!c) continue; const m = c === 2 ? (rnd() < .55 ? 2 : 1) : rnd() < .8 ? 1 : 0; for (let g = 0; g < m; g++) { const x = i + rnd(), y = j + rnd(); if (occ[Math.min(N - 1, Math.floor(y * S)) * N + Math.min(N - 1, Math.floor(x * S))]) continue; T.push([x, y, c === 2 ? 40 + rnd() * 28 : 24 + rnd() * 22, rnd() * 255, rnd()]); } }
  if (!T.length) return null; T.sort((a, b) => a[4] - b[4]); const a = new Uint16Array(T.length * 4); T.forEach((q, i) => a.set([(q[0] + 10) * 100, (q[1] + 10) * 100, q[2], q[3]], i * 4)); return { n: T.length, a };
}
// 조각 하나. 큰 조각(a)의 건물과 길은 기억해 두었다가 그 안의 작은 조각(b)에 나무를 심을 때 쓴다
export const keep = new Map();
export function tile(m, hash, info) {
  const p = parts(m.buf), o = { id: m.id, k: m.k, key: m.key };
  if (m.k === 'a') { const h = heights(p[3]); for (let i = 0; i < h.a.length; i++) h.a[i] *= .01; o.h = h; const g = (x, y) => bi(h, (x - m.ox) / 4, (y - m.oy) / 4); if (p[0]) o.b = build(p[0], m.ox, m.oy, g, hash, info, LOW.get('a' + (m.ox + 7168) / 512 + '.' + (m.oy + 7168) / 512)); const r = rawRoads(p[1]); o.r = roads(r); o.p = polys(p[2]); keep.set(m.key, { ox: m.ox, oy: m.oy, b: o.b && { fx: o.b.raw.fx.slice(), fy: o.b.raw.fy.slice(), dx: o.b.raw.dx.slice(), dy: o.b.raw.dy.slice(), nv: o.b.raw.nv.slice() }, r }); }
  else { const h = { n: 33, a: m.h }, g = (x, y) => bi(h, (x - m.ox) / 4, (y - m.oy) / 4); if (p[0]) o.b = build(p[0], m.ox, m.oy, g, hash, info); const r = rawRoads(p[1]); o.r = roads(r); o.t = trees(p[2], m.key, m.ox, m.oy, { b: o.b?.raw, r }, keep.get(m.pa)); }
  return o;
}
export function buffers(o) { const L = []; const add = a => { if (a?.buffer) L.push(a.buffer); }; if (o.b) { for (const k of ['wall', 'roof', 'ix', 'wn', 'rn', 'size', 'gz', 'cen']) add(o.b[k]); for (const k in o.b.raw) add(o.b.raw[k]); } add(o.h?.a); add(o.r?.a); add(o.p?.v); add(o.p?.i); add(o.p?.e); add(o.t?.a); return [...new Set(L)]; }

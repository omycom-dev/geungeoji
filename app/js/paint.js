// 낮 지도의 색. 크기는 한 가지 색이 짙어지는 것으로, 오르내림은 가운데가 옅은 두 색으로 보여 준다
import { sunDir } from './land.js';
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const scale = L => { const R = L.map(hx); return t => { t = Math.max(0, Math.min(1, t)) * (R.length - 1); const i = Math.min(R.length - 2, Math.floor(t)), f = t - i; return mix(R[i], R[i + 1], f); }; };
export const ramp = scale(['#F3E6F6', '#DDBDE8', '#BF8BD3', '#9956B5', '#6F2D91', '#441262']); // 자두: 크거나 비싸다
export const teal = scale(['#D3ECE7', '#93D3C8', '#46ACA0', '#107F75', '#07544D']); // 청록: 넓은 집까지 된다
const two = (lo, mid, hi) => { const a = hx(lo), m = hx(mid), b = hx(hi); return (v, x) => { const k = Math.min(1, Math.abs(v) / x) ** .85; return mix(m, v > 0 ? b : a, k); }; };
export const updn = two('#1E62BC', '#F4F1EC', '#D12B3C'); // 내림 파랑, 오름 빨강
export const cheap = two('#DB4A1C', '#F4F1EC', '#3B6F93'); // 싸다 주황, 비싸다 남색
export const rgb = c => `rgb(${c.slice(0, 3).map(x => Math.round(x * 255)).join(',')})`;
export const GAM = hx('#EE4E1E');
export const SKIES = [['day', '낮'], ['gold', '노을'], ['night', '밤']];

// 해의 자리: 서울(북위 37.5도, 동경 127도), 한국 표준시. 방위는 북에서 시계 방향
export function sunAt(m, d, h, la = 37.5, lo = 127) {
  const r = Math.PI / 180, n = Date.UTC(2027, m - 1, d) / 864e5 - 10957.5 + (h - 9) / 24, g = (357.528 + .9856003 * n) * r, L = (280.46 + .9856474 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.435 * r, dc = Math.asin(Math.sin(e) * Math.sin(L)), H = (280.46062 + 360.98564736629 * n + lo) * r - Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), f = la * r;
  const el = Math.asin(Math.sin(f) * Math.sin(dc) + Math.cos(f) * Math.cos(dc) * Math.cos(H)), az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(dc) * Math.cos(f)) / r + 180; return { az, el: el / r, l: sunDir(az, el / r) };
}
export const SOL = { win: [12, 22, '동지'], eq: [3, 20, '춘분'], sum: [6, 21, '하지'] };

// 화면 공통: 표기, 아이콘, 차트, 시트
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// v: 10만원 단위
export const won = v => { v = Math.round(v); if (!v) return '–'; const n = v < 0; v = Math.abs(v); const e = Math.floor(v / 1000), r = v % 1000 * 10; return (n ? '−' : '') + (e ? e.toLocaleString() + '억' + (r ? ' ' + r.toLocaleString() : '') : r.toLocaleString() + '만'); };
export const wonM = v => { v = Math.round(v); const e = Math.floor(Math.abs(v) / 1000), r = Math.abs(v) % 1000 * 10; return (v < 0 ? '−' : '') + (e ? e.toLocaleString() + '억' + (r ? ' ' + r.toLocaleString() + '만' : '') : r.toLocaleString() + '만') + '원'; };
const cut0 = (x, d) => { const s = x.toFixed(d); return d ? s.replace(/0+$/, '').replace(/\.$/, '') : s; }; // 소수점 아래의 0만 지운다(150억이 15억이 되지 않게)
export const wonS = v => { const n = v < 0; v = Math.abs(v); return (n ? '−' : '') + (v >= 1000 ? (p => cut0(Math.round(v / p) * p / 1000, v >= 100000 ? 0 : v >= 10000 ? 1 : 2))(v >= 100000 ? 1000 : v >= 10000 ? 100 : 10) + '억' : Math.round(v * 10).toLocaleString() + '만'); };
// 얼마나 싼지는 말하듯 줄인다: 2억 6천, 5,500만 (정확한 두 값은 늘 옆에 함께 있다)
export const near = v => { v = Math.abs(v); if (v >= 950) { const r = Math.round(v / 100), e = Math.floor(r / 10), k = r % 10; return `${e ? e.toLocaleString() + '억' : ''}${k ? (e ? ' ' : '') + k + '천' : ''}`; } if (v >= 100) return (Math.round(v / 10) * 100).toLocaleString() + '만'; return Math.round(v * 10).toLocaleString() + '만'; };
export const off = r => Math.round(Math.abs(r) * 100) + '%';
export const man = v => { v = Math.round(v); const m = v < 0; v = Math.abs(v); if (v < 10000) return (m ? '−' : '') + v.toLocaleString() + '만'; v = Math.round(v / 10) * 10; const e = Math.floor(v / 10000), r = v % 10000; return (m ? '−' : '') + e.toLocaleString() + '억' + (r ? ' ' + r.toLocaleString() : ''); }; // 만원 단위 입력
export const pct = (x, d = 1, sign = true) => { const v = x * 100, z = Math.abs(v) < .05 ? 0 : v; return (sign && z > 0 ? '+' : z < 0 ? '−' : '') + Math.abs(z).toFixed(d) + '%'; };
export const cls = x => Math.abs(x) < .0005 ? '' : x > 0 ? 'up' : 'dn';
export const pyeong = a => Math.round(a / .76 / 3.3058);
export const size = (a, ty) => `${pyeong(a)}평(전용 ${ty || a + '㎡'})`; // 33평(전용 84㎡)
export const rough = v => { const a = Math.abs(v), p = a >= 100000 ? 1000 : a >= 10000 ? 100 : 10; return Math.round(v / p) * p; }, wonR = v => won(rough(v)); // 어림값도 같은 꼴로: 5억 2,300
export const n = x => Math.round(x).toLocaleString();

const P = {
  today: '<path d="M4 5.200v6.300c0 .5.2 1 .6 1.400l7 7c.8.8 2 .8 2.800 0l5.500-5.500c.8-.8.8-2 0-2.800l-7-7c-.4-.4-.9-.6-1.400-.6H5.200C4.500 4 4 4.500 4 5.200z"/><circle cx="8.600" cy="8.600" r="1.300"/>', map: '<path d="M12 21s7-5.900 7-11.300A7 7 0 005 9.700C5 15.100 12 21 12 21z"/><circle cx="12" cy="9.700" r="2.500"/>', mine: '<path d="M4 11l8-7 8 7M6 9.500V20h12V9.500"/><path d="M10 20v-5.500h4V20"/>', tools: '<rect x="5" y="3.500" width="14" height="17" rx="2.500"/><path d="M8.500 7.500h7M8.500 12h.01M12 12h.01M15.500 12h.01M8.500 16h.01M12 16h.01M15.500 16h.01"/>', down: '<path d="M6 9l6 6 6-6"/>', prev: '<path d="M14.500 6l-6 6 6 6"/>', next: '<path d="M9.500 6l6 6-6 6"/>', link: '<path d="M10 5H5v14h14v-5M13 5h6v6M19 5l-9 9"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>', star: '<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.700l5.6-.7z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', go: '<path d="M9 5l7 7-7 7"/>', check: '<path d="M5 13l4 4L19 7"/>', filter: '<path d="M4 7h16M7 12h10M10 17h4"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  layers: '<path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/>', target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', walk: '<circle cx="13" cy="4.500" r="1.600"/><path d="M10 21l2-6-2-3 1-5 3 3 3 1M8 12l3-5M15 21l-2-6"/>', train: '<rect x="6" y="3" width="12" height="13" rx="3"/><path d="M6 11h12M9 20l-2 2M15 20l2 2M9 16l-2 4h10l-2-4"/>',
  school: '<path d="M12 4l9 4-9 4-9-4z"/><path d="M7 10v5c3 2 7 2 10 0v-5M21 8v6"/>', tree: '<path d="M12 21v-6M12 15a5 5 0 100-10 5 5 0 000 10z"/>', cart: '<path d="M4 5h2l2 10h9l2-7H7"/><circle cx="9" cy="19" r="1"/><circle cx="16" cy="19" r="1"/>', car: '<path d="M4 16v-4l2-5h12l2 5v4z"/><circle cx="8" cy="16.500" r="1.500"/><circle cx="16" cy="16.500" r="1.500"/><path d="M4 12h16"/>', shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>', scale: '<path d="M12 4v16M6 20h12M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z"/>', coin: '<circle cx="12" cy="12" r="8"/><path d="M8 9l2 6 2-5 2 5 2-6"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', gavel: '<path d="M13 4l6 6M10 7l6 6M11.500 8.500l-7 7 3 3 7-7M14 20h7"/>', note: '<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5M8 9h8M8 13h4"/>', chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', bolt: '<path d="M13 3L6 13h5l-1 8 7-10h-5z"/>', swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7"/>', gear: '<path d="M4 7.500h9M18 7.500h2M4 16.500h2M11 16.500h9"/><circle cx="15.500" cy="7.500" r="2.500"/><circle cx="8.500" cy="16.500" r="2.500"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', edit: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 010 6M17 14c2.500.500 4 2.500 4 6"/>', eye: '<path d="M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7S5 17 2 12z"/><circle cx="12" cy="12" r="3"/>', cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
  door: '<path d="M3.500 20.500h17M6 20.500V5a1 1 0 011-1h7.500a1 1 0 011 1v15.500M15.500 6.500l3 1.200v12.800"/><path d="M12 12.200v.1" stroke-width="2.800"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.700 1.700M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700"/>', window: '<rect x="4" y="3.500" width="16" height="17" rx="1.500"/><path d="M12 3.500v17M4 12h16"/>', route: '<circle cx="6" cy="18.500" r="2.300"/><circle cx="18" cy="5.500" r="2.300"/><path d="M8.300 18.500H15a3.300 3.300 0 000-6.500H9a3.300 3.300 0 010-6.500h6.700"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', pause: '<g fill="currentColor" stroke="none"><rect x="5" y="4" width="5" height="16" rx="1.500"/><rect x="14" y="4" width="5" height="16" rx="1.500"/></g>', playf: '<path fill="currentColor" stroke="none" d="M8 4.500v15a1 1 0 001.500.860l12-7.500a1 1 0 000-1.720l-12-7.500A1 1 0 008 4.500z"/>', turn: '<path d="M4 12a8 8 0 0114-5.300L20 9M20 4v5h-5M20 12a8 8 0 01-14 5.300L4 15M4 20v-5h5"/>',
};
export const ic = (k, s = 24) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || ''}</svg>`;
// 로고: ㄱ·ㄱ·터(네모). 근·거·지의 첫 획
export const mark = (s = 28, a = 'currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 11h29v29" fill="none" stroke="${a}" stroke-width="6.400" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 23.500h16.500V40" fill="none" stroke="${a}" stroke-width="6.400" stroke-linecap="round" stroke-linejoin="round"/><rect x="5.500" y="31.500" width="10.500" height="10.500" rx="3" fill="${a === '#2B0C10' ? '#fff' : 'url(#gr)'}"/></svg>`;
// 굴러가는 숫자. 글자 수가 같으면 자리마다 굴리고, 다르면 새로 짠다
const DG = '<u>0</u><u>1</u><u>2</u><u>3</u><u>4</u><u>5</u><u>6</u><u>7</u><u>8</u><u>9</u>';
export function odo(el, txt) {
  if (!el) return; txt = String(txt); if (el._t === txt) return; const sg = txt.replace(/\d/g, '0'), dg = [...txt].filter(c => c >= '0' && c <= '9'); el._t = txt; el.setAttribute('aria-label', txt);
  if (el._sg !== sg) { const old = el._d || []; el._sg = sg; el.classList.add('odo'); el.setAttribute('role', 'text'); const nd = dg.length; let k = 0; el.innerHTML = '<span aria-hidden="true" style="display:inherit;align-items:inherit">' + [...txt].map(c => c >= '0' && c <= '9' ? `<span class="c"><var>0</var><i style="--d:${old[old.length - (nd - k++)] ?? 0}">${DG}</i></span>` : /[가-힣%]/.test(c) ? `<small>${c}</small>` : `<span>${c}</span>`).join('') + '</span>'; el._i = $$('.c>i', el); el.offsetWidth; }
  el._d = dg; el._i.forEach((e, i) => { e.style.transitionDelay = Math.min(260, (dg.length - 1 - i) * 45) + 'ms'; e.style.setProperty('--d', dg[i]); });
}
// 화면에 들어올 때 한 번만 부른다
export const seen = (el, f, m = .25) => { if (!('IntersectionObserver' in window)) { f(); return; } const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); f(); } }, { threshold: m }); o.observe(el); };

// ---- 토스트, 시트
let tt; export function toast(m) { let e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); }
export function sheet(html, { onClose, tall } = {}) {
  closeSheet(true); const w = document.createElement('div'); w.className = 'sheet-wrap'; w.innerHTML = `<div class="scrim" data-act="closeSheet"></div><div class="sheet${tall ? ' tall' : ''}" role="dialog" aria-modal="true"><button class="grab" data-act="closeSheet" aria-label="닫기"><i></i></button><div class="sheet-in">${html}</div></div>`;
  $('#app').append(w); w._c = onClose; requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('on'))); drag(w); return w;
}
export function closeSheet(now) { const w = $('.sheet-wrap:not([data-off])'); /* 닫히는 중인 판은 세지 않는다. 안 그러면 바로 뒤의 '뒤로'가 먹힌다 */ if (!w) return false; w.dataset.off = 1; w.classList.remove('on'); w._c?.(); if (now === true) w.remove(); else setTimeout(() => w.remove(), 240); return true; }
function drag(w) { const s = $('.sheet', w), h = $('.grab', w); let y0 = null; h.addEventListener('pointerdown', e => { y0 = e.clientY; h.setPointerCapture(e.pointerId); s.style.transition = 'none'; }); h.addEventListener('pointermove', e => { if (y0 != null) s.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; }); h.addEventListener('pointerup', e => { const d = e.clientY - y0; y0 = null; s.style.transition = ''; s.style.transform = ''; if (d > 90) closeSheet(); }); }

// ---- 선 그래프: 손가락으로 훑으면 값이 보인다
let GI = 0;
export function lineChart(el, { series, labels, fmt = wonS, h = 190, refs = [], pad = .08, zero = false, band = null, ticks = 3 }) {
  const W = el.clientWidth || 340, L = 4, R = 6, T = 16, Bm = 25, all = series.flatMap(s => s.v.filter(x => x)).concat(refs.map(r => r.v), band ? band.lo.concat(band.hi).filter(x => x) : []);
  if (!all.length) { el.innerHTML = '<p class="empty">그릴 값이 없어요</p>'; return; }
  let lo = zero ? 0 : Math.min(...all), hi = Math.max(...all); const p = (hi - lo || hi * .1 || 1) * pad; lo -= zero ? 0 : p; hi += p;
  const gid = 'g' + (++GI); const N = labels.length, X = i => L + (W - L - R) * (N < 2 ? .5 : i / (N - 1)), Y = v => T + (h - T - Bm) * (1 - (v - lo) / (hi - lo));
  const path = v => { let d = '', on = false; v.forEach((y, i) => { if (!y) return; d += (on ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(y).toFixed(1); on = true; }); return d; };
  const raw = (hi - lo) / (ticks + .4), mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw), nice = []; for (let y = Math.ceil(lo / st) * st; y <= hi; y += st) if (y > lo + (hi - lo) * .04) nice.push(y);
  const step = Math.max(1, Math.ceil(N / (W < 330 ? 4 : 5))); let s = '';
  for (const y of nice) s += `<path d="M${L} ${Y(y).toFixed(1)}H${W - R}" class="grid"/>`; const yl = nice.map(y => `<text x="${L}" y="${(Y(y) - 6).toFixed(1)}" class="tick y">${esc(fmt(y).replace(/\.0$/, ''))}</text>`).join('');
  if (band) { const a = band.hi.map((y, i) => y ? [X(i), Y(y)] : 0).filter(Boolean), b = band.lo.map((y, i) => y ? [X(i), Y(y)] : 0).filter(Boolean).reverse(); s += `<path d="M${a.concat(b).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z" class="wash"/>`; }
  series.forEach((q, k) => { const d = path(q.v); if (k === 0 && !q.dash) s += `<defs><linearGradient id="${gid}f" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--plum)" stop-opacity=".20"/><stop offset="1" stop-color="var(--plum)" stop-opacity="0"/></linearGradient></defs>`; if (k === 0 && !band && !q.noFill) { const f = q.v.findIndex(x => x), l = q.v.length - 1 - [...q.v].reverse().findIndex(x => x); s += `<path d="${d}L${X(l).toFixed(1)} ${h - Bm}L${X(f).toFixed(1)} ${h - Bm}Z" fill="url(#${gid}f)" class="fa"/>`; } s += k === 0 && !q.dash ? `<path d="${d}" fill="none" stroke="var(--plum)" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round" pathLength="1" class="ln"/>` : `<path d="${d}" fill="none" stroke="${q.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${q.dash ? ' stroke-dasharray="5 5" opacity=".8"' : ''}/>`; });
  for (const r of refs) { const y = Y(r.v); s += `<path d="M${L} ${y.toFixed(1)}H${W - R}" class="ref"/><text x="${r.right ? W - R : L}" y="${(y - 5).toFixed(1)}" class="tick${r.right ? ' end' : ''}">${esc(r.t)}</text>`; }
  series.forEach(q => { const l = q.v.length - 1 - [...q.v].reverse().findIndex(x => x); if (q.v[l] && !q.noDot) s += `<circle cx="${X(l).toFixed(1)}" cy="${Y(q.v[l]).toFixed(1)}" r="5.500" fill="${q === series[0] ? 'var(--plum)' : q.c}" class="ring"/>`; });
  labels.forEach((t, i) => { if (i % step === 0 && N - 1 - i >= step || i === N - 1) s += `<text x="${X(i).toFixed(1)}" y="${h - 5}" class="tick ${i === 0 ? '' : i === N - 1 ? 'end' : 'mid'}">${esc(t)}</text>`; });
  s += yl + `<path class="cross" d=""/>`;
  el.innerHTML = `<svg width="100%" height="${h}" viewBox="0 0 ${W} ${h}">${s}</svg><div class="tip" hidden></div>`;
  const tip = $('.tip', el), cr = $('.cross', el); el.classList.add('chart');
  const mv = e => { const b = el.getBoundingClientRect(), i = Math.max(0, Math.min(N - 1, Math.round((e.clientX - b.left - L) / (b.width - L - R) * (N - 1)))); const rows = series.filter(q => q.v[i]); if (!rows.length && !band?.hi[i]) return; cr.setAttribute('d', `M${X(i)} ${T}V${h - Bm}`); tip.replaceChildren(); const t = document.createElement('small'); t.textContent = labels[i]; tip.append(t); for (const q of rows) { const r = document.createElement('div'); const b1 = document.createElement('i'); b1.style.background = q === series[0] && !q.dash ? 'var(--c3)' : q.c; const v = document.createElement('b'); v.textContent = fmt(q.v[i]); r.append(b1, v); if (series.length > 1) r.append(' ' + q.n); tip.append(r); } tip.hidden = false; const w = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(b.width - w, X(i) * b.width / W - w / 2)) + 'px'; };
  const off = () => { tip.hidden = true; cr.setAttribute('d', ''); };
  el.onpointerdown = el.onpointermove = mv; el.onpointerleave = off; el.onpointercancel = off;
}
export const spark = (v, w = 72, h = 26, c = 'var(--nok)') => { const a = v.filter(x => x), lo = Math.min(...a), hi = Math.max(...a), X = i => 2 + (w - 6) * i / (v.length - 1), Y = y => 3 + (h - 6) * (1 - (y - lo) / (hi - lo || 1)); let d = '', on = 0; v.forEach((y, i) => { if (!y) return; d += (on ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(y).toFixed(1); on = 1; }); return `<svg width="${w}" height="${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="${c}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(v.length - 1).toFixed(1)}" cy="${Y(v[v.length - 1]).toFixed(1)}" r="3" fill="${c}"/></svg>`; };

// ---- 네모 지도(트리맵)
export function treemap(items, W, H) {
  const out = [], tot = items.reduce((a, b) => a + b.w, 0), it = items.slice().sort((a, b) => b.w - a.w).map(o => ({ ...o, a: o.w / tot * W * H })); let x = 0, y = 0, w = W, h = H, i = 0;
  const worst = (r, s, L) => { let mx = 0, mn = 1e9; for (const o of r) { mx = Math.max(mx, o.a); mn = Math.min(mn, o.a); } return Math.max(L * L * mx / (s * s), s * s / (L * L * mn)); };
  while (i < it.length) { const L = Math.min(w, h); let r = [it[i]], s = it[i].a; i++; while (i < it.length && worst(r.concat(it[i]), s + it[i].a, L) <= worst(r, s, L)) { r.push(it[i]); s += it[i].a; i++; } const t = s / L; let p = 0; for (const o of r) { const q = o.a / t; if (w >= h) out.push({ ...o, x, y: y + p, W: t, H: q }); else out.push({ ...o, x: x + p, y, W: q, H: t }); p += q; } if (w >= h) { x += t; w -= t; } else { y += t; h -= t; } }
  return out;
}
const MIX = typeof CSS !== 'undefined' && CSS.supports?.('color', 'color-mix(in oklab, red, blue)');
export const heat = (v, m = .06) => { const k = Math.min(1, Math.abs(v) / m); if (!MIX) return { bg: k > .42 ? `var(${v > 0 ? '--up' : '--dn'})` : 'var(--flat)', w: k > .42 }; return { bg: `color-mix(in oklab, var(${v > 0 ? '--up' : '--dn'}) ${Math.round(k * 88 + (k ? 6 : 0))}%, var(--flat))`, w: k > .42 }; };

// ---- 입력 부품
export const field = (id, label, val = '', o = {}) => `<label class="field" for="${id}"><span>${label}</span><div><input id="${id}" name="${id}" inputmode="${o.mode || 'decimal'}" type="${o.type || 'text'}" value="${esc(typeof val === 'number' && val >= 1000 && !/년|동/.test(o.unit || '') ? val.toLocaleString() : val)}" placeholder="${esc(o.ph || '')}" autocomplete="off"${o.attr || ''}>${o.unit ? `<em>${o.unit}</em>` : ''}</div>${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
const same = (a, b) => String(a) === String(b ?? '');
export const seg = (id, opts, v) => `<div class="seg${opts.some(([k]) => same(k, v)) ? '' : ' none'}" role="radiogroup" id="${id}" style="--n:${opts.length};--i:${Math.max(0, opts.findIndex(([k]) => same(k, v)))}">${opts.map(([k, t]) => `<button role="radio" aria-checked="${same(k, v)}" data-seg="${id}" data-v="${k}">${t}</button>`).join('')}</div>`;
export const toggle = (id, t, on, hint = '') => `<button class="tog" role="switch" aria-checked="${!!on}" data-tog="${id}"><span>${t}${hint ? `<small>${hint}</small>` : ''}</span><i></i></button>`;
export const num = id => { const e = document.getElementById(id); return e ? parseFloat(String(e.value).replace(/,/g, '')) || 0 : 0; };
export const kv = (k, v, c = '') => `<div class="kv ${c}"><span>${k}</span><b>${v}</b></div>`;
// 화면마다 같은 이름의 입력칸이 있을 수 있어 그 화면 안에서만 읽는다
export const inp = (el, id) => {
  const e = $('#' + id, el); if (!e) return 0; const s = String(e.value).replace(/,/g, ''), q = e.nextElementSibling, u = q?.tagName === 'EM' ? q.textContent : '', big = u === '억', m = /(\d+(?:\.\d+)?)\s*억\s*(?:(\d+(?:\.\d+)?)\s*(천)?)?/.exec(s), k = /(\d+(?:\.\d+)?)\s*천/.exec(s);
  if (m && (big || /만/.test(u))) { const b = m[2] ? +m[2] * (m[3] || +m[2] < 10 ? 1000 : 1) : 0, w = +m[1] * 1e4 + b; return big ? w / 1e4 : w; } if (k && (big || /만/.test(u))) return big ? +k[1] / 10 : +k[1] * 1000;
  const v = parseFloat(s) || 0; return big && v >= 1000 ? v / 1e4 : u && u !== '%' ? Math.max(0, v) : v; // 억 칸에 1000 이 넘는 수를 적었으면 만원으로 적은 것이다
};
export const segv = (el, id) => $(`#${id} [aria-checked=true]`, el)?.dataset.v; export const togv = (el, id) => $(`[data-tog=${id}]`, el)?.getAttribute('aria-checked') === 'true';
export const eokF = (id, label, v = 0, o = {}) => field(id, label, v ? String(+(v / 10000).toFixed(4)) : '', { unit: '억', ph: '0', ...o }); // v: 만원
export const kvs = L => L.filter(Boolean).map(x => `<div class="kv ${x[2] || ''}"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('');
const NI = { '나란히 비교': 'cmp', '임장 코스': 'route', '매물 판독기': 'read', '살 수 있는 집값': 'loan', '살 때 드는 돈': 'cost', '복비 깎기': 'fee', '등기부 판독': 'deed', '임장 노트': 'note', '구해요 카드': 'want', '언제 팔까': 'sell', '갈아타기': 'swap', '전세 안전': 'safe', '경매 입찰가': 'auction', '청약 가점': 'sub', '금리가 오르면': 'rate', '단지 줄 세우기': 'quant', '내 집 등록': 'home', '알림': 'bell', '이야기 게시판': 'globe' };
export const nhead = (t, r = '') => `<header class="top nav"><button class="ib" data-act="back" aria-label="뒤로">${ic('back')}</button>${NI[t] ? `<img class="i3" src="img/${NI[t]}.webp" alt="" width="30" height="30">` : ''}<h1>${t}</h1>${r}</header>`;
// 화면 안에서만 움직인다. scrollIntoView 는 바깥 틀까지 밀어 올려 머리글이 잘린다
export const goTo = (pg, e, top = 64) => { if (e) pg.scrollTo({ top: Math.max(0, e.getBoundingClientRect().top - pg.getBoundingClientRect().top + pg.scrollTop - top), behavior: 'smooth' }); };
export const midX = (e, smooth) => { const p = e?.parentElement; if (p) p.scrollTo({ left: e.offsetLeft - p.offsetLeft - (p.clientWidth - e.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' }); };

// 보내기 좋은 그림 한 장. 캔버스에 직접 그린다
import { DB, gOf, conf, CONF } from './data.js';
import { won, wonS, pct, n, sheet, size, near, off, wonR } from './ui.js';
import './art.js';
import { photo } from './screens/mapview.js';
const FN = '"Wanted Sans","Apple SD Gothic Neo",sans-serif', W = 1080, H = 1440;
const G = (g, x0, y0, x1, y1, L) => { const q = g.createLinearGradient(x0, y0, x1, y1); L.forEach(([a, c]) => q.addColorStop(a, c)); return q; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const tx = (g, s, x, y, z, w = 700, c = '#0E1C38', a = 'left', mw) => { g.font = `${w} ${z}px ${FN}`; g.letterSpacing = -z * .05 + 'px'; g.fillStyle = c; g.textAlign = a; if (mw) while (g.measureText(s).width > mw && z > 20) { z -= 2; g.font = `${w} ${z}px ${FN}`; g.letterSpacing = -z * .05 + 'px'; } g.fillText(s, x, y); return g.measureText(s).width; };
const logo = (g, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = '#0E1C38'; g.lineWidth = 6.4; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D('M8 11h29v29')); g.stroke(new Path2D('M8 23.5h16.5V40')); g.fillStyle = G(g, 5, 0, 16, 0, [[0, '#FF5C4B'], [1, '#FFC566']]); rr(g, 5.5, 31.5, 10.5, 10.5, 3); g.fill(); g.restore(); };
function city(g, seed, k, hues) { let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let L = 0; L < 3; L++) { let x = -40; while (x < W + 40) { const w = 70 + r() * 90, h = (150 + r() * 330) * (.55 + L * .28) * k, y = H - h + (2 - L) * -60; g.fillStyle = hues[L]; g.fillRect(x, y, w, h + 400); if (L) for (let a = x + 12; a < x + w - 14; a += 21) for (let b = y + 16; b < H; b += 27) if (r() < .34) { g.fillStyle = ['#7E9DBE', '#93AECB', '#A9C0D8'][Math.floor(r() * 3)]; g.globalAlpha = .35 + r() * .6; g.fillRect(a, b, 10, 14); g.globalAlpha = 1; } x += w + 6 + r() * 18; } } }
export function card(kind, F) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.textBaseline = 'alphabetic';
  g.fillStyle = G(g, 0, 0, 0, H, [[0, '#5AA5E6'], [.5, '#A6D0F3'], [1, '#EAF3FA']]); g.fillRect(0, 0, W, H); const s = g.createRadialGradient(760, 1010, 0, 760, 1010, 640); s.addColorStop(0, 'rgba(255,255,255,.55)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H);
  // 매물 화면에서 만들면 그때 보고 있던 실제 동네 그림을 아래에 깐다
  const ph = kind === 'recap' ? null : photo(); if (ph) { const k = W / ph.width, hh = ph.height * k, t = document.createElement('canvas'); t.width = W; t.height = hh; const q = t.getContext('2d'); q.drawImage(ph, 0, 0, W, hh); q.globalCompositeOperation = 'destination-in'; const m = q.createLinearGradient(0, 0, 0, hh); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.42, 'rgba(0,0,0,1)'); q.fillStyle = m; q.fillRect(0, 0, W, hh); g.drawImage(t, 0, H - hh * .93); } else city(g, kind === 'recap' ? 77 : F.c.i + 7, kind === 'recap' ? .62 : 1, ['rgba(255,255,255,.5)', '#D6E2EE', '#F3F6FA']); g.fillStyle = G(g, 0, H - 260, 0, H, [[0, 'rgba(240,246,251,0)'], [.55, 'rgba(240,246,251,.92)'], [1, 'rgba(240,246,251,1)']]); g.fillRect(0, H - 260, W, 260);
  if (kind === 'recap') {
    tx(g, String(F.Y), 72, 206, 150, 950); tx(g, '집값 결산', 72, 316, 96, 900); const R = [['서울', pct(F.sy)], ['경기', pct(F.ky)], ['인천', pct(F.iy)]]; R.forEach(([a, b], i) => { const x = 72 + i * 318; rr(g, x, 374, 300, 176, 40); g.fillStyle = 'rgba(255,255,255,.72)'; g.fill(); tx(g, a, x + 32, 432, 36, 640, '#33496E'); tx(g, b, x + 32, 512, 62, 900, '#0E1C38', 'left', 240); });
    const L = [['가장 많이 오른 곳', F.up.s, pct(F.up.y1)], ['가장 약했던 곳', F.dn.s, pct(F.dn.y1)], ['가장 많이 팔린 단지', F.hot.n, n(F.hot.n12) + '건'], F.top && ['가장 비싼 거래', DB.C[F.top.c].n, wonS(F.top.pk)]].filter(Boolean); rr(g, 72, 580, W - 144, 96 + L.length * 106, 48); g.fillStyle = 'rgba(255,255,255,.72)'; g.fill(); L.forEach(([a, b, c], i) => { const y = 660 + i * 106; tx(g, a, 116, y, 31, 600, '#33496E'); const w = 0; tx(g, b, 116, y + 50, 45, 830, '#0E1C38', 'left', 560); tx(g, c, W - 116, y + 40, 52, 900, '#C7360F', 'right'); });
    tx(g, `매매 ${n(F.cnt)}건, 국토교통부 실거래 ${DB.v.replace(/-/g, '.')} 신고분`, 72, H - 58, 28, 560, '#2B4068');
  } else if (kind === 'now') { // 지금 급매 한 장
    const o = F.o; tx(g, `${o.g} ${o.d}`, 72, 180, 40, 640, '#33496E'); tx(g, o.n, 72, 268, 84, 920, '#0E1C38', 'left', W - 144); tx(g, `${size(o.a, o.k === 'z' ? o.ty : '')}${o.f ? `, ${o.f}층` : ''}${o.k !== 'z' && o.by ? `, ${o.by}년` : ''}`, 72, 330, 38, 580, '#33496E', 'left', W - 144);
    tx(g, o.k === 'a' ? '경매 시작가' : o.k === 'z' ? '줍줍 분양가' : '매물 값', 72, 440, 40, 640, '#33496E'); tx(g, won(o.pr), 72, 570, 140, 950, '#0E1C38', 'left', W - 144); rr(g, 72, 612, W - 144, 118, 44); g.fillStyle = G(g, 72, 0, W - 72, 0, [[0, '#FF5C4B'], [.55, '#FF8F4C'], [1, '#FFC566']]); g.fill(); tx(g, o.gap > 0 ? `${o.bt}보다 ${near(o.gap)} 싸요 (${off(o.r)})` : `${o.bt}보다 ${near(o.gap)} 비싸요`, W / 2, 688, 50, 900, '#2B0C10', 'center', W - 220);
    const R = [[o.bt === '최근 실거래' ? '최근 실거래' : '주변 시세', won(o.base)], [o.k === 'z' ? '청약' : o.k === 'a' ? '입찰' : '담은 날', o.dt ? `${+o.dt.replace(/-/g, '').slice(4, 6)}/${+o.dt.replace(/-/g, '').slice(6, 8)}` : '–'], [o.e ? '예상 낙찰가' : '이 층 시세', o.e ? wonR(o.e[1]) : o.est ? won(o.est) : '–']]; R.forEach(([p, q], i) => { const x = 72 + i * 318; rr(g, x, 760, 300, 150, 40); g.fillStyle = 'rgba(255,255,255,.72)'; g.fill(); tx(g, p, x + 32, 814, 32, 620, '#33496E'); tx(g, q, x + 32, 884, 54, 900, '#0E1C38', 'left', 240); });
    tx(g, `${o.k === 'a' ? '법원경매정보' : o.k === 'z' ? '청약홈' : '내가 담은 글'}, 국토교통부 실거래 ${DB.v.replace(/-/g, '.')} 자료`, 72, H - 58, 28, 560, '#2B4068', 'left', W - 290);
  } else {
    const { c, t, f, v } = F, a = gOf(c); tx(g, `${a.n}`, 72, 190, 40, 640, '#33496E'); tx(g, c.n, 72, 282, 92, 920, '#0E1C38', 'left', W - 144); tx(g, `${size(t.a)}${f ? `, ${f}층` : ''}${c.by ? `, ${c.by}년` : ''}${c.hh ? `, ${n(c.hh)}세대` : ''}`, 72, 346, 38, 580, '#33496E', 'left', W - 144);
    tx(g, '시세', 72, 476, 40, 640, '#33496E'); tx(g, won(v), 72, 600, 132, 950, '#0E1C38', 'left', W - 144); const R = [['1년 거래', t.n12 + '건'], ['석 달 지역', pct(a.m3)], ['전세가율', t.jr ? Math.round(t.jr * 100) + '%' : '–']]; R.forEach(([p, q], i) => { const x = 72 + i * 318; rr(g, x, 654, 300, 164, 40); g.fillStyle = 'rgba(255,255,255,.72)'; g.fill(); tx(g, p, x + 32, 710, 34, 620, '#33496E'); tx(g, q, x + 32, 784, 56, 900, '#0E1C38', 'left', 240); });
    tx(g, `믿음 정도 ${CONF[conf(t)]}, 국토교통부 실거래 ${DB.v.replace(/-/g, '.')} 신고분으로 계산`, 72, H - 58, 28, 560, '#2B4068', 'left', W - 290);
  }
  logo(g, W - 236, H - 112, 1.5); tx(g, '근거지', W - 60, H - 62, 46, 920, '#0E1C38', 'right'); return cv;
}
export async function shareImage(cv, name) {
  const url = cv.toDataURL('image/jpeg', .92); if (window.GG?.shareImage) { window.GG.shareImage(url.slice(23), name); return; }
  try { if (matchMedia('(pointer:coarse)').matches && navigator.canShare) { const f = new File([Uint8Array.from(atob(url.slice(23)), c => c.charCodeAt(0))], name.replace(/\s/g, '_') + '.jpg', { type: 'image/jpeg' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return; } } } catch (e) { if (e?.name === 'AbortError') return; }
  sheet(`<h2>${name}</h2><p class="sub sm" style="margin:4px 0 12px">그림을 길게 누르거나 오른쪽 단추로 눌러 저장하세요</p><img src="${url}" alt="${name}" style="width:100%;border-radius:24px;display:block">`);
}

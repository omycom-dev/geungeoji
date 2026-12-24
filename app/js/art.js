// 단지마다 다른 그림. 세대수, 층수, 지은 해가 모양을 정한다. 사진이 아니라 직접 그린 그림이다
import './data.js';
const SKY = [['#5FA8E6', '#A9D3F4', '#EAF4FB'], ['#4F97DC', '#9CC9EF', '#E4F0F9'], ['#74B4E8', '#BFE0F6', '#F3F7F5'], ['#5C9EDD', '#B6D6F0', '#F7EEDF'], ['#69AEE9', '#B9DDF6', '#F0F6FA'], ['#4B8FD4', '#93C0EA', '#DDEBF7']];
const seed = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
// 창문 무늬는 문서에 한 번만 두고 모두 같이 쓴다
export function defs() {
  const r = seed('창'), W = ['#7E9DBE', '#93AECB', '#A9C0D8', '#6D8BAC']; let s = '';
  for (let k = 0; k < 4; k++) { let w = ''; for (let y = 0; y < 7; y++) for (let x = 0; x < 6; x++) { const on = r() < .36 + k * .04; w += `<rect x="${x * 7 + 1.6}" y="${y * 8.5 + 2}" width="4" height="4.6" rx=".7" fill="${on ? W[Math.floor(r() * 4)] : '#5C7A9B'}" opacity="${on ? (.62 + r() * .38).toFixed(2) : .38}"/>`; } s += `<pattern id="wn${k}" width="42" height="59.5" patternUnits="userSpaceOnUse">${w}</pattern>`; }
  s += SKY.map((c, i) => `<linearGradient id="sk${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".56" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`).join('');
  s += '<linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3F3EF"/><stop offset="1" stop-color="#D5DBE1"/></linearGradient><linearGradient id="fg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E9E8E2"/></linearGradient><linearGradient id="sd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B4C0CE"/><stop offset="1" stop-color="#93A2B4"/></linearGradient><linearGradient id="gr" x1="0" x2="1"><stop offset="0" stop-color="#FF5C4B"/><stop offset=".55" stop-color="#FF8F4C"/><stop offset="1" stop-color="#FFC566"/></linearGradient><radialGradient id="gl"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>';
  const e = document.createElement('div'); e.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${s}</defs></svg>`; document.body.prepend(e.firstChild);
}
export function art(c, w = 320, h = 190, o = {}) {
  const r = seed(c.n + c.jb), top = o.top || c.top || 15, hh = c.hh || 200, by = c.by || 2000, sk = Math.floor(r() * 6), nw = by >= 2008, small = w < 90, n = small ? 3 : Math.max(3, Math.min(8, Math.round(2.4 + Math.sqrt(hh) / 11))), base = h * (small ? 1.02 : .97), H = Math.min(h * (small ? .74 : .78), h * (.24 + Math.min(top, 50) / 50 * .56) + (small ? 6 : 0));
  let s = `<rect width="${w}" height="${h}" fill="url(#sk${sk})"/>`; const mx = w * (.16 + r() * .68), my = h * (.16 + r() * .16);
  if (o.calm) r(); else s += r() < .5 ? `<circle cx="${mx}" cy="${my}" r="${h * .32}" fill="url(#gl)" opacity=".5"/><circle cx="${mx}" cy="${my}" r="${h * .062}" fill="#FFFBEF"/>` : `<circle cx="${mx}" cy="${h * .74}" r="${h * .72}" fill="url(#gl)" opacity=".62"/>`;
  if (!small) for (let i = 0; i < 5; i++) { const x = r() * w, y = h * (.08 + r() * .3), z = w * (.05 + r() * .08); s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${z.toFixed(1)}" ry="${(z * .16).toFixed(1)}" fill="#fff" opacity="${(.45 + r() * .4).toFixed(2)}"/>`; }
  { let d = `M0 ${h}`, x = 0; while (x <= w + 20) { d += `L${x.toFixed(0)} ${(h * (.60 + r() * .10)).toFixed(0)}`; x += 20 + r() * 26; } s += `<path d="${d}V${h}Z" fill="#6FA27C" opacity=".62"/>`; }
  const B = [], span = w * (small ? .92 : 1.04), bw = span / n; for (let i = 0; i < n; i++) B.push({ x: (w - span) / 2 + bw * i + bw * .08, w: bw * (.66 + r() * .16), h: H * (nw ? .66 + r() * .34 : .88 + r() * .12), z: r() }); B[Math.floor(n / 2)].h = H; B[Math.floor(n / 2)].z = 2; B.sort((a, b) => a.z - b.z);
  let hit = ''; B.forEach((b, i) => {
    const y = base - b.h, d = b.w * .2, k = Math.floor(r() * 4), f = b.z === 2; const tx = b.x, ox = (tx % 42).toFixed(1), oy = (y % 59.5 + 3).toFixed(1);
    s += `<path d="M${tx + b.w} ${y}l${d} ${-d * .55}V${base}H${tx + b.w}z" fill="url(#sd)"/><path d="M${tx} ${y}l${d} ${-d * .55}h${b.w}l${-d} ${d * .55}z" fill="#CFD6DD"/><rect x="${tx}" y="${y}" width="${b.w}" height="${b.h}" fill="url(#${f ? 'fg2' : 'fg'})"/><g transform="translate(${ox} ${oy})"><rect x="${tx - ox}" y="${y - oy}" width="${b.w}" height="${b.h}" fill="url(#wn${k})"/></g>`;
    if (nw) s += `<rect x="${tx}" y="${y}" width="${b.w}" height="${small ? 1.6 : 2.4}" fill="#4B79AE" opacity=".85"/>`; else if (!small) s += `<rect x="${tx + b.w * .3}" y="${y - 7}" width="${b.w * .3}" height="7" fill="#BCC5CF"/>`;
    if (f && o.floor) { const fy = base - b.h * Math.min(.97, (o.floor - .5) / top) - 3; hit = `<ellipse cx="${tx + b.w / 2}" cy="${fy + 3}" rx="${b.w * 1.15}" ry="${h * .13}" fill="url(#gl)"/><rect x="${tx - 2}" y="${fy}" width="${b.w + 4}" height="7" rx="2.500" fill="url(#gr)"/><rect x="${tx - 2}" y="${fy}" width="${b.w + 4}" height="2.400" rx="1.200" fill="#FFF1CF"/>`; }
  });
  s += hit; if (!small) { let d = `M0 ${h}`; for (let x = 0; x <= w; x += 9) d += `Q${x + 4.5} ${(h * .93 - r() * h * .06).toFixed(1)} ${x + 9} ${(h * .955).toFixed(1)}`; s += `<path d="${d}V${h}Z" fill="#4E8A55" opacity=".96"/>`; }
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice" ${small ? `width="${w}" height="${h}"` : ''} aria-hidden="true">${s}</svg>`;
}
export const thumb = () => ''; // 목록에는 그림을 넣지 않는다. 글이 먼저 보이게
export const i3 = (k, cl = 'i3') => `<img class="${cl}" src="img/${k}.webp" alt="" width="46" height="46" decoding="async">`;

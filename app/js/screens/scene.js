// 그림이 화면을 가득 채우는 세 가지 보기: 해 드는 시간, 창밖, 역까지 걷는 길. 모두 실제 건물 모양과 땅 높이로 셈한다
import { DB } from '../data.js';
import { $, $$, esc, ic, n, seg, midX } from '../ui.js';
import { keyOf } from '../store.js';
import { sunAt, SOL } from '../paint.js';
import { SKY, fnv } from '../land.js';
import { eng, sky, isWide, isDead, hasNet, placeOf, tiles } from './mapview.js';
import { inflate } from '../tile.js';

const deg = 180 / Math.PI, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const OX = () => isWide() ? 480 / innerWidth : 0;
function shell(el, c, title, body) {
  el.classList.add('clear', 'sc'); el._stage = 'full'; el.innerHTML = `<header class="top nav sct"><button class="ib" data-act="back" aria-label="뒤로">${ic('back')}</button><div><b>${title}</b><small>${esc(c.n)}</small></div></header><div class="tags" id="tg"></div><section class="scp">${body}</section>`;
  el._dead = () => { $('.scp', el).innerHTML = `<p class="empty"><b>이 기기에서는 3D 그림을 그릴 수 없어요</b>단지 화면의 표로 확인해 주세요.</p>`; };
  if (isDead()) el._dead(); return !isDead();
}
// 둘레 건물을 다 받은 다음에만 셈한다. 덜 받은 채로 '트였다', '해가 든다'고 말하지 않게
const when = (R, el, id, gone, cb, bad = null, k = 0) => R.arrive(full => { if (gone()) return; if (full) cb(); else if (hasNet() && k < 5) when(R, el, id, gone, cb, bad, k + 1); else if (bad) bad(); else lost(el, id); }, hasNet() ? 6000 : 300);
// 인터넷이 끊겨 건물을 못 받았을 때
const lost = (el, id, what = '건물을') => { $(id, el).innerHTML = `<p class="empty"><b>${hasNet() ? '' : '인터넷이 끊겨 '}${what} 받지 못했어요</b>연결을 확인하고 다시 눌러 주세요.</p><button class="btn soft" id="rty">다시 받기</button>`; $('#rty', el).onclick = () => { $(id, el).innerHTML = id === '#wk' ? '<p class="empty"><b>길을 찾고 있어요</b></p>' : wait; eng()?.index(); el._scene(); }; };
const pad = el => Math.min(.5, ($('.scp', el).offsetHeight + 10) / innerHeight * .9); // 아래 판이 가린 만큼 그림을 올린다
// 건물의 앞면: 길쭉한 동은 긴 면 가운데 남쪽에 가까운 쪽, 탑 모양 동은 남쪽을 가장 넓게 보는 면. n 바깥쪽, m 가운데, len 길이(칸)
export function front(b, back) {
  const N = b.X.length, E = []; let a2 = 0; for (let i = 0; i < N; i++) { const j = (i + 1) % N; a2 += b.X[i] * b.Y[j] - b.X[j] * b.Y[i]; } const sg = a2 > 0 ? 1 : -1;
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, dx = b.X[j] - b.X[i], dy = b.Y[j] - b.Y[i], L = Math.hypot(dx, dy); if (L < .4) continue; E.push({ n: [sg * dy / L, -sg * dx / L], m: [(b.X[i] + b.X[j]) / 2, (b.Y[i] + b.Y[j]) / 2], len: L, u: [dx / L, dy / L] }); }
  if (!E.length) return { n: [0, -1], m: [b.x, b.y], len: 1 }; const u = E.slice().sort((p, q) => q.len - p.len)[0].u, P = b.X.map((x, i) => [(x - b.x) * u[0] + (b.Y[i] - b.y) * u[1], -(x - b.x) * u[1] + (b.Y[i] - b.y) * u[0]]), W = k => Math.max(...P.map(p => p[k])) - Math.min(...P.map(p => p[k])), long = W(0) / Math.max(.1, W(1)); let t;
  if (long >= 2 || long <= .5) { const v = long >= 2 ? [-u[1], u[0]] : u; let so = -v[1]; if (Math.abs(so) < .12) so = v[0]; t = so >= 0 ? v : [-v[0], -v[1]]; if (back) t = [-t[0], -t[1]]; } else t = [0, back ? 1 : -1];
  return E.map(e => ({ ...e, s: e.len * Math.max(.01, e.n[0] * t[0] + e.n[1] * t[1]) ** 3 })).sort((p, q) => q.s - p.s)[0];
}
const DIR = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'], dirOf = v => DIR[Math.round((Math.atan2(v[0], v[1]) * deg + 360) % 360 / 45) % 8];
// 그 날 그 시각의 빛으로 도시를 비춘다
export function lightAt(R, m, d, h) { const s = sunAt(m, d, h), a = Math.max(0, s.el), k = sm(3, 26, a), G = SKY.gold, Y = SKY.day, mix = (p, q1) => Array.isArray(p) ? p.map((v, i) => v + (q1[i] - v) * k) : p + (q1 - p) * k, E = {}; for (const x of ['sun', 'amb', 'gnd', 'top', 'mid', 'hz', 'cl', 'gr', 'fog', 'tn', 'nt']) E[x] = mix(G[x], Y[x]); if (s.el < 3) { const z = sm(-3, 3, s.el); E.sun = E.sun.map(v => v * z); E.nt = 1 - z; } E.l = s.el > 1 ? s.l : [s.l[0], s.l[1], .04]; Object.assign(R.env, E, { paint: 0, line: 0, rail: 0, pin: 0 }); R.shv = 0; R.stale(); R.dirty = true; return s; }
const flats = c => { const R = eng(), had = new Set(); return R.of(c.i).filter(b => b.ty === 0 && b.f >= 3).sort((a, b) => b.f * b.X.length - a.f * a.X.length).filter(b => !b.num || !had.has(b.num) && had.add(b.num)); }; // 한 동이 여러 덩어리면 가장 큰 것만
const labs = (el, L) => { const T = $('#tg', el); T.innerHTML = L.map(x => `<span class="${x.c || ''}" style="visibility:hidden">${x.h}</span>`).join(''); [...T.children].forEach((e, i) => { L[i].e = e; L[i].w = e.offsetWidth; L[i].t = e.offsetHeight; }); el._L = L; const R = eng(); if (R) R.dirty = true; }; // 자리를 잡기 전에는 감춰 둔다
const place = (el, R) => { const U = []; for (const x of el._L || []) { const p = R.project(x.p[0], x.p[1], x.p[2]), r = p && [p[0] - x.w / 2, p[1] - x.t - 8, p[0] + x.w / 2, p[1] - 4], ok = r && r[1] > 64 && !U.some(u => r[0] < u[2] + 3 && r[2] > u[0] - 3 && r[1] < u[3] + 2 && r[3] > u[1] - 2); x.e.style.visibility = ok ? '' : 'hidden'; if (ok) { U.push(r); x.e.style.transform = `translate(${r[0].toFixed(1)}px,${r[1].toFixed(1)}px)`; } } }; // 겹치면 뒤의 것을 감춘다
const wait = '<p class="empty" id="wt"><b>둘레 건물을 세우고 있어요</b>처음 여는 동네는 몇 초 걸려요.</p>';

// ---------------------------------------------------------------- 해 드는 시간
export function sun(el, arg) {
  const c = DB.C[+arg]; if (!c) return; const now = new Date(), D0 = { now: [now.getMonth() + 1, now.getDate(), '오늘'], ...SOL }; let day = 'win', h = 12.5, play = 0, gone = false, ok = false, B = [], res = null;
  if (!shell(el, c, '해 드는 시간', `${seg('sd', [['now', '오늘'], ['win', '동지'], ['eq', '춘분'], ['sum', '하지']], day)}<div class="snr"><button class="play" id="sp" aria-label="하루 돌려 보기">${ic('playf', 22)}</button><div style="flex:1;min-width:0"><b id="st1"></b><input type="range" id="sr" min="0" max="78" value="33" aria-label="시각"></div></div><div id="so">${wait}</div>`)) return;
  const R0 = () => eng(), tm = v => { const m = Math.round(v * 60), H = Math.floor(m / 60), M = m % 60; return `${H < 12 ? '오전' : '오후'} ${H % 12 || 12}시${M ? ` ${M}분` : ''}`; };
  const light = () => { const R = R0(); if (!R || gone) return; const d = D0[day], s = lightAt(R, d[0], d[1], h); $('#st1', el).innerHTML = `${tm(h)} <small>${s.el > 0 ? `해 높이 ${Math.round(s.el)}도, ${dirOf([Math.sin(s.az / deg), Math.cos(s.az / deg)])}쪽` : '해가 졌어요'}</small>`; const r = $('#sr', el); r.value = Math.round((h - 6.5) * 6); r.style.setProperty('--p', r.value / 78 * 100 + '%'); };
  // 동마다, 층마다 8시부터 16시까지 20분 간격으로 앞면 가운데에서 해가 보이는지 센다
  const calc = async () => {
    const R = R0(), F = B.slice(0, 36), d = D0[day], T = []; if (!R) return; if (!F.length) { $('#so', el).innerHTML = `<p class="note" style="margin-top:12px">이 단지는 건물 모양 자료가 없어 층마다 셈하지 못했어요. 위에서 시각을 밀어 둘레 그림자를 볼 수 있어요.</p>`; return; }
    for (let t = 8; t < 16; t += 1 / 3) { const s = sunAt(d[0], d[1], t + 1 / 6); if (s.el > 2) T.push(s.l); } const L = R.near(R.pos[c.i * 2], R.pos[c.i * 2 + 1], 110), id = calc.id = (calc.id || 0) + 1; res = []; let t0 = performance.now();
    for (const b of F) { const f = front(b), fh = b.h / b.f, r = [.12, .5, .92].map(k => { const fl = Math.max(1, Math.round(b.f * k)), e = [f.m[0] + f.n[0] * .12, f.m[1] + f.n[1] * .12, b.z * R.ex + (fl - .4) * fh]; let s = 0; for (const l of T) { if (l[0] * f.n[0] + l[1] * f.n[1] <= .03) continue; if (R.cast(e, l, L)) continue; let g = 1; for (let q = 6; q < 260; q *= 1.5) if (R.zAt(e[0] + l[0] * q, e[1] + l[1] * q) > e[2] + l[2] * q) { g = 0; break; } s += g; } return [fl, s / 3]; }); res.push({ b, f, r }); if (performance.now() - t0 > 24) { await new Promise(z => requestAnimationFrame(z)); if (gone || calc.id !== id) return; t0 = performance.now(); } }
    show();
  };
  const hr = v => v < .3 ? '거의 없음' : `${v >= 9.9 ? Math.round(v) : v.toFixed(1).replace('.0', '')}시간`, show = () => {
    const med = k => { const a = res.map(x => x.r[k][1]).sort((p, q) => p - q); return a[a.length >> 1]; }, O = res.slice().sort((p, q) => q.r[0][1] - p.r[0][1]), nm = x => x.b.num ? `${x.b.num}동` : `${dirOf([x.b.x - eng().pos[c.i * 2], x.b.y - eng().pos[c.i * 2 + 1]])}쪽 동`, hi = O[0], lo = O[O.length - 1];
    $('#so', el).innerHTML = `<div class="tri" style="margin-top:12px"><div><small>낮은 층</small><b>${hr(med(0))}</b></div><div><small>가운데 층</small><b>${hr(med(1))}</b></div><div><small>높은 층</small><b>${hr(med(2))}</b></div></div>${O.length > 1 && hi.r[0][1] - lo.r[0][1] > .6 ? `<p class="sayx" style="margin-top:12px;padding-top:12px">낮은 층은 동마다 달라요. <b>${nm(hi)}</b>이 ${hr(hi.r[0][1])}으로 가장 길고, <b>${nm(lo)}</b>은 ${lo.r[0][1] < .3 ? '거의 들지 않아요' : hr(lo.r[0][1]) + '이에요'}.</p>` : ''}<p class="note">${D0[day][2]} 오전 8시부터 오후 4시 사이, 남쪽을 보는 면 가운데에 해가 바로 드는 시간이에요. 건물 모양과 층수로 셈한 어림이라 나무, 베란다, 새로 지은 건물은 빠질 수 있어요.</p>`;
    labs(el, [O[0], O[O.length - 1], ...O.slice(1, -1).sort((p, q) => q.b.f * q.b.X.length - p.b.f * p.b.X.length)].filter((x, i, A) => A.indexOf(x) === i).slice(0, 16).map(x => ({ p: [x.b.x, x.b.y, x.b.z * eng().ex + x.b.h + .4], h: `${x.b.num ? `${x.b.num}동 ` : ''}<b>${x.r[1][1] < .3 ? '0' : x.r[1][1].toFixed(1).replace('.0', '')}시간</b>`, c: x.r[1][1] >= 4 ? 'hi' : x.r[1][1] < 2 ? 'lo' : '' }))); eng().dirty = true;
  };
  el._scene = () => { const R = R0(); if (!R) return; const r1 = placeOf(c, c); R.choose(c.i); R.hold = false; const go = () => { if (gone) return; const p = placeOf(c, c); ok = true; B = flats(c); let r = 8; for (const b of B) r = Math.max(r, Math.hypot(b.x - p.x, b.y - p.y)); R.to({ x: p.x, y: p.y, d: Math.max(70, Math.min(230, r * 5 + 26)), pitch: .98, yaw: -.25, ox: OX(), oy: isWide() ? 0 : pad(el) }, 900, { end: () => { light(); calc(); } }); }; Object.assign(R.cam, { x: r1.x, y: r1.y, d: Math.min(R.cam.d, 260), ox: OX() }); R.tzs = 0; light(); when(R, el, '#so', () => gone, go); };
  el._frame = R => place(el, R); el._off = () => { gone = true; clearInterval(play); const R = R0(); if (R) { Object.assign(R.env, SKY[sky()]); R.shv = 0; R.stale(); } };
  $('#sd', el).addEventListener('seg', e => { day = e.detail; light(); if (ok) calc(); }); $('#sr', el).oninput = e => { stop(); h = 6.5 + e.target.value / 6; light(); };
  const stop = () => { clearInterval(play); play = 0; $('#sp', el).innerHTML = ic('playf', 22); }; $('#sp', el).onclick = () => { if (play) { stop(); return; } if (h > 18) h = 7; $('#sp', el).innerHTML = ic('pause', 22); play = setInterval(() => { h += .1; if (h > 18.6) { stop(); return; } light(); }, 70); };
}

// ---------------------------------------------------------------- 창밖 보기
// 앞이 얼마나 트였나(0~1): 앞면 가운데에서 부채꼴로 본다
const airy = (R, b, fl) => { const f = front(b), e = [f.m[0] + f.n[0] * .16, f.m[1] + f.n[1] * .16, b.z * R.ex + (fl - .42) * b.h / b.f], L = R.near(e[0], e[1], 60), a0 = Math.atan2(f.n[1], f.n[0]); let s = 0; for (let i = -3; i <= 3; i++) { const h = R.cast(e, [Math.cos(a0 + i * .2), Math.sin(a0 + i * .2), -.01], L); s += Math.min(1, (h ? h.k : 60) / 60); } return s / 7; };
export function look(el, arg) {
  const [ci, f0, dg] = String(arg).split('-').map(Number), c = DB.C[ci]; if (!c) return; let fl = f0 || Math.max(2, Math.round((c.top || 20) * .6)), back = 0, k = 0, B = [], gone = false;
  if (!shell(el, c, '창밖 보기', `<div id="lk">${wait}</div>`)) return;
  const cur = () => B[k], put = () => {
    const R = eng(), b = cur(); if (!R || !b || gone) return; const f = front(b, back), fh = b.h / b.f, z = b.z * R.ex + (Math.min(fl, b.f) - .42) * fh, e = [f.m[0] + f.n[0] * .16, f.m[1] + f.n[1] * .16, z]; R.eye(e, Math.atan2(-f.n[0], f.n[1]), fl < 5 ? -.07 : .045);
    // 얼마나 트였나: 앞쪽 80도를 부채꼴로 훑는다
    const L = R.near(e[0], e[1], 120), a0 = Math.atan2(f.n[1], f.n[0]), V = []; for (let i = -8; i <= 8; i++) { const a = a0 + i * .0873, d = [Math.cos(a), Math.sin(a), -.01], h = R.cast(e, d, L); let q = h ? h.k : 200; for (let s = 5; s < q; s += 4) if (R.zAt(e[0] + d[0] * s, e[1] + d[1] * s) > e[2]) { q = s; break; } V.push([q, h, i]); }
    const mid = V.filter(v => Math.abs(v[2]) <= 2).sort((p, q) => p[0] - q[0])[0], open = V.filter(v => v[0] >= 25).length / V.length; const dm = v => { const x = Math.round(v * 10 / 5) * 5; return x < 1000 ? n(x) + 'm' : (x / 1000).toFixed(1) + 'km'; }, wh = v => v[1] ? (v[1].c === ci ? '같은 단지 동' : '건물') : '산이나 언덕', sd = V.filter(v => Math.abs(v[2]) > 2).sort((p, q) => p[0] - q[0])[0]; $('#lv', el).innerHTML = mid[0] >= 150 ? '정면은 1.5km 넘게 트였어요' : `정면 ${dm(mid[0])}에 ${wh(mid)}이 있어요`; $('#lo', el).innerHTML = `${dirOf(f.n)}쪽을 봐요. ${sd && sd[0] < 60 && sd[0] < mid[0] * .7 ? `${sd[2] > 0 ? '왼쪽' : '오른쪽'} ${dm(sd[0])}에 ${wh(sd)}이 있어요` : fl <= 5 ? '낮은 층이라 나무에 더 가려질 수 있어요' : `넓게 보면 ${Math.round(open * 100)}%가 250m 넘게 트였어요`}`; $('#lf', el).textContent = `${Math.min(fl, b.f)}층`; const r = $('#lr', el); r.max = b.f; r.value = Math.min(fl, b.f); r.style.setProperty('--p', (r.value - 1) / Math.max(1, b.f - 1) * 100 + '%');
  };
  const ui = () => {
    const nums = B.filter(b => b.num).length >= 2; $('#lk', el).innerHTML = B.length ? `<div class="lkh"><b id="lf"></b><span><b id="lv"></b><small id="lo"></small></span></div><input type="range" id="lr" min="1" max="${cur().f}" value="${fl}" aria-label="층">${nums ? `<div class="hs lks">${B.map((b, i) => `<button class="chip" data-k="${i}" aria-pressed="${i === k}">${b.num ? b.num + '동' : i + 1}</button>`).join('')}</div>` : ''}<div style="margin-top:12px">${seg('lb', [['0', '거실 쪽(남쪽)'], ['1', '반대쪽']], '0')}</div><p class="note">그림을 밀면 고개를 돌려요. 건물 자리와 층수, 땅 높이로 만든 어림이고 실제 호수와 창 자리는 담지 못했어요. ${nums ? dg && cur().num === dg ? `이 물건이 있는 ${dg}동이에요.` : '가장 트인 동부터 보여 드려요. 보고 있는 매물의 동을 골라 보세요.' : '동 번호 자료가 없어 가장 트인 동 기준이에요.'}</p>` : `<p class="empty"><b>이 단지는 건물 모양 자료가 없어요</b>자리가 정확히 확인된 단지만 창밖을 보여 드려요.</p><button class="btn soft" data-act="back">돌아가기</button>`;
    if (!B.length) return; midX($('.lks [aria-pressed=true]', el)); $('#lr', el).oninput = e => { fl = +e.target.value; put(); }; $$('[data-k]', el).forEach(b => b.onclick = () => { k = +b.dataset.k; $$('[data-k]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); put(); window.GG?.haptic?.(); }); $('#lb', el).addEventListener('seg', e => { back = +e.detail; put(); }); put();
  };
  el._scene = () => { const R = eng(); if (!R) return; R.unlook(); R.choose(-1); R.hold = false; const p = placeOf(c, c); Object.assign(R.cam, { x: p.x, y: p.y, d: 200, pitch: 1.2, ox: OX(), oy: isWide() ? 0 : pad(el) * .75 }); R.tzs = 0; const E = SKY[sky()]; Object.assign(R.env, E, { paint: 0, line: 0, rail: 0, pin: 0 }); when(R, el, '#lk', () => gone, () => { B = flats(c).slice(0, 40); const i0 = dg ? B.findIndex(b => b.num === dg) : -1; if (i0 >= 0) k = i0; let nm1 = B[k]; if (i0 < 0 && B.length > 1) { const R1 = eng(); let bs = -1; for (const b of B.slice(0, 24)) { const s = airy(R1, b, Math.min(fl, b.f)); if (s > bs) { bs = s; nm1 = b; } } } if (B.some(b => b.num)) B.sort((a, b) => (a.num || 9999) - (b.num || 9999)); k = Math.max(0, B.indexOf(nm1)); ui(); if (B.length) R.cam.oy = isWide() ? 0 : pad(el) * .8; }); };
  el._off = () => { gone = true; eng()?.unlook(); };
}

// ---------------------------------------------------------------- 역까지 걷는 길
let W = null; async function walks() { // 단지마다 미리 찾아 둔 길: 실제 도로망의 가장 짧은 길과 땅 높이
  if (W) return W; let r; for (let k = 0; !r; k++) try { r = await fetch(tiles('walk.z')); if (!r.ok) throw new Error('walk ' + r.status); } catch (e) { r = null; if (k > 1) throw e; await new Promise(q => setTimeout(q, 600 * (k + 1))); }
  const u = await inflate(await r.arrayBuffer()), v = new DataView(u.buffer, u.byteOffset), N = v.getUint32(0, true), nl = v.getUint32(4, true), tot = v.getUint32(8, true); let p = 12; const nm = JSON.parse(new TextDecoder().decode(u.subarray(p, p + nl))); p += nl; const at = (T, k) => { const a = new T(u.buffer.slice(u.byteOffset + p, u.byteOffset + p + k * T.BYTES_PER_ELEMENT)); p += k * T.BYTES_PER_ELEMENT; return a; };
  const H = at(Uint32Array, N), XY = at(Int32Array, N * 2), si = at(Uint16Array, N), di = at(Uint16Array, N), dl = at(Int16Array, tot * 2), m = at(Uint8Array, N * 4), of = new Uint32Array(N + 1); for (let i = 0; i < N; i++) of[i + 1] = of[i] + m[i * 4 + 3]; W = { nm, ix: new Map([...H].map((h, i) => [h, i])), XY, si, di, dl, m, of }; return W;
}
export async function walkOf(c) { try { const w = await walks(), i = w.ix.get(fnv(keyOf(c))); if (i == null) return null; let x = w.XY[i * 2], y = w.XY[i * 2 + 1]; const P = [[x / 4, y / 4]]; for (let k = w.of[i]; k < w.of[i + 1]; k++) { x += w.dl[k * 2]; y += w.dl[k * 2 + 1]; P.push([x / 4, y / 4]); } return { st: w.nm[w.si[i]], m: w.di[i], up: w.m[i * 4], dn: w.m[i * 4 + 1], sl: w.m[i * 4 + 2] / 2, P }; } catch { return undefined; } } // null 은 갈 만한 역이 없음, undefined 는 자료를 못 받음
export const wmin = w => Math.max(1, Math.round(w.m / 72 + w.up / 11)); // 한 시간에 4.3km, 오르막 11m마다 1분 더
export const hill = w => w.sl >= 11 || w.up >= 35 ? '꽤 가파른 길' : w.sl >= 7 || w.up >= 18 ? '오르막이 있는 길' : '거의 평평한 길';
export function walk(el, arg) {
  const c = DB.C[+arg]; if (!c) return; let gone = false, w = null, ln = null; if (!shell(el, c, '역까지 걷는 길', `<div id="wk"><p class="empty"><b>길을 찾고 있어요</b></p></div>`)) return;
  const none = () => { if (w === undefined) { lost(el, '#wk', '길 자료를'); return; } $('#wk', el).innerHTML = `<p class="empty"><b>걸어서 갈 만한 역이 없거나 자리가 확인되지 않은 단지예요</b>가까운 역은 ${DB.ST[c.st[0][0]].n}역이고 곧게 ${(c.st[0][1] / 100).toFixed(1)}km 떨어져 있어요.</p><button class="btn soft" data-act="back">돌아가기</button>`; };
  const prof = R => { const P = w.P.slice().reverse(), S0 = [0]; for (let i = 1; i < P.length; i++) S0.push(S0[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = S0[S0.length - 1], N = 64, Z = []; let j = 1; for (let i = 0; i < N; i++) { const s = T * i / (N - 1); while (j < P.length - 1 && S0[j] < s) j++; const k = (s - S0[j - 1]) / Math.max(1e-6, S0[j] - S0[j - 1]); Z.push(R.ground(P[j - 1][0] + (P[j][0] - P[j - 1][0]) * k, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * k) * 10); } const Q = Z.map((_, i) => { let a = 0, m = 0; for (let k = -4; k <= 4; k++) if (Z[i + k] != null) { a += Z[i + k]; m++; } return a / m; }), lo = Math.min(...Q), hi = Math.max(...Q, lo + 14), X = i => (i / (N - 1) * 320).toFixed(1), Y = z => (66 - (z - lo) / (hi - lo) * 50).toFixed(1), d = Q.map((z, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(z)}`).join(''); return `<svg viewBox="0 0 320 84" class="wkp" aria-label="역에서 집까지 땅 높이"><path d="${d}V78H0Z" class="a"/><path d="${d}" class="l"/><text x="0" y="84">${esc(w.st)}역</text><text x="320" y="84" text-anchor="end">집</text></svg>`; };
  el._scene = async () => {
    const R = eng(); if (!R) return; R.choose(c.i); R.hold = false; w = await walkOf(c); if (gone) return; if (!w) { none(); const p = placeOf(c, c); Object.assign(R.cam, { x: p.x, y: p.y, d: 320, pitch: 1, ox: OX(), oy: isWide() ? 0 : .3 }); R.tzs = 0; return; }
    Object.assign(R.env, SKY[sky()], { paint: 0, line: 0, rail: 0, pin: 0 }); const F = []; for (let i = 1; i < w.P.length; i++) F.push(w.P[i - 1][0], w.P[i - 1][1], w.P[i][0], w.P[i][1]); ln = R.lines(F); R.cb.ground = (sg, px) => { if (!ln) return; sg(ln, 2, [1, 1, 1, 1], 0, Math.max(.42, px * 3.4)); sg(ln, 2, [.012, .22, .60, 1], 0, Math.max(.27, px * 2.1)); }; R.stale();
    const xs = w.P.map(p => p[0]), ys = w.P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), a = w.P[0], z = w.P[w.P.length - 1], yaw = Math.atan2(-(z[0] - a[0]), z[1] - a[1]), dd = Math.max(110, Math.min(700, Math.max(x1 - x0, y1 - y0) * 2.1 + 40)), cam = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, d: dd, pitch: .86, yaw: yaw * .75, ox: OX(), oy: isWide() ? 0 : .38 }; Object.assign(R.cam, { ...cam, d: dd * 1.2 }); R.tzs = 0; R.to(cam, 900);
    const mn = wmin(w), ui = () => { if (gone) return; $('#wk', el).innerHTML = `<div class="lkh"><b>${mn}분</b><span><b>${hill(w)}</b><small>${esc(w.st)}역까지 실제 길로 ${n(Math.round(w.m / 10) * 10)}m</small></span></div>${prof(R)}<div class="tri" style="margin-top:12px"><div><small>집에 올 때 오르막</small><b>${w.up ? w.up + 'm' : '없음'}</b></div><div><small>내리막</small><b>${w.dn ? w.dn + 'm' : '없음'}</b></div><div><small>가장 가파른 곳</small><b>${Math.round(w.sl)}%</b></div></div><p class="note">도로망에서 가장 짧은 길을 찾고 땅 높이로 오르막을 쟀어요. 역은 출구가 아니라 가운데 기준이라 2~3분 다를 수 있어요. 아파트 지름길과 신호는 빠져 있어요.</p>`; R.cam.oy = isWide() ? 0 : pad(el) * .9; R.dirty = true; }; labs(el, [{ p: [z[0], z[1], R.zAt(z[0], z[1]) + .5], h: `<b>${esc(w.st)}역</b>`, c: 'stn' }, { p: [a[0], a[1], R.zAt(a[0], a[1]) + 1], h: `<b>${esc(c.n.length > 10 ? c.n.slice(0, 9) + '…' : c.n)}</b>`, c: 'hi' }]); R.arrive(ui, hasNet() ? 5000 : 300);
  };
  el._frame = R => { place(el, R); }; el._off = () => { gone = true; const R = eng(); if (R) { R.cb.ground = null; ln = null; R.stale(); R.dirty = true; } };
}

export { when, lost, pad, OX, flats, labs, place, sm, wait };

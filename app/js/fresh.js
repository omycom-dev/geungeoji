// 자료 새로고침. 웹은 ver.json(파일마다 지문)을 보고 바뀐 것만 다시 읽고, 앱판은 안드로이드가 받아 둔 파일을 읽는다
import { DB } from './data.js';
import { $, esc, ic, n, toast } from './ui.js';
import { nav, on } from './nav.js';
import { S, save } from './store.js';
import { NOW, setNow, hits, refreshPicks, md } from './now.js';

export const SITE = 'https://omycom-dev.github.io/geungeoji/';
const host = location.hostname, live = !!window.GG?.refresh || /\.github\.io$/.test(host) || host === 'localhost' || host === '127.0.0.1';
export const FR = { live, ver: null, last: 0, away: 0, nw: null, pull };
const get = async (u, ms = 9000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { cache: 'no-store', signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } };
export async function readVer(ms) { try { const v = await get('data/ver.json' + (live && !window.GG ? '?t=' + Date.now() : ''), ms); if (v?.day) { FR.ver = v; FR.last = Date.now(); return v; } } catch { /* 표가 없으면 있는 자료로 연다 */ } return null; }
// 지문을 주소에 붙여, 새 자료가 나오면 옛 파일을 다시 쓰지 않게 한다
export const q = p => { if (!FR.ver || window.GG) return p; const f = p.replace(/^data\//, ''), h = FR.ver.f?.[f]?.[0]; return `${p}?v=${h || FR.ver.day}`; };
export async function loadNow() { const r = await fetch(window.GG ? 'data/now.json?x=' + Date.now() : q('data/now.json')); if (!r.ok) throw new Error('now ' + r.status); setNow(await r.json()); }
export async function loadNw() { if (FR.nw) return FR.nw; try { const r = await fetch(q('data/nw.json')); FR.nw = r.ok ? await r.json() : { n: {}, r: [] }; } catch { FR.nw = { n: {}, r: [] }; } return FR.nw; }

let busy = false;
export async function check(manual) {
  if (busy) return; if (manual) spin(true);
  if (window.GG?.refresh) { FR.man = !!manual; FR.last = Date.now(); window.GG.refresh(!!manual); if (manual) setTimeout(() => spin(false), 15000); return; }
  if (!live) { if (manual) { spin(false); still(); } return; }
  busy = true; const old = FR.ver, v = await readVer(); busy = false; if (manual) spin(false);
  if (!v) { if (manual) toast('연결을 확인하고 다시 눌러 주세요'); return; }
  if (v.day !== DB.v) return newDay(manual); if (old?.f?.['now.json']?.[0] !== v.f?.['now.json']?.[0] || NOW.at !== v.now) return newNow(manual); if (manual) toast('이미 가장 새로운 자료예요');
}
async function newNow(manual) { const was = new Map(NOW.L.map(o => [o.id, o.pr])); try { await loadNow(); } catch { if (manual) toast('새 자료를 받지 못했어요. 잠시 뒤 다시 눌러 주세요'); return; } nav.nowIn?.(); const L = hits(), a = L.filter(o => !was.has(o.id)).length, b = L.filter(o => was.has(o.id) && was.get(o.id) > o.pr).length; toast(a || b ? `새로고침했어요. ${[a && `새 집 ${a}곳`, b && `값 내린 곳 ${b}곳`].filter(Boolean).join(', ')}` : '새로고침했어요. 달라진 곳은 없어요'); }
function newDay(manual) { if (manual || Date.now() - FR.away < 4000) { reload(); return; } bar(`<b>새 실거래가 들어왔어요</b><small>시세와 급매를 새로 셈한 자료예요</small>`, '보기', 'reload'); }
const reload = () => { save(); $('#boot') || document.body.classList.add('re'); setTimeout(() => location.reload(), 120); };
function bar(h, b, act) { const u = $('#upd'); if (!u) return; u.innerHTML = `<div class="upd"><span>${h}</span><button class="btn" data-act="${act}">${b}</button></div>`; }
const still = () => { toast('이 페이지는 미리보기라 자료가 멈춰 있어요. 공개 주소에서는 날마다 바뀌어요'); };
const spin = v => document.documentElement.classList.toggle('fresh', v);
// 앱판을 켤 때: 새 자료를 먼저 받아 두고 연다. 느리거나 끊겨 있으면 기다리지 않고 가진 자료로 연다
export const firstPull = () => new Promise(r => { let on = true; const end = () => { if (!on) return; on = false; FR.first = null; FR.last = Date.now(); r(); }; FR.first = end; setTimeout(end, 6000); window.GG.refresh(false); });
// 앱판: 안드로이드가 내려받기를 끝내면 부른다
window.onFresh = s => { if (FR.first) { try { FR.newApk = JSON.parse(s).apk; } catch { /* 무시 */ } FR.first(); return; } spin(false); let r = {}; try { r = typeof s === 'string' ? JSON.parse(s) : s; } catch { /* 모르는 답은 무시 */ } const m = FR.man; FR.man = false; if (!r.ok) { if (m) toast(r.msg || '연결을 확인하고 다시 눌러 주세요'); return; } if (r.changed === 'day') newDay(m); else if (r.changed === 'now') newNow(m); else if (m) toast('이미 가장 새로운 자료예요'); apk(r.apk); };
export function apk(a = FR.newApk || FR.ver?.apk) { const my = window.GG?.ver?.(); if (my && a?.c > my) bar(`<b>앱 새 버전 ${esc(a.n)}이 나왔어요</b><small>내려받아 덮어 설치하면 기록은 그대로예요</small>`, '받기', 'apkget'); }
export function watchFresh() {
  apk(); document.addEventListener('visibilitychange', () => { if (document.hidden) { FR.hid = Date.now(); return; } if (Date.now() - (FR.hid || 0) > 12e4) FR.away = Date.now(); if (Date.now() - FR.last > 18e4) check(); });
  setInterval(() => { if (!document.hidden && Date.now() - FR.last > 12e5) check(); }, 6e4);
  loadNw().then(nw => { const d = Object.keys(nw.n || {}).sort().pop(), e = $('#nws'); if (e && d && nw.n[d]) e.textContent = `${md(d)}에 새로 신고된 매매 ${n(nw.n[d])}건까지 넣었어요`; nav.nwIn?.(); }); refreshPicks(p => nav.fetchText(p)).then(c => c && nav.nowIn?.());
}
// 맨 위에서 아래로 당기면 새로고침
function pull(el) {
  let y0 = null, d = 0; const p = $('#ptr', el); el.addEventListener('touchstart', e => { y0 = el.scrollTop <= 0 && e.touches.length === 1 && !e.target.closest('.bgs') ? e.touches[0].clientY : null; d = 0; }, { passive: true });
  el.addEventListener('touchmove', e => { if (y0 == null) return; d = e.touches[0].clientY - y0; if (d < 0) { y0 = null; p.style.cssText = ''; return; } const k = Math.min(1, d / 120); p.style.cssText = `opacity:${k};transform:translate(-50%,${(k * 54).toFixed(0)}px) rotate(${(k * 300).toFixed(0)}deg);transition:none`; }, { passive: true });
  const end = () => { if (y0 != null && d > 110) { window.GG?.haptic?.(); check(true); } y0 = null; p.style.cssText = ''; }; el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}
on({ fresh: () => check(true), reload, apkget: () => { const u = FR.ver?.apk?.u || SITE; window.GG?.openUrl ? window.GG.openUrl(u) : window.open(u, '_blank'); } });

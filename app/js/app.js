// 시작점: 자료를 읽고, 화면을 갈아 끼운다
import { DB, setCore, setComplexes, stale } from './data.js';
import { $, $$, ic, closeSheet, toast } from './ui.js';
import { nav, acts, on } from './nav.js';
import { S, load, save, initSync, onSync, watchHook } from './store.js';
import { initAI } from './ai.js';
import * as today from './screens/today.js';
import * as mapv from './screens/mapview.js';
import * as find from './screens/find.js';
import * as mine from './screens/mine.js';
import * as tools from './screens/tools.js';
import * as cx from './screens/complex.js';
import * as more from './screens/more.js';
import * as scn from './screens/scene.js';
import * as plan from './screens/plan.js';
import * as trip from './screens/trip.js';
import { sunp, camp } from './screens/sunlight.js';
import { snd, wlk, eye } from './screens/gauge.js';
import { sweep } from './trip.js';
import { board, post, initBoard } from './screens/board.js';
import * as nowv from './screens/now.js';
import { build, hits } from './now.js';
import { FR, readVer, q, loadNow, watchFresh, check, firstPull } from './fresh.js';
import { alarmPayload } from './live.js';
import { recap } from './screens/recap.js';
import { deck } from './screens/deck.js';
import { defs } from './art.js';

// 화면 색: 글이 가장 잘 읽히는 밝은 바탕이 기본. 고르면 어둡게 또는 기기 따라
const root = document.documentElement, mq = matchMedia('(prefers-color-scheme:light)'), bar0 = $('meta[name=theme-color]');
nav.theme = () => { const lt = !(S.look === 'dark' || (S.look === 'auto' && !mq.matches)); lt ? root.removeAttribute('data-look') : root.setAttribute('data-look', 'dark'); const P = stack[stack.length - 1], bar = $('.top', P ? P.el : $('#t-' + cur)), over = (P ? P.el._dark || (P.el._stage && mapv.nightSky()) : (cur === 'today' || cur === 'map') && mapv.nightSky()) && !bar?.classList.contains('scrolled'); window.GG?.theme?.(!lt || !!over, !lt); if (bar0) bar0.content = over ? '#0F1A36' : (P ? P.el._stage : cur === 'today' || cur === 'map') && !bar?.classList.contains('scrolled') ? '#8FC2EE' : lt ? (P ? '#FFFFFF' : '#EFEFF3') : P ? '#1A191F' : '#0E0D11'; }; // 휴대폰 맨 위 시계 글자색: 어두운 그림 위에서는 희게, 흰 띠가 내려오면 검게
const scrolled = (el, at) => el.addEventListener('scroll', () => { const T = $('.top', el), b = el.scrollTop > at(); if (T && T.classList.contains('scrolled') !== b) { T.classList.toggle('scrolled', b); nav.theme(); } }, { passive: true });
mq.addEventListener?.('change', () => nav.theme());

const TABS = { today: ['급매', el => today.render(el)], map: ['지도', el => mapv.render(el)], trip: ['집 보러', el => trip.render(el)], find: ['찾기', el => find.render(el)], mine: ['내 집', el => mine.render(el)], tools: ['도구함', el => tools.render(el)] };
const PAGES = { v: trip.page, vadd: trip.add, vcmp: trip.cmp, vsun: sunp, vcam: camp, vsnd: snd, vwalk: wlk, veye: eye, cmp: plan.compare, route: plan.route, sun: scn.sun, look: scn.look, walk: scn.walk, c: cx.render, t: tools.page, g: more.region, h: mine.home, homeform: mine.form, signals: more.signals, news: more.news, alerts: more.alerts, prefs: more.prefs, src: more.sources, recent: more.recent, now: nowv.list, n: nowv.one, 'find-complex': more.finder, board, post, recap, deck, market: today.market };
let cur = 'today', making = null; const stack = [], drawn = new Set();

const parts = ['core.json', 'cx.txt', 'sig.json'], SIZE = { 'core.json': 136, 'cx.txt': 3590, 'sig.json': 99 };
async function getText(path, tick) { const r = await fetch(q(path)); if (!r.ok) throw new Error(path + ' ' + r.status); if (!tick || !r.body) return r.text(); const rd = r.body.getReader(), b = []; let k = 0; for (;;) { const { value, done } = await rd.read(); if (done) break; b.push(value); k += value.length; tick(k / 1024); } return new Blob(b).text(); }
nav.fetchText = p => getText(p); const fetchJson = async p => JSON.parse(await getText(p));

const setHash = (h, rep) => { try { if (location.hash.slice(1) !== h) rep ? location.replace('#' + h) : (location.hash = h); } catch { /* 주소를 못 바꿔도 화면은 움직인다 */ } };
const topHash = () => stack.length ? stack[stack.length - 1].hash : cur;
const stageFor = () => stack.length ? stack[stack.length - 1].el._stage || (stack[stack.length - 1].el._film ? 'film' : 'cover') : cur === 'today' || cur === 'map' ? cur : 'cover';
const glide = () => { const b = $(`#dock [data-to=${cur}]`), g = $('#dock .gl'); if (!g) return; g.style.opacity = b ? 1 : 0; if (!b) return; g.style.width = '58px'; g.style.transform = `translateX(${b.offsetLeft + b.offsetWidth / 2 - 29}px)`; }; addEventListener('resize', () => glide());
const stage = now => mapv.go(stageFor(), now, stack[stack.length - 1]?.el), thru = v => $('#app').classList.toggle('thru', v); // thru: 매물 화면의 창으로 도시가 보이게 밑에 깔린 화면을 감춘다
const deep = () => { const t = stack[stack.length - 1]?.el; $('#app').classList.toggle('deep', !!stack.length); $('#app').classList.toggle('film', !!t?._film); stack.forEach((p, i) => p.el.classList.toggle('under', i < stack.length - 1)); };
function tab(n, quiet) {
  if (!TABS[n]) return; closeSheet(); while (stack.length) pop(true); const el = $('#t-' + n), was = cur; if (cur !== n) { $('#t-' + cur).hidden = true; } else if (drawn.has(n) && !quiet) el.scrollTo({ top: 0, behavior: 'smooth' }); cur = n; el.hidden = false;
  if (!drawn.has(n)) { drawn.add(n); TABS[n][1](el); scrolled(el, () => n === 'today' ? Math.max(80, ($('#hero')?.offsetHeight || 300) - 110) : 4); } else if (was !== n && n !== 'map') { el.classList.remove('come'); void el.offsetWidth; el.classList.add('come'); }
  if (was !== n || !drawn.size || quiet) stage(); $$('#dock button').forEach(b => b.dataset.to === n ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); glide(); if (!quiet) { setHash(n); window.GG?.haptic?.(); } nav.theme();
}
function push(to, opt = {}, quiet) {
  const name = PAGES[to] ? to : to.split('-')[0], arg = PAGES[to] ? '' : to.slice(name.length + 1); if (!PAGES[name]) return false; const el = document.createElement('section'); el.className = 'page'; $('#pages').append(el);
  const P = { hash: to, name, arg, opt, el }; making = P; try { PAGES[name](el, arg, opt); } catch (e) { console.error(e); el.innerHTML = `<header class="top nav"><button class="ib" data-act="back" aria-label="뒤로">${ic('back')}</button></header><p class="empty" style="padding:20px"><b>이 화면을 열지 못했어요</b>뒤로 갔다가 다시 열어 주세요.</p>`; }
  const lost = !making; making = null; if (lost) { el.remove(); setHash(topHash(), true); toast(name[0] === 'v' ? '지운 기록이라 열 수 없어요' : '지금은 열 수 없는 화면이에요'); return false; }
  scrolled(el, () => el._over || 4); const prev = stack[stack.length - 1], under = prev ? prev.el : $('#t-' + cur); prev?.el._cover?.(); stack.push(P); requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('on'); deep(); })); const f = stageFor(); f === 'film' ? stage() : setTimeout(() => { if (stack[stack.length - 1] !== P) return; if (el._stage) thru(true); stage(); }, 430);
  setTimeout(() => { if (stack[stack.length - 1] === P && under !== el) under.inert = true; }, 0); if (!quiet) setHash(to); nav.theme(); return true;
}
function pop(now) { const P = stack.pop(); if (!P) return; const el = P.el; $('.win', el)?.classList.remove('live'); thru(false); el._off?.(); el.classList.add('off'); el.classList.remove('on'); const t = stack[stack.length - 1]?.el; (t || $('#t-' + cur)).inert = false; t?._uncover?.(); deep(); if (!now) { if (t?._stage) { $('.win', t)?.classList.remove('live'); setTimeout(() => { if (stack[stack.length - 1]?.el !== t) return; thru(true); stage(); }, 430); } else stage(); } now ? el.remove() : setTimeout(() => el.remove(), 480); nav.theme(); }
function back() { if (making) { making = null; return; } if (closeSheet()) return; if (stack.length) { pop(); setHash(topHash(), true); } else tab('today'); }
Object.assign(nav, { tab, push, back, mapMode: k => mapv.setMode(k), pick: cb => push('find-complex', { pick: cb }), flyTo: o => mapv.flyTo(o, 1100), nowIn: () => { build(); const T = $('#t-today'); if (drawn.has('today')) { nowv.hero(T); nowv.flow(T); } mapv.fresh(); nav.refresh('now'); bell(); }, nwIn: () => bell(), alarm: () => window.GG?.setAlarm?.(JSON.stringify(alarmPayload())), ask: t => find.submit(t), refresh(w) {
  const T = $('#t-today'), M = $('#t-mine'); if (w === 'watch' || w === 'mine' || w === 'all') { if (drawn.has('today')) today.watch(T); } if ((w === 'mine' || w === 'works' || w === 'watch' || w === 'all') && drawn.has('mine')) mine.render(M); if ((w === 'works' || w === 'all') && drawn.has('map')) mapv.refresh(); if (w === 'works') stack.forEach(p => p.el._re?.()); if (w === 'now') stack.forEach(p => p.el._now?.()); if (w === 'trip' || w === 'triptab' || w === 'all') { if (drawn.has('trip')) trip.render($('#t-trip')); trip.badge(); if (w === 'trip') stack.slice(0, -1).forEach(p => p.el._re?.()); } if (w === 'page' && stack.length) { const p = stack[stack.length - 1]; PAGES[p.name](p.el, p.arg, p.opt); } if (w === 'all') { nav.theme(); while (stack.length) pop(true); }
} });
const bell = () => { const b = $('#bell'); if (b) b.hidden = !more.newsCount(); };
stale.f = () => check(true); // 서버 자료가 그새 바뀌었으면 섞어 읽지 않고 다시 연다

on({ go: d => push(d.to), tab: d => tab(d.to), back, cx: d => push(`c-${d.c}-${d.t}`, d.f ? { f: +d.f } : {}), closeSheet: () => closeSheet(), cmap: d => { tab('map'); mapv.showC(+d.c); } });
document.addEventListener('click', e => {
  const s = e.target.closest('[data-seg]'); if (s) { const g = document.getElementById(s.dataset.seg) && s.parentElement; g.classList.remove('none'); $$('button', g).forEach((b, i) => { b.setAttribute('aria-checked', b === s); if (b === s) g.style.setProperty('--i', i); }); g.dispatchEvent(new CustomEvent('seg', { detail: s.dataset.v, bubbles: true })); window.GG?.haptic?.(); return; }
  const t = e.target.closest('[data-tog]'); if (t) { const v = t.getAttribute('aria-checked') !== 'true'; t.setAttribute('aria-checked', v); t.dispatchEvent(new CustomEvent('tog', { detail: v, bubbles: true })); window.GG?.haptic?.(); return; }
  const b = e.target.closest('[data-act]'); if (b && acts[b.dataset.act]) acts[b.dataset.act](b.dataset, b, e);
  const a = e.target.closest('a[target=_blank]'); if (a && window.GG?.openUrl) { e.preventDefault(); window.GG.openUrl(a.href); }
});
document.addEventListener('focusin', e => { if (e.target.matches('input:not([type=range]):not([type=file]),textarea') && matchMedia('(pointer:coarse)').matches) $('#app').classList.add('kb'); }); document.addEventListener('focusout', e => { $('#app').classList.remove('kb'); const t = e.target; if (t.matches?.('.field input[inputmode=decimal]')) { const v = t.value.replace(/,/g, ''); if (/^\d{4,}$/.test(v)) t.value = (+v).toLocaleString(); } });
window.addEventListener('hashchange', () => { const h = location.hash.slice(1) || 'today'; if (!DB.ready || h === topHash()) return; greeted(); const i = stack.findIndex(p => p.hash === h); if (i >= 0) { while (stack.length > i + 1) pop(stack.length > i + 2); return; } if (TABS[h]) { if (h === cur && stack.length) { while (stack.length) pop(stack.length > 1); } else tab(h, true); return; } push(h, {}, true); });
window.onBack = () => { if (closeSheet()) return true; const hl = $('.hello.on:not(.off) #h2'); if (hl) { hl.click(); return true; } if (stack.length) { back(); return true; } if (cur !== 'today') { tab('today'); return true; } return false; };

window.onInsets = (t, b) => { root.style.setProperty('--st', t + 'px'); root.style.setProperty('--sb', b + 'px'); }; // 앱판: 상태 막대와 아래 막대 높이
const greeted = () => { const w = $('.hello'); if (!w) return; S.hi = 1; save(); w.remove(); mapv.cover(false); }; // 소개 화면이 떠 있을 때 알림이나 공유로 들어오면 소개를 걷는다
window.onShare = t => { S.hi = 1; greeted(); while (stack.length) pop(true); tab('trip'); push('vadd', { text: String(t || '') }); }; // 다른 앱에서 ‘공유’로 보낸 매물 글
window.onOpen = h => { if (h) greeted(); if (TABS[h]) tab(h); else if (h) { while (stack.length) pop(true); push(h); } };
async function boot() {
  load(); nav.theme(); defs(); $('#dock').innerHTML = '<span class="gl"></span>' + [['today', 'today'], ['map', 'map'], ['trip', 'door'], ['mine', 'mine'], ['tools', 'tools']].map(([k, i]) => `<button data-act="tab" data-to="${k}">${ic(i, 24)}${TABS[k][0]}</button>`).join('');
  const box = $('#bl'); box.classList.remove('w'); const wn = [...box.children].map((e, i) => [(i * 37 + 11) % 60, e]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const got = {}, tot = parts.reduce((a, p) => a + SIZE[p], 0), tick = p => k => { got[p] = Math.min(k, SIZE[p]); const r = Object.values(got).reduce((a, b) => a + b, 0) / tot; wn.forEach((e, i) => e.classList.toggle('on', i < r * 42)); };
  try {
    if (window.GG?.refresh) { const v = await readVer(1500), h = v?.now ? (Date.now() - Date.parse(v.now.replace(' ', 'T') + ':00+09:00')) / 36e5 : 99; if (h > 5) { $('#bt').textContent = '오늘 자료를 받고 있어요'; await firstPull(); } else setTimeout(() => check(), 4000); } // 가진 자료가 몇 시간 안의 것이면 바로 열고 뒤에서 확인한다
    await readVer(FR.live ? 3500 : 1500); const nw = loadNow().then(() => { $('#bt').innerHTML = `지금 실거래보다 싼 집 <b style="font-size:inherit;display:inline">${hits().length}곳</b>`; }).catch(e => console.error('now', e));
    const [core, tx, sig] = await Promise.all(parts.map(p => getText('data/' + p, tick(p)))); setCore(JSON.parse(core)); setComplexes(tx); Object.assign(today.SIG, JSON.parse(sig)); await nw; build();
  } catch (e) { console.error(e); $('#bt').innerHTML = '자료를 읽지 못했어요. 연결을 확인하고<br>다시 열어 주세요.'; const b = document.createElement('button'); b.className = 'btn'; b.style.width = '180px'; b.textContent = '다시 읽기'; b.onclick = () => location.reload(); $('#boot').append(b); return; }
  const h0 = location.hash.slice(1), hi = !S.hi && (!h0 || h0 === 'today'); mapv.cover(hi); const st = mapv.start(p => fetchJson(p)); await Promise.race([st, new Promise(r => setTimeout(r, 6000))]);
  const h = location.hash.slice(1); tab(TABS[h] ? h : /^v(add|sun|cam|snd|walk|eye|cmp|-)/.test(h) ? 'trip' : 'today', true); if (h && !TABS[h]) push(h, {}, true);
  bell(); trip.badge(); if (hi) trip.hello(() => mapv.cover(false)); setTimeout(() => sweep(p => getText(p)).then(k => { if (k) nav.refresh('trip'); }), 2500);
  setTimeout(() => { glide(); $('#boot').classList.add('done'); setTimeout(() => $('#boot').remove(), 950); }, 160); initAI(); initSync(); initBoard(); onSync(() => { nav.refresh('all'); }); watchFresh(); if (window.GG) { watchHook.f = () => nav.alarm(); watchHook.f(); window.GG.ready(); } else if (FR.live && 'serviceWorker' in navigator && !/^(localhost|127)/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
// 웹판이 새로 올라오면 보던 화면과 적던 값을 되살린다(비밀 값은 앱에 없다)
const topEl = () => stack.length ? stack[stack.length - 1].el : $('#t-' + cur);
window.claude?.hot?.snapshot?.(() => ({ h: topHash(), v: $$('input[id]:not([type=file]):not([type=password]),textarea[id],select[id]', topEl()).map(e => [e.id, e.value]), s: $$('.seg[id]', topEl()).map(e => [e.id, $('[aria-checked=true]', e)?.dataset.v]) }));
window.claude?.hot?.ready?.(d => { if (!d?.h) return; const go = k => { if (!DB.ready || $('#boot:not(.done)')) { if (k < 100) setTimeout(() => go(k + 1), 150); return; } if (d.h !== topHash()) TABS[d.h] ? tab(d.h) : push(d.h); const el = topEl(); (d.s || []).forEach(([i, v]) => $$('button', $('#' + CSS.escape(i), el) || document.createElement('i')).find(b => b.dataset.v === v && b.getAttribute('aria-checked') !== 'true')?.click()); (d.v || []).forEach(([i, v]) => { const e = $('#' + CSS.escape(i), el); if (e && e.value !== v) { e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); } }); }; go(0); });
window.addEventListener('error', e => console.error('화면 오류', e.message));

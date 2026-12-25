// 가서 재는 것들: 소리, 역에서 현관까지, 눈으로 볼 것 여덟 가지와 사진
import '../data.js';
import { $, $$, esc, ic, n, toast, nhead, sheet, closeSheet } from '../ui.js';
import { nav } from '../nav.js';
import { S, save } from '../store.js';
import { get, view, EYES, LV, eyeSum, loud } from '../trip.js';
import { openMic, leq, openCam, shot, putPhoto, photoUrl, delPhoto, refused } from '../sensor.js';
import { walkOf, wmin, hill } from './scene.js';

const lost = () => { nav.back(); }, MUTE = '마이크에 소리가 들어오지 않아요. 통화나 녹음 중이면 끝내고, 휴대폰의 마이크 차단을 켜 두었으면 풀어 주세요';
// ---------------------------------------------------------------- 소리
const LO = 25, HI = 80, X = d => (Math.max(LO, Math.min(HI, d)) - LO) / (HI - LO) * 100, col = d => d <= 45 ? 'var(--ok)' : d <= 60 ? 'var(--warn)' : 'var(--bad)';
export const sbar = (t, q, s = '') => `<div class="sb"><span>${t}</span><b>${q ? `${Math.round(q)}<small>dB</small>` : '<small>아직</small>'}</b><u><i style="width:${q ? X(q).toFixed(1) : 0}%;background:${q ? col(q) : 'none'}"></i><em style="left:${X(45).toFixed(1)}%"></em></u>${s ? `<small>${s}</small>` : ''}</div>`;
export function snd(el, arg) {
  const home = arg === 'home', v = home ? null : get(arg); if (!home && !v) { lost(); return; } let stop = null, busy = '', gone = false, L = [], pk = 0, t0 = 0, tm = 0; const SEC = 20;
  const K = home ? [['home', '지금 사는 집', '창을 닫고 거실 가운데에서']] : [['cl', '창 닫고', '모든 창을 닫고 거실 가운데에서'], ['op', '창 열고', '거실 창을 열고 같은 자리에서']], val = k => home ? S.snd0 : v.r.snd?.[k];
  const draw = () => {
    const a = val('cl'), b = val('op'), h = S.snd0, last = busy ? null : home ? h : a || b; el.innerHTML = nhead(home ? '우리 집 소리' : '소리 재기') + `<section class="sec" style="padding-top:4px"><div class="dbm" id="dm"><p id="ds">${last ? `${home ? '지금 사는 집은' : a ? '창을 닫았을 때' : '창을 열었을 때'} ${loud(last.q)}` : '휴대폰을 가슴 높이로 들고 말없이 20초 기다리세요'}</p><b id="db"${last ? '' : ' class="nil"'}>${last ? `${Math.round(last.q)}<small>dB</small>` : '–'}</b><div class="dbl"><i id="dl"${last ? ` style="width:${X(last.q).toFixed(1)}%;background:${col(last.q)}"` : ''}></i><em style="left:${X(45).toFixed(1)}%"></em></div><div class="dbk"><span>25</span><span style="left:${X(45).toFixed(1)}%">45</span><span>80</span></div></div>
    <div class="mk2${K.length < 2 ? ' one' : ''}">${K.map(([k, t, s]) => `<button data-k="${k}"${busy && busy !== k ? ' disabled' : ''}><b>${t}</b><small>${s}</small><strong>${val(k) ? `${Math.round(val(k).q)}<em>dB</em>` : ''}</strong><span class="go">${val(k) ? '다시 재기' : '20초 재기'}</span></button>`).join('')}</div></section>
    ${home ? '' : a || b ? `<section class="sec"><h2>${say(a, b, h)}</h2><div class="sbs">${sbar('창 닫고', a?.q)}${sbar('창 열고', b?.q)}${sbar('지금 사는 집', h?.q)}</div>${h ? '' : `<button class="more" id="hm" style="margin:10px 0 0 -6px">지금 사는 집도 재 두면 견주기 쉬워요${ic('go', 17)}</button>`}</section>` : ''}
    <section class="sec"><p class="note" style="margin:0">지금 이 자리에서 20초 동안 잰 참고값이에요. ${window.GG?.mic ? '휴대폰 마이크는 몇 dB 틀릴 수 있고,' : '웹에서는 마이크마다 값이 달라 어림이니, 설치한 앱에서 재면 더 정확해요.'} 밤 소리와 층간소음은 이 값으로 알 수 없어요. 45dB는 새 아파트의 창을 모두 닫은 거실에 적용하는 기준이에요. 소리는 크기만 재고 녹음하지 않아요.</p></section>`;
    $$('[data-k]', el).forEach(q => q.onclick = () => run(q.dataset.k)); const m = $('#hm', el); if (m) m.onclick = () => nav.push('vsnd-home');
  };
  const say = (a, b, h) => { const q = a || b; if (a && b && b.q - a.q >= 12) return `이번에는 창을 닫으니 ${Math.round(b.q - a.q)}dB 조용했어요`; if (a && h && Math.abs(a.q - h.q) >= 4) return `지금 사는 집보다 ${Math.round(Math.abs(a.q - h.q))}dB ${a.q > h.q ? '시끄러워요' : '조용해요'}`; return loud(q.q); };
  const run = async k => {
    if (busy) { end(true); return; } busy = k; L = []; pk = 0; draw(); const b = $(`[data-k=${k}]`, el), db = $('#db', el), dl = $('#dl', el), ds = $('#ds', el); $('.go', b).textContent = '그만'; b.classList.add('on'); ds.textContent = '마이크를 켜고 있어요';
    try { window.GG?.awake?.(true); stop = await openMic((d, p) => { if (gone) return; if (d == null) { end(true); if (!gone) $('#ds', el).textContent = p === 'pause' ? '앱을 나가서 멈췄어요. 다시 눌러 재 주세요' : MUTE; return; } const t = performance.now(); if (!t0) t0 = t; if (t - t0 < 900) return; L.push(d); pk = Math.max(pk, d); if (t - tm > 180) { tm = t; db.className = ''; db.innerHTML = `${Math.round(d)}<small>dB</small>`; dl.style.width = X(d).toFixed(1) + '%'; dl.style.background = col(d); } const r = Math.max(0, SEC + .9 - (t - t0) / 1000); ds.textContent = r > 0 ? `${Math.ceil(r)}초 남았어요. 말없이 그대로 계세요` : ''; b.style.setProperty('--w', (100 - r / SEC * 100).toFixed(1) + '%'); if (r <= 0) end(); }); if (gone) stop?.(); }
    catch (e) { busy = ''; window.GG?.awake?.(false); draw(); const no = refused(e), ds = $('#ds', el); ds.textContent = no ? '마이크를 쓰도록 허락해 주세요. 소리는 크기만 재고 녹음하지 않아요' : window.GG?.mic ? MUTE : '이 화면에서는 마이크를 쓸 수 없어요. 휴대폰에 설치한 근거지 앱에서 열어 주세요'; if (no && window.GG?.settings) { ds.insertAdjacentHTML('afterend', '<button class="more" id="gset">앱 권한 열기</button>'); $('#gset', el).onclick = () => window.GG.settings(); } }
  };
  const end = cancel => { stop?.(); stop = null; window.GG?.awake?.(false); t0 = 0; const k = busy; busy = ''; if (!cancel && L.length > 40) { const r = { q: Math.round(leq(L) * 10) / 10, pk: Math.round(pk), at: Date.now() }; if (home) S.snd0 = r; else (v.r.snd ||= {})[k] = r; save(); nav.refresh('trip'); window.GG?.haptic?.(); } if (gone) return; draw(); const r = cancel ? null : val(k); if (r) { $('#db', el).innerHTML = `${Math.round(r.q)}<small>dB</small>`; $('#dl', el).style.cssText = `width:${X(r.q).toFixed(1)}%;background:${col(r.q)}`; $('#ds', el).textContent = `${loud(r.q)}. 가장 컸던 순간은 ${r.pk}dB`; } };
  draw(); el._re = () => { if (!busy) draw(); }; el._off = () => { gone = true; stop?.(); window.GG?.awake?.(false); };
}

// ---------------------------------------------------------------- 역에서 현관까지
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, mn = s => Math.max(1, Math.round(s / 60));
export function wlk(el, arg) {
  const v = get(arg), x = v && view(v); if (!x) { lost(); return; } let w = null, tick = 0, gone = false;
  const cmp = () => { const R = [v.r.wk && ['now', '직접 걸어', mn(v.r.wk.s)], w && ['', '지도 길로', wmin(w)], v.say?.walk && ['', '광고에는', v.say.walk]].filter(Boolean), m = Math.max(...R.map(r => r[2])); return R.length ? `<div class="cmp">${R.map(([c, t, q]) => `<div class="${c === 'now' && v.say?.walk && q <= v.say.walk + 2 ? 'now no' : c}"><span>${t}</span><b>${q}분</b><u style="--w:${(q / m * 100).toFixed(1)}%"></u></div>`).join('')}</div>` : ''; };
  const draw = () => {
    clearInterval(tick); const on = v.r.wk0, d = v.r.wk, st = w?.st || '';
    el.innerHTML = nhead('역에서 현관까지') + (on ? `<section class="sec clk"><p class="sub">${st ? st + '역 ' : ''}출구에서 걷는 중이에요</p><b id="ck">${mmss((Date.now() - on) / 1000)}</b><p class="sub sm">신호를 기다리는 시간과 엘리베이터까지 모두 넣으세요. 화면을 꺼도 시간은 계속 가요</p><button class="btn" id="fin">현관 앞에 도착했어요</button><button class="more" id="qt" style="margin-top:8px">그만두기</button></section>`
      : d ? `<section class="sec" style="padding-top:4px"><p class="sub">${st ? st + '역 ' : '역 '}출구에서 현관까지</p><div class="big">${mn(d.s)}<small>분</small></div>${v.say?.walk && mn(d.s) > v.say.walk ? `<p class="sub" style="margin-top:4px">광고보다 <b style="color:var(--warn)">${mn(d.s) - v.say.walk}분</b> 더 걸렸어요</p>` : ''}${cmp()}<div class="btns" style="margin-top:20px"><button class="btn line" id="go">다시 재기</button><button class="btn" data-act="back">기록으로</button></div></section>`
      : `<section class="sec" style="padding-top:4px"><h1>${st ? `${esc(st)}역 출구에 서서<br>눌러 주세요` : '역 출구에 서서<br>눌러 주세요'}</h1><p class="sub" style="margin-top:8px">광고의 도보 시간은 신호, 오르막, 엘리베이터를 뺀 값일 수 있어요. 현관문까지 직접 재 보세요</p>${cmp()}<button class="btn" id="go" style="margin-top:20px">지금 출발</button></section>`)
      + (w ? `<section class="sec"><h2>${hill(w)}</h2><p class="sub sm" style="margin-top:2px">${esc(st)}역에서 실제 길로 ${n(Math.round(w.m / 10) * 10)}m, 집에 올 때 오르막 ${w.up ? w.up + 'm' : '없음'}, 가장 가파른 곳 ${Math.round(w.sl)}%</p><button class="btn soft" data-act="go" data-to="walk-${x.c.i}" style="margin-top:12px">걷는 길 미리 보기</button></section>` : w === null ? '' : '');
    const g = $('#go', el); if (g) g.onclick = () => { v.r.wk0 = Date.now(); save(); nav.refresh('trip'); draw(); window.GG?.haptic?.(); }; if (!on) return; tick = setInterval(() => { const c = $('#ck', el); if (c) c.textContent = mmss((Date.now() - v.r.wk0) / 1000); }, 500);
    $('#fin', el).onclick = () => { const s = (Date.now() - v.r.wk0) / 1000; if (s < 20) { toast('너무 짧아요. 걸은 다음에 눌러 주세요'); return; } if (s > 5400) { v.r.wk0 = 0; save(); draw(); toast('한 시간 반이 넘어 지웠어요. 다시 재 주세요'); return; } v.r.wk = { s: Math.round(s), at: Date.now() }; v.r.wk0 = 0; save(); nav.refresh('trip'); draw(); window.GG?.haptic?.(); }; $('#qt', el).onclick = () => { v.r.wk0 = 0; save(); nav.refresh('trip'); draw(); };
  };
  draw(); walkOf(x.c).then(q => { w = q || null; if (!gone) draw(); }); el._off = () => { gone = true; clearInterval(tick); };
}

// ---------------------------------------------------------------- 사진 한 장 찍기
export function snap(title) {
  return new Promise(done => {
    let stop = null, end = false; const hid = () => { if (document.hidden && stop) closeSheet(); }, off = () => { end = true; stop?.(); stop = null; document.removeEventListener('visibilitychange', hid); }, w = sheet(`<h2>${title}</h2><div class="snp"><video playsinline muted></video><p id="sm">카메라를 켜고 있어요</p></div><button class="btn" id="sh" style="margin-top:14px" disabled>찍기</button>`, { tall: true, onClose: () => { if (end) return; off(); done(null); } }), v = $('video', w); document.addEventListener('visibilitychange', hid);
    openCam(v).then(s => { if (end) { s(); return; } stop = s; $('#sm', w).hidden = true; $('#sh', w).disabled = false; }).catch(e => { const no = refused(e), b = $('#sh', w); $('#sm', w).textContent = no ? '카메라를 쓰도록 허락해 주세요' : window.GG ? '카메라를 켜지 못했어요. 카메라를 쓰는 다른 앱을 닫고 다시 해 주세요' : '이 화면에서는 카메라를 쓸 수 없어요. 휴대폰 앱에서 열어 주세요'; if (no && window.GG?.settings) { b.disabled = false; b.textContent = '앱 권한 열기'; b.onclick = () => window.GG.settings(); } });
    $('#sh', w).onclick = () => { if (!v.videoWidth) return; const c = shot(v, v.clientWidth, v.clientHeight); off(); closeSheet(); done(c); };
  });
}
export async function addPhoto(v, t) { const c = await snap(t); if (!c) return false; const id = 'p' + Date.now().toString(36); try { await putPhoto(id, c); } catch { toast('사진을 저장하지 못했어요. 남은 공간을 확인해 주세요'); return false; } (v.r.ph ||= []).push({ id, t, at: Date.now() }); save(); nav.refresh('trip'); return true; }
// 사진 줄: 누르면 크게 보고 지울 수 있다
export const photos = (v, f) => { const L = (v.r.ph || []).filter(f || (() => true)); return L.length ? `<div class="hs phs">${L.map(p => `<button data-ph="${p.id}"><img alt="${esc(p.t)}"><span>${esc(p.t)}</span></button>`).join('')}</div>` : ''; };
export function bindPhotos(el, v, re) { $$('[data-ph]', el).forEach(async b => { const u = await photoUrl(b.dataset.ph); if (u) { const i = $('img', b); i.onerror = () => b.remove(); i.src = u; } b.onclick = () => { const p = v.r.ph.find(q => q.id === b.dataset.ph); if (!p) return; const w = sheet(`<h2>${esc(p.t)}</h2><img src="${u}" alt="" style="width:100%;max-height:62vh;object-fit:contain;border-radius:16px;display:block;margin-top:12px;background:var(--sf)"><div class="btns"><button class="btn line" id="rm">지우기</button><button class="btn" data-act="closeSheet">닫기</button></div>`); $('#rm', w).onclick = () => { delPhoto(p.id); v.r.ph = v.r.ph.filter(q => q !== p); save(); closeSheet(); re(); nav.refresh('trip'); }; }; }); }

// ---------------------------------------------------------------- 눈으로 볼 것
export function eye(el, arg) {
  const v = get(arg); if (!v) { lost(); return; } const draw = () => {
    const e = v.r.eye ||= {}, s = eyeSum(v); el.innerHTML = nhead('눈으로 볼 것') + `<section class="sec" style="padding-top:4px"><p class="sub">돌아다니며 하나씩 눌러 주세요. 사진은 집주인이나 사는 분께 먼저 여쭙고 찍으세요</p><div class="ey0"><i style="width:${s.done / EYES.length * 100}%"></i></div></section>${EYES.map(([k, t, h]) => `<section class="sec ey"><div class="hd"><h2>${t}</h2><button class="ib" data-cam="${k}" aria-label="${t} 사진 찍기"><svg class="ic" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.500-2.500h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.500"/></svg></button></div><p class="sub sm">${h}</p><div class="ey3" role="radiogroup" aria-label="${t}">${[1, 2, 3].map(q => `<button role="radio" aria-checked="${e[k] === q}" data-e="${k}" data-q="${q}" class="${LV[q][1]}">${LV[q][0]}</button>`).join('')}</div>${photos(v, p => p.t === t)}</section>`).join('')}<section class="sec"><h2>메모</h2><textarea class="box" id="mm" placeholder="예) 작은방 창이 뻑뻑함, 관리비 25만원이라고 함" style="margin-top:10px">${esc(v.memo || '')}</textarea><button class="btn" data-act="back" style="margin-top:14px">기록으로</button></section>`;
    $$('[data-e]', el).forEach(b => b.onclick = () => { const k = b.dataset.e, q = +b.dataset.q; e[k] = e[k] === q ? 0 : q; $$(`[data-e=${k}]`, el).forEach(z => z.setAttribute('aria-checked', e[k] === +z.dataset.q)); $('.ey0 i', el).style.width = eyeSum(v).done / EYES.length * 100 + '%'; save(); nav.refresh('trip'); window.GG?.haptic?.(); }); $$('[data-cam]', el).forEach(b => b.onclick = async () => { if (await addPhoto(v, EYES.find(q => q[0] === b.dataset.cam)[1])) { const y = el.scrollTop; draw(); el.scrollTop = y; } }); $('#mm', el).oninput = q => { v.memo = q.target.value.slice(0, 1000); save(); }; bindPhotos(el, v, draw);
  }; draw();
}

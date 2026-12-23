// 첫 화면: 지금 급매(도시·카드·목록)가 먼저, 그 아래 팔린 값, 집값 흐름, 도구, 관심 단지, 정해진 일, 정확도
import { DB, regionIndex, gOf, mlabs, ymOf, recapYear } from '../data.js';
import { $, $$, esc, ic, mark, lineChart, treemap, heat, pct, cls, won, wonS, n, seg, spark, toast, odo, seen } from '../ui.js';
import { acts, on, nav } from '../nav.js';
import { S, save, byKey, typeOf } from '../store.js';
import { sigScore, josa, short, ago } from '../parts.js';
import { CAL, NEWS, SRC } from '../facts.js';
import { art, thumb, i3 } from '../art.js';
import { heroScroll, setSky, sky } from './mapview.js';
import { heroHTML, hero, flowHTML, flow } from './now.js';
import { FR } from '../fresh.js';
import { read, stop, talking } from '../voice.js';

let rg = 0, span = 72, sk = 'low';
export const SIG = { low: [], hi: [], je: [] };
const RN = ['서울', '경기', '인천']; let ix = {}; export const resetIx = () => { ix = {}; };
const idx = r => ix[r] || (ix[r] = regionIndex(g => g.sd === r));

export function headline(r) {
  const v = idx(r), m1 = v[71] / v[70] - 1, m3 = v[71] / v[68] - 1, m2 = v[70] / v[69] - 1, a = RN[r];
  if (Math.abs(m3) < .012) return m1 < -.003 && m2 > 0 ? `${a} 집값이\n오름을 멈췄어요` : `${a} 집값,\n석 달째 제자리예요`;
  if (m3 > 0) return m1 < -.002 ? `${a}, 오르던 집값이\n한풀 꺾였어요` : `${josa(a, '은', '는')} 석 달 동안\n${(m3 * 100).toFixed(1)}% 올랐어요`;
  return m1 > .002 ? `${a}, 내리던 집값이\n버티기 시작했어요` : `${josa(a, '은', '는')} 석 달 동안\n${(-m3 * 100).toFixed(1)}% 내렸어요`;
}
export function movers(r) { const s = DB.G.filter(g => g.v12 > 700 && (r == null || g.sd === r)).sort((a, b) => b.m3 - a.m3); return { up: s.slice(0, 5), dn: s.slice(-5).reverse() }; }
const line = r => { const m = movers(r), u = m.up[0], d = m.dn[0]; if (d.m3 < 0 && u.m3 > 0) return `석 달 동안 ${josa(short(d), '은', '는')} ${pct(d.m3)}, ${josa(short(u), '은', '는')} ${pct(u.m3)}. 같은 ${RN[r]}인데 이렇게 갈렸어요.`; return `가장 많이 오른 곳은 ${short(u)} ${pct(u.m3)}, 덜 오른 곳은 ${short(d)} ${pct(d.m3)}예요.`; };
const pc = x => (Math.abs(x) * 100).toFixed(1).replace('.0', '') + '퍼센트', ud = x => `${pc(x)} ${x < 0 ? '내렸어요' : '올랐어요'}`;
export function brief(r) { const m = movers(r), a = movers(null).up[0], v = idx(r), s = topSig('low', 1, x => DB.G[DB.C[DB.T[x[0]].c].g].sd === r)[0], t = s && DB.T[s[0]], c = t && DB.C[t.c], u = m.up[0], d = m.dn[0]; return [`${headline(r).replace('\n', ' ')}.`, `한 해 전보다는 ${ud(v[71] / v[59] - 1)}.`, `${RN[r]}에서 석 달 동안 가장 많이 오른 곳은 ${josa(short(u), '이에요', '예요')}. ${ud(u.m3)}.`, d.m3 < 0 ? `${josa(short(d), '은', '는')} ${pc(d.m3)} 내려 가장 약했어요.` : `가장 덜 오른 곳은 ${josa(short(d), '으로', '로')}, ${pc(d.m3)}예요.`, a !== u ? `수도권 전체로 넓히면 ${josa(short(a), '이', '가')} ${pc(a.m3)}로 가장 뜨거웠어요.` : '', c ? `눈에 띄는 거래도 있었어요. ${gOf(c).s} ${c.n} ${Math.round(t.a)}제곱미터가 ${wonS(s[2])}에 팔렸는데, 그때 시세보다 ${Math.round(-s[4] / 10)}퍼센트 낮은 값이에요.` : '', '국토교통부에 신고된 실거래로 정리했어요.'].filter(Boolean); }

const FEAT = [['recap', 'f1', 'Y 집값\n결산', '한 해를 1분짜리 이야기로 넘겨 보세요', 'trophy'], ['tm', 'f2', '집값\n타임머신', '6년 동안 도시가 솟고 꺼지는 모습', 'time'], ['deck', 'f3', '넘기면서\n집 고르기', '좋으면 오른쪽, 아니면 왼쪽', 'deck'], ['t-read', 'f4', '이 매물,\n비싼가요?', '문자를 붙여넣으면 바로 답해요', 'read'], ['cmap', 'f5', '내 직장에서\n몇 분?', '출퇴근 시간으로 물든 지도', 'map']];
const QUICK = [['t-loan', 'loan', '얼마까지\n살 수 있나'], ['t-sell', 'sell', '언제 팔까'], ['t-swap', 'swap', '갈아타기'], ['t-fee', 'fee', '복비 깎기'], ['t-safe', 'safe', '전세 안전'], ['t-auction', 'auction', '경매\n입찰가'], ['t-note', 'note', '임장 노트'], ['t-quant', 'quant', '단지\n줄 세우기']];

export function render(el) {
  el.innerHTML = `<header class="top" style="margin-bottom:calc(-60px - var(--st))"><span class="brand" style="color:#FFF6EE">${mark(30, 'currentColor')}<span>근거지</span></span><button class="ib" data-act="hsky" id="skb" aria-label="하늘 시간 바꾸기"></button><button class="ib" data-act="go" data-to="find-complex" aria-label="단지 찾기">${ic('search')}</button><button class="ib" data-act="go" data-to="alerts" aria-label="알림">${ic('bell')}<i class="dot" id="bell" hidden></i></button></header>
  <div class="ptr" id="ptr" aria-hidden="true"><i></i></div>${heroHTML()}
  <div class="flow"><div id="upd"></div>${flowHTML()}
  <div class="tt"><div><h2>최근에 이 값으로 팔렸어요</h2><p class="sub sm" id="nws">이미 끝난 실제 계약이에요</p></div><button class="more" data-act="go" data-to="signals">모두${ic('go', 16)}</button></div>
  <div style="padding:14px 14px 0">${seg('sk', [['low', '시세보다 싸게'], ['hi', '최고가'], ['je', '싼 전세']], sk)}</div><div class="cards" id="sig"></div>
  <section class="sec" id="trd"><div class="rp lt" role="group" aria-label="지역">${RN.map((x, i) => `<button data-act="hrg" data-i="${i}">${x}</button>`).join('')}</div><div style="display:flex;gap:14px;align-items:flex-start"><h2 id="th" style="flex:1;font-size:25px;white-space:pre-line;letter-spacing:-.05em"></h2><button class="play" data-act="brief" id="bpl" aria-label="집값 소식 듣기" style="flex:none"></button></div><p class="sub sm" id="hs" aria-live="polite" style="margin-top:8px"></p><div class="tri" style="grid-template-columns:1fr 1fr"><div><small>지난 1년</small><b id="h1"></b></div><div><small>최근 석 달</small><b id="h3"></b></div></div><div style="margin-top:18px">${seg('span', [[12, '1년'], [36, '3년'], [72, '6년']], span)}</div><div id="ch" style="margin-top:18px"></div><p class="note" style="margin-top:8px">${ymOf(0)[0]}년 ${ymOf(0)[1]}월을 100으로 맞춘 지수예요</p></section>
  <section class="sec"><h2>석 달 사이 갈린 동네</h2><p class="sub sm">클수록 거래가 많은 곳이에요. 누르면 열려요</p><div class="tm" id="tm"></div><div class="lgt" style="margin-top:12px"><span class="dn">내림 −6%</span><span>제자리</span><span class="up">오름 +6%</span></div></section>
  <div class="cards" style="margin-top:10px">${FEAT.map(f => `<button class="feat ${f[1]}" data-act="feat" data-k="${f[0]}"><b>${f[2].replace('Y', recapYear())}</b><p>${f[3]}</p><img src="img/${f[4]}.webp" alt="" width="158" height="158" loading="lazy" decoding="async"></button>`).join('')}</div>
  <div class="bento">${QUICK.map(q => `<button data-act="go" data-to="${q[0]}">${i3(q[1], '')}<span style="white-space:pre-line">${q[2]}</span></button>`).join('')}</div>
  <section class="sec" id="wsec"></section>
  <section class="sec"><h2>날짜가 정해진 일</h2><p class="sub sm" style="margin-bottom:6px">집을 사고팔 때를 가르는 날이에요</p><div id="cal"></div></section>
  <section class="sec"><div class="hd"><h2>정부가 내놓은 소식</h2><button class="more" data-act="go" data-to="news">모두${ic('go', 16)}</button></div><div id="nw"></div></section>
  <section class="sec" id="acc"></section>
  <section class="sec open" style="padding:24px 22px 30px"><p class="note" style="margin:0">${SRC.map(s => `${s[0]}: ${s[1]}${s[2] ? ` (${s[2]})` : ''}`).join('<br>')}</p><p class="note">시세는 신고된 실거래로 계산한 값이라 실제 계약값과 다를 수 있어요. 사고팔라는 권유가 아니에요. 건물 그림은 세대수와 층수로 그린 상상도예요.</p><button class="more" style="margin:8px 0 0 -6px" data-act="go" data-to="prefs">화면과 자료 설정${ic('go', 16)}</button></section></div>`;
  $('#span', el).addEventListener('seg', e => { span = +e.detail; chart(el); }); $('#sk', el).addEventListener('seg', e => { sk = e.detail; sig(el); });
  const H = $('#hero', el); el.addEventListener('scroll', () => { const y = el.scrollTop, h = H.offsetHeight; if (y < h * 1.3) { heroScroll(y, h); const k = Math.min(1, y / (h * .52)); H.style.opacity = 1 - k; H.style.transform = `translateY(${(y * .30).toFixed(1)}px) scale(${(1 - k * .07).toFixed(3)})`; $('.brand', el).style.color = y > 220 ? 'var(--ink)' : '#FFF6EE'; } }, { passive: true });
  hero(el, true); flow(el); trend(el); sig(el); tm(el); chart(el); watch(el); cal(el); news(el); acc(el); skyBtn(); playBtn(); FR.pull(el);
}
const SK = [['', '지금'], ['dawn', '새벽'], ['day', '한낮'], ['dusk', '노을'], ['night', '밤']], SI = { dawn: '<circle cx="12" cy="15" r="4"/><path d="M3 19h18M12 5v3M5 9l2 2M19 9l-2 2"/>', day: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700"/>', dusk: '<path d="M7 17a5 5 0 0110 0M3 17h18M7 21h10M12 4v5M9 7l3 3 3-3"/>', night: '<path d="M20 14.500A8.500 8.500 0 019.500 4 8.500 8.500 0 1020 14.500z"/>' };
function skyBtn() { const b = $('#skb'); if (b) b.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true">${SI[sky()]}</svg>`; }
const playBtn = () => { const b = $('#bpl'); if (!b) return; b.classList.toggle('on', !!talking.on); b.setAttribute('aria-label', talking.on ? '그만 듣기' : '오늘 소식 듣기'); b.innerHTML = talking.on ? '<span><i></i><i></i><i></i></span>' : '<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="13.500" width="4.500" height="6.500" rx="2" fill="currentColor"/><rect x="16.500" y="13.500" width="4.500" height="6.500" rx="2" fill="currentColor"/></svg>'; };
function trend(el) {
  const v = idx(rg); $('#th', el).textContent = headline(rg); $('#hs', el).textContent = line(rg); $$('#trd [data-i]', el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === rg));
  const y = v[71] / v[59] - 1, m = v[71] / v[68] - 1; odo($('#h1', el), pct(y)); odo($('#h3', el), pct(m));
}
function chart(el) { const v = idx(rg), L = mlabs(), b = v[0] / 100; lineChart($('#ch', el), { series: [{ n: RN[rg], c: 'var(--nok)', v: v.slice(72 - span).map(x => x / b) }], labels: L.slice(72 - span), fmt: x => x.toFixed(1), h: 196, ticks: 3 }); }
export const topSig = (kind, k = 5, f) => { const per = {}; return SIG[kind].filter(r => r[1] <= 45 && (!f || f(r))).sort((a, b) => sigScore(b, kind) - sigScore(a, kind)).filter(r => { const c = DB.T[r[0]].c, g = DB.C[c].g; if (per['c' + c]) return false; per['c' + c] = 1; per[g] = (per[g] || 0) + 1; return per[g] <= 1; }).slice(0, k); };
export const deal = (r, kind) => { const t = DB.T[r[0]], c = DB.C[t.c]; return `<button class="deal" data-act="cx" data-c="${c.i}" data-t="${t.i}" data-f="${r[3]}"><span class="pic" style="display:block">${art(c, 238, 148, { floor: r[3] })}<span class="off">${kind === 'hi' ? '6년 최고가' : `${kind === 'je' ? '전세 ' : ''}${pct(r[4] / 1000, 0)}`}</span></span><span class="bd" style="display:block"><b>${esc(c.n)}</b><small>${esc(gOf(c).s)}, ${Math.round(t.a)}㎡ ${r[3]}층</small><span class="p" style="display:block">${wonS(r[2])}</span><small>${ago(r[1])} 계약${r[5] ? ', 등기까지 끝남' : ''}</small></span></button>`; };
export function sig(el) { const b = $('#sig', el); if (!b) return; b.innerHTML = SIG[sk].length ? topSig(sk, 8).map(r => deal(r, sk)).join('') : '<p class="empty">거래를 읽는 중이에요</p>'; b.scrollLeft = 0; }
function tm(el) {
  const b = $('#tm', el), W = Math.max(280, Math.min(520, el.clientWidth || 390) - 68), H = Math.round(Math.min(460, W * 1.2)); b.style.height = H + 'px'; const G = 2.5;
  b.innerHTML = treemap(DB.G.filter(g => g.v12 > 250).map(g => ({ w: Math.pow(g.v12, .82), g })), W, H).map((o, i) => { const h = heat(o.g.m3), nm = short(o.g), w = o.W - G, hh = o.H - G, fit = w > nm.length * 11.5 + 17 && hh > 28; return `<button class="${h.w ? 'w' : ''}" style="left:${(o.x + G / 2).toFixed(1)}px;top:${(o.y + G / 2).toFixed(1)}px;width:${w.toFixed(1)}px;height:${hh.toFixed(1)}px;border-radius:${Math.min(14, w / 3, hh / 3).toFixed(0)}px;background:${h.bg}" data-act="go" data-to="g-${o.g.i}" aria-label="${esc(o.g.n)} 석 달 ${pct(o.g.m3)}">${fit ? `${esc(nm)}${hh > 40 && w > 52 ? `<small>${pct(o.g.m3)}</small>` : ''}` : ''}</button>`; }).join('');
  const k = $$('button', b); k.forEach(x => { x.style.scale = '.4'; x.style.opacity = 0; x.style.transition = 'scale .7s var(--spring),opacity .4s,transform .35s var(--spring)'; }); seen(b, () => k.forEach((x, i) => { x.style.transitionDelay = i * 13 + 'ms'; x.style.scale = ''; x.style.opacity = ''; setTimeout(() => { x.style.transitionDelay = ''; }, 1600); }), .12);
}
export function watch(el) {
  const b = $('#wsec', el); if (!b) return; const L = S.watch.map(w => { const c = byKey(w.k); return c && { w, c, t: typeOf(c, w.a) }; }).filter(Boolean);
  b.innerHTML = `<div class="hd"><h2>지켜보는 단지</h2>${L.length ? `<button class="more" data-act="tab" data-to="mine">관리${ic('go', 16)}</button>` : ''}</div>` + (L.length ? L.slice(0, 6).map(({ w, c, t }) => { const g = gOf(c); return `<button class="row" data-act="cx" data-c="${c.i}" data-t="${t.i}">${thumb(c)}<span class="g"><span class="t">${esc(c.n)}</span><span class="s" style="display:block">${esc(gOf(c).s)} ${Math.round(t.a)}㎡, 석 달 <span class="${cls(g.m3)}">${pct(g.m3)}</span></span></span><span class="r"><b>${wonS(t.est || t.je)}</b></span></button>`; }).join('') : `<div class="empty">마음에 드는 단지에서 별을 누르면 여기 모이고, 새 거래가 신고되면 알려 드려요. 몇 개든 담을 수 있어요.</div><div class="btns"><button class="btn soft" data-act="feat" data-k="deck">넘기면서 고르기</button><button class="btn soft" data-act="go" data-to="find-complex">이름으로 찾기</button></div>`);
}
function cal(el) { const now = Date.now(); $('#cal', el).innerHTML = CAL.map(([d, t, s, k]) => { const x = Math.ceil((new Date(d + 'T00:00:00+09:00') - now) / 864e5); if (x < -3) return ''; const [y, m, day] = d.split('-'); return `<button class="row" ${k ? `data-act="calgo" data-k="${k}"` : 'style="cursor:default"'}><span style="flex:none;width:52px;height:56px;border-radius:17px;background:var(--sf);display:grid;place-content:center;text-align:center;line-height:1.15"><b style="font-size:17px;font-weight:860;letter-spacing:-.05em">${+m}.${+day}</b><small style="font-size:11px;color:var(--ink3)">${y}</small></span><span class="g"><span class="t">${t}</span><span class="s" style="display:block">${s}</span></span><span class="tag ${x < 30 ? 'w' : ''}">${x <= 0 ? '오늘' : x > 99 ? Math.round(x / 30) + '달 뒤' : x + '일 뒤'}</span></button>`; }).slice(0, 5).join(''); }
export const newsRow = x => `<a class="row" href="${x.u}" target="_blank" rel="noopener" style="text-decoration:none"><span class="g"><span class="t" style="font-weight:660">${esc(x.t)}</span><span class="s" style="display:block">국토교통부, ${+x.d.slice(0, 2)}월 ${+x.d.slice(3)}일</span></span><span class="tag">${x.k}</span></a>`;
function news(el) { $('#nw', el).innerHTML = NEWS.slice(0, 3).map(newsRow).join(''); }
function acc(el) {
  const b = DB.bt, R = [['높음', b.hi], ['보통', b.mid], ['낮음', b.lo]], k = 64 / 11, r1 = b.med * k, r2 = b.p80 * k;
  $('#acc', el).innerHTML = `<h2>이 시세, 얼마나 맞을까요</h2><p class="sub sm">두 달을 가려 놓고 실제 거래 ${n(b.n)}건을 맞혀 봤어요</p><div class="aim"><svg viewBox="0 0 148 148" width="148" height="148" role="img" aria-label="절반은 ${b.med}% 안, 열에 여덟은 ${b.p80}% 안"><circle cx="74" cy="74" r="70" fill="var(--sf)"/><circle cx="74" cy="74" r="${r2.toFixed(1)}" fill="none" stroke="var(--c3)" stroke-width="1.500" stroke-dasharray="3 5" class="fa"/><circle cx="74" cy="74" r="${r2.toFixed(1)}" fill="var(--c2)" opacity=".20"/><circle cx="74" cy="74" r="${r1.toFixed(1)}" fill="url(#gr)"/><circle cx="74" cy="74" r="${r1.toFixed(1)}" fill="var(--c2)" class="pu" opacity=".4"/><circle cx="74" cy="74" r="4" fill="#fff"/></svg><div><p style="line-height:1.4"><small class="sub" style="display:block">절반은 이 안에 들어와요</small><b style="font-size:29px;font-weight:900;letter-spacing:-.06em">±${b.med}%</b></p><p style="line-height:1.4;margin-top:10px"><small class="sub" style="display:block">열에 여덟은</small><b style="font-size:22px;font-weight:860;letter-spacing:-.05em">±${b.p80}%</b></p></div></div>
  <div class="tri">${R.map(([t, v]) => `<div><small>믿음 ${t}</small><b>±${v[1]}%</b></div>`).join('')}</div>`;
}
on({
  calgo: d => d.k === 'map' ? nav.tab('map') : nav.push('t-' + (d.k === 'loan' ? 'loan' : 'sell')), hrg: d => { rg = +d.i; const el = $('#t-today'); if (talking.on) { stop(); playBtn(); } trend(el); chart(el); },
  hsky: () => { const i = SK.findIndex(x => x[0] === (S.sky || '')), k = SK[(i + 1) % SK.length]; setSky(k[0]); skyBtn(); toast(k[0] ? `하늘을 ${k[1]}으로 바꿨어요`.replace('노을으로', '노을로') : '하늘이 지금 시간을 따라가요'); },
  feat: d => { if (d.k === 'tm' || d.k === 'cmap') { nav.tab('map'); nav.mapMode(d.k === 'tm' ? 'tm' : 'time'); } else nav.push(d.k); },
  brief: () => { const el = $('#t-today'), p = $('#hs', el); if (talking.on) { stop(); p.textContent = line(rg); playBtn(); return; } read(brief(rg), t => { p.textContent = t; p.animate?.([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' }); playBtn(); }, () => { p.textContent = line(rg); playBtn(); }); playBtn(); },
});

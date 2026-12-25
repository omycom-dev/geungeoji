// 첫 화면: 지금 급매 목록이 먼저, 그 아래 자주 쓰는 것, 매물 견주기, 줍줍, 지켜보는 단지, 시장 요약. 자세한 시장 이야기는 market 화면에 모은다
import { DB, regionIndex, gOf, mlabs, ymOf, recapYear } from '../data.js';
import { $, $$, esc, ic, mark, lineChart, treemap, heat, pct, cls, won, wonS, off, pyeong, n, seg, spark, odo, seen, nhead } from '../ui.js';
import { on, nav } from '../nav.js';
import { S, byKey, typeOf } from '../store.js';
import { sigScore, josa, short, ago } from '../parts.js';
import { CAL, NEWS } from '../facts.js';
import { art, thumb, i3 } from '../art.js';
import { heroScroll, heroNow, isDead } from './mapview.js';
import { heroHTML, hero, flowHTML, flow2HTML, flow } from './now.js';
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

const FEAT = [['recap', 'Y 집값\n결산', '한 해를 1분짜리 이야기로'], ['look', '사기 전에\n창밖부터', '층을 고르면 그 높이의 전망을 보여 줘요'], ['budget', '이 돈이면\n어디까지?', '돈을 밀면 살 수 있는 동네가 열려요'], ['sun', '해는 하루\n몇 시간?', '계절마다 해 드는 시간을 셈해요'], ['tm', '집값\n타임머신', '6년 동안 오르내린 값을 지도로'], ['cmap', '내 직장에서\n몇 분?', '출퇴근 시간으로 물든 지도'], ['deck', '넘기면서\n집 고르기', '좋으면 오른쪽, 아니면 왼쪽']];
const QUICK = [['t-read', 'read', '매물 판독'], ['t-loan', 'loan', '대출 한도'], ['t-auction', 'auction', '입찰가 계산'], ['t-fee', 'fee', '복비 깎기'], ['t-sell', 'sell', '팔 때 세금'], ['t-swap', 'swap', '갈아타기'], ['t-safe', 'safe', '전세 안전'], ['find', 'want', '말로 찾기']];
const src = () => `<p class="note" style="margin:0">실거래가 국토교통부, 경매 대한민국 법원, 청약 한국부동산원, 지도 OpenStreetMap과 코페르니쿠스 위성사진</p><p class="note">시세는 신고된 실거래로 계산한 값이라 실제 계약값과 다를 수 있어요. 사고팔라는 권유가 아니에요.</p>`;

export function render(el) {
  el.innerHTML = `<header class="top"><span class="brand">${mark(28, 'currentColor')}<span>근거지</span></span><button class="ib" data-act="go" data-to="find-complex" aria-label="단지 찾기">${ic('search')}</button><button class="ib" data-act="go" data-to="alerts" aria-label="알림">${ic('bell')}<i class="dot" id="bell" hidden></i></button></header>
  <div class="ptr" id="ptr" aria-hidden="true"><i></i></div>${heroHTML()}
  <div class="flow"><div id="upd"></div>${flowHTML()}
  <section class="sec" style="padding-bottom:16px"><div class="hd" style="margin-bottom:10px"><h2>자주 쓰는 도구</h2><button class="more" data-act="tab" data-to="tools">모두${ic('go', 17)}</button></div><div class="bento">${QUICK.map(q => `<button data-act="${q[0] === 'find' ? 'tab' : 'go'}" data-to="${q[0]}">${i3(q[1], '')}<span>${q[2]}</span></button>`).join('')}</div></section>
  ${flow2HTML()}
  <section class="sec" id="wsec"></section>
  <section class="sec" id="mk"></section>
  <section class="sec" style="padding-left:0;padding-right:0"><h2 style="padding:0 var(--px)">구경하기</h2><div class="cards">${FEAT.filter(f => !isDead() || (f[0] !== 'look' && f[0] !== 'sun')).map(f => `<button class="feat" data-act="feat" data-k="${f[0]}" style="background-image:url(img/f-${f[0]}.webp)"><b>${f[1].replace('Y', recapYear())}</b><p>${f[2]}</p></button>`).join('')}</div></section>
  <section class="sec open" style="padding-top:22px">${src()}<button class="more" style="margin:8px 0 0 -6px" data-act="go" data-to="prefs">화면과 자료 설정${ic('go', 17)}</button></section></div>`;
  const H = $('#hero', el), T0 = $('.top', el), K = ['#hl', '#cnt', '.frs'].map(k => $(k, H)); el.addEventListener('scroll', () => { const y = el.scrollTop, h = H.offsetHeight; if (y >= h * 1.3) return; heroScroll(y, h); H.style.opacity = 1 - Math.min(1, y / (h * .7)); const b = T0.offsetHeight - 15; for (const e of K) e.style.opacity = y > 0 ? Math.max(0, Math.min(1, (e.offsetTop - y - b) / 15)) : ''; }, { passive: true }); // 글은 위쪽 막대에 닿기 전에 걷혀 로고와 겹치지 않는다
  hero(el, true); flow(el); summary(el); watch(el); FR.pull(el);
}
// 시장 요약 세 줄. 누르면 자세한 화면이 열린다
function summary(el) {
  const b = $('#mk', el); if (!b) return; b.innerHTML = `<div class="hd"><h2>집값 흐름</h2><button class="more" data-act="go" data-to="market">자세히${ic('go', 17)}</button></div><p class="sub sm" style="margin-bottom:6px">석 달 동안 얼마나 움직였는지예요</p>${RN.map((x, r) => { const v = idx(r), m = v[71] / v[68] - 1; return `<button class="mkr" data-act="go" data-to="market-${r}"><b>${x}</b>${spark(v.slice(47), 150, 34)}<span class="r"><b class="${cls(m)}">${pct(m)}</b></span></button>`; }).join('')}`;
}
export function market(el, arg) {
  if (arg !== '') rg = +arg || 0;
  el.innerHTML = nhead('집값 흐름') + `<section class="sec" id="trd"><div class="rp" role="group" aria-label="지역">${RN.map((x, i) => `<button data-act="hrg" data-i="${i}">${x}</button>`).join('')}<button class="flt" data-act="brief" id="bpl"></button></div><h2 id="th" style="font-size:24px;margin-top:20px;white-space:pre-line"></h2><p class="sub" id="hs" aria-live="polite" style="margin-top:6px"></p><div class="tri" style="grid-template-columns:1fr 1fr"><div><small>지난 1년</small><b id="h1"></b></div><div><small>최근 석 달</small><b id="h3"></b></div></div><div style="margin-top:20px">${seg('span', [[12, '1년'], [36, '3년'], [72, '6년']], span)}</div><div id="ch" style="margin-top:16px"></div><p class="note" style="margin-top:8px">${ymOf(0)[0]}년 ${ymOf(0)[1]}월을 100으로 맞춘 지수예요</p></section>
  <section class="sec" style="padding-left:0;padding-right:0"><div class="hd" style="padding:0 var(--px)"><h2>최근에 이 값으로 팔렸어요</h2><button class="more" data-act="go" data-to="signals">모두${ic('go', 17)}</button></div><p class="sub sm" style="padding:0 var(--px) 12px">이미 끝난 실제 계약이에요</p><div style="padding:0 var(--px)">${seg('sk', [['low', '시세보다 싸게'], ['hi', '최고가'], ['je', '싼 전세']], sk)}</div><div class="cards" id="sig"></div></section>
  <section class="sec"><h2>석 달 사이 갈린 동네</h2><p class="sub sm">클수록 거래가 많은 곳이에요. 누르면 열려요</p><div class="tm" id="tm"></div><div class="lgt" style="margin-top:12px"><span class="dn">내림 −6%</span><span>제자리</span><span class="up">오름 +6%</span></div></section>
  <section class="sec"><h2>날짜가 정해진 일</h2><p class="sub sm" style="margin-bottom:6px">집을 사고팔 때를 가르는 날이에요</p><div id="cal"></div></section>
  <section class="sec"><div class="hd"><h2>정부가 내놓은 소식</h2><button class="more" data-act="go" data-to="news">모두${ic('go', 17)}</button></div><div id="nw"></div></section>
  <section class="sec" id="acc"></section><section class="sec open" style="padding-top:22px">${src()}</section>`;
  $('#span', el).addEventListener('seg', e => { span = +e.detail; chart(el); }); $('#sk', el).addEventListener('seg', e => { sk = e.detail; sig(el); });
  trend(el); sig(el); tm(el); chart(el); cal(el); news(el); acc(el); playBtn(); el._off = () => { if (talking.on) stop(); };
}
const playBtn = () => { const b = $('#bpl'); if (!b) return; b.setAttribute('aria-pressed', !!talking.on); b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="13.500" width="4.500" height="6.500" rx="2" fill="currentColor"/><rect x="16.500" y="13.500" width="4.500" height="6.500" rx="2" fill="currentColor"/></svg>' + (talking.on ? '그만 듣기' : '듣기'); };
function trend(el) {
  const v = idx(rg); $('#th', el).textContent = headline(rg); $('#hs', el).textContent = line(rg); $$('#trd [data-i]', el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === rg));
  const y = v[71] / v[59] - 1, m = v[71] / v[68] - 1; odo($('#h1', el), pct(y)); odo($('#h3', el), pct(m));
}
function chart(el) { const v = idx(rg), L = mlabs(), b = v[0] / 100; lineChart($('#ch', el), { series: [{ n: RN[rg], c: 'var(--plum)', v: v.slice(72 - span).map(x => x / b) }], labels: L.slice(72 - span), fmt: x => x.toFixed(1), h: 196, ticks: 3 }); }
export const topSig = (kind, k = 5, f) => { const per = {}; return SIG[kind].filter(r => r[1] <= 45 && (!f || f(r))).sort((a, b) => sigScore(b, kind) - sigScore(a, kind)).filter(r => { const c = DB.T[r[0]].c, g = DB.C[c].g; if (per['c' + c]) return false; per['c' + c] = 1; per[g] = (per[g] || 0) + 1; return per[g] <= 1; }).slice(0, k); };
export const deal = (r, kind) => { const t = DB.T[r[0]], c = DB.C[t.c]; return `<button class="deal" data-act="cx" data-c="${c.i}" data-t="${t.i}" data-f="${r[3]}"><span class="pic" style="display:block">${art(c, 232, 104, { floor: r[3], calm: 1 })}</span><span class="bd" style="display:block"><b>${esc(c.n)}</b><small>${esc(gOf(c).s)}, ${pyeong(t.a)}평 ${r[3]}층, ${ago(r[1])}</small><span class="p" style="display:block">${kind === 'je' ? '<span style="font-size:15px;font-weight:600;color:var(--ink2)">전세 </span>' : ''}${won(r[2])}</span><small class="${kind === 'hi' ? '' : 'cut'}">${kind === 'hi' ? '6년 동안 가장 높은 값' : `${kind === 'je' ? '전세 시세' : '시세'}보다 ${off(r[4] / 1000)} 싸게`}</small></span></button>`; };
export function sig(el) { const b = $('#sig', el); if (!b) return; b.innerHTML = SIG[sk].length ? topSig(sk, 8).map(r => deal(r, sk)).join('') : '<p class="empty">거래를 읽는 중이에요</p>'; b.scrollLeft = 0; }
function tm(el) {
  const b = $('#tm', el), W = Math.max(280, Math.min(520, el.clientWidth || 390) - 68), H = Math.round(Math.min(460, W * 1.2)); b.style.height = H + 'px'; const G = 2.5;
  b.innerHTML = treemap(DB.G.filter(g => g.v12 > 250).map(g => ({ w: Math.pow(g.v12, .82), g })), W, H).map((o, i) => { const h = heat(o.g.m3), nm = short(o.g), w = o.W - G, hh = o.H - G, fit = w > nm.length * 11.5 + 17 && hh > 28; return `<button class="${h.w ? 'w' : ''}" style="left:${(o.x + G / 2).toFixed(1)}px;top:${(o.y + G / 2).toFixed(1)}px;width:${w.toFixed(1)}px;height:${hh.toFixed(1)}px;border-radius:${Math.min(14, w / 3, hh / 3).toFixed(0)}px;background:${h.bg}" data-act="go" data-to="g-${o.g.i}" aria-label="${esc(o.g.n)} 석 달 ${pct(o.g.m3)}">${fit ? `${esc(nm)}${hh > 40 && w > 52 ? `<small>${pct(o.g.m3)}</small>` : ''}` : ''}</button>`; }).join('');
  const k = $$('button', b); k.forEach(x => { x.style.scale = '.4'; x.style.opacity = 0; x.style.transition = 'scale .7s var(--spring),opacity .4s,transform .35s var(--spring)'; }); seen(b, () => k.forEach((x, i) => { x.style.transitionDelay = i * 13 + 'ms'; x.style.scale = ''; x.style.opacity = ''; setTimeout(() => { x.style.transitionDelay = ''; }, 1600); }), .12);
}
export function watch(el) {
  const b = $('#wsec', el); if (!b) return; const L = S.watch.map(w => { const c = byKey(w.k); return c && { w, c, t: typeOf(c, w.a) }; }).filter(Boolean);
  b.innerHTML = `<div class="hd"><h2>지켜보는 단지</h2>${L.length ? `<button class="more" data-act="tab" data-to="mine">관리${ic('go', 16)}</button>` : ''}</div>` + (L.length ? L.slice(0, 6).map(({ w, c, t }) => { const g = gOf(c); return `<button class="row" data-act="cx" data-c="${c.i}" data-t="${t.i}">${thumb(c)}<span class="g"><span class="t">${esc(c.n)}</span><span class="s" style="display:block">${esc(gOf(c).s)}, ${pyeong(t.a)}평, 석 달 <span class="${cls(g.m3)}">${pct(g.m3)}</span></span></span><span class="r"><b>${won(t.est || t.je)}</b></span></button>`; }).join('') : `<div class="empty">마음에 드는 단지에서 별을 누르면 여기 모이고, 새 거래가 신고되면 알려 드려요. 몇 개든 담을 수 있어요.</div><div class="btns"><button class="btn soft" data-act="feat" data-k="deck">넘기면서 고르기</button><button class="btn soft" data-act="go" data-to="find-complex">이름으로 찾기</button></div>`);
}
function cal(el) { const now = Date.now(); $('#cal', el).innerHTML = CAL.map(([d, t, s, k]) => { const x = Math.ceil((new Date(d + 'T00:00:00+09:00') - now) / 864e5); if (x < -3) return ''; const [y, m, day] = d.split('-'); return `<button class="row" ${k ? `data-act="calgo" data-k="${k}"` : 'style="cursor:default"'}><span style="flex:none;width:54px;height:56px;border-radius:14px;background:var(--sf);display:grid;place-content:center;text-align:center;line-height:1.2"><b style="font-size:17px;font-weight:740;letter-spacing:-.02em">${+m}.${+day}</b><small style="font-size:13px;color:var(--ink2)">${y}</small></span><span class="g"><span class="t">${t}</span><span class="s" style="display:block">${s}</span></span><span class="tag ${x < 30 ? 'w' : ''}">${x <= 0 ? '오늘' : x > 99 ? Math.round(x / 30) + '달 뒤' : x + '일 뒤'}</span></button>`; }).slice(0, 5).join(''); }
export const newsRow = x => `<a class="row" href="${x.u}" target="_blank" rel="noopener" style="text-decoration:none"><span class="g"><span class="t" style="font-weight:600">${esc(x.t)}</span><span class="s" style="display:block">국토교통부, ${+x.d.slice(0, 2)}월 ${+x.d.slice(3)}일</span></span><span class="tag">${x.k}</span></a>`;
function news(el) { $('#nw', el).innerHTML = NEWS.slice(0, 3).map(newsRow).join(''); }
function acc(el) {
  const b = DB.bt, R = [['높음', b.hi], ['보통', b.mid], ['낮음', b.lo]], k = 64 / 11, r1 = b.med * k, r2 = b.p80 * k;
  $('#acc', el).innerHTML = `<h2>이 시세, 얼마나 맞을까요</h2><p class="sub sm">지난 넉 달을 한 달씩 가려 놓고 실제 거래 ${n(b.n)}건을 맞혀 봤어요</p><div class="aim"><svg viewBox="0 0 148 148" width="148" height="148" role="img" aria-label="절반은 ${b.med}% 안, 열에 여덟은 ${b.p80}% 안"><circle cx="74" cy="74" r="70" fill="var(--sf)"/><circle cx="74" cy="74" r="${r2.toFixed(1)}" fill="var(--plum)" opacity=".18"/><circle cx="74" cy="74" r="${r1.toFixed(1)}" fill="var(--plum)"/><circle cx="74" cy="74" r="4" fill="var(--card)"/></svg><div><p style="line-height:1.4"><small class="sub" style="display:block">절반은 이 안에 들어와요</small><b style="font-size:27px;font-weight:800;letter-spacing:-.034em">±${b.med}%</b></p><p style="line-height:1.4;margin-top:10px"><small class="sub" style="display:block">열에 여덟은</small><b style="font-size:21px;font-weight:760;letter-spacing:-.03em">±${b.p80}%</b></p></div></div>
  <div class="tri">${R.map(([t, v]) => `<div><small>믿음 ${t}</small><b>±${v[1]}%</b></div>`).join('')}</div>`;
}
on({
  calgo: d => d.k === 'map' ? nav.tab('map') : nav.push('t-' + (d.k === 'loan' ? 'loan' : 'sell')), hrg: d => { rg = +d.i; const el = $('#trd')?.closest('.page'); if (!el) return; if (talking.on) { stop(); playBtn(); } trend(el); chart(el); },
  feat: d => { if (d.k === 'look' || d.k === 'sun') { const h = S.homes.map(x => [byKey(x.k), x.f]).find(x => x[0]), o = heroNow(), c = h ? h[0] : o?.key && byKey(o.key) || DB.C.reduce((a, b) => (b.n12 || 0) > (a.n12 || 0) ? b : a); nav.push(`${d.k}-${c.i}${d.k === 'look' ? '-' + (h?.[1] || o?.key && o.f || 12) : ''}`); } else if (d.k === 'tm' || d.k === 'cmap' || d.k === 'budget') { nav.tab('map'); nav.mapMode(d.k === 'cmap' ? 'time' : d.k); } else nav.push(d.k); },
  brief: () => { const p = $('#hs'); if (!p) return; if (talking.on) { stop(); p.textContent = line(rg); playBtn(); return; } read(brief(rg), t => { p.textContent = t; p.animate?.([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' }); playBtn(); }, () => { p.textContent = line(rg); playBtn(); }); playBtn(); },
});

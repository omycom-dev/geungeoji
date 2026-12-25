// 말로 찾기: 조건을 알아듣고, 고른 이유를 붙인다. 계산과 단지 질문도 여기서 답한다
import { DB, addr, gOf, conf, CONF } from '../data.js';
import { parse, search, chips, dropChip, reasons, mentions, money } from '../nlp.js';
import { talk, vagueName } from '../name.js';
import { feeMax, loanLimit, buyCost } from '../calc.js';
import { $, esc, ic, won, man, pct, cls, n, toast, pyeong, size, wonR } from '../ui.js';
import { nav, on, acts } from '../nav.js';
import { S } from '../store.js';
import { judge, stamp, worth, tagsOf, need, short, josa, cRow } from '../parts.js';
import { hasAI, ask, onAI, packet } from '../ai.js';
import { showResults } from './mapview.js';
import './today.js';
import './tools.js';
import '../art.js';

let el, log = [], lastQ = null, busy = null, dict = null; const hist = [];
const EX = ['내가 자본이 3억 있고 직장은 강남이야. 3인 가족이고 공원 가까운 경기도 집 찾아줘', '남편은 여의도, 아내는 판교 다녀요. 13억 이하 30평대', '현금 4억에 연봉 8천, 생애최초. 마곡까지 30분', '평촌에서 15억 이하 국평 대단지, 급매 위주로', '헬리오시티 84 28억이면 괜찮아?', '10억짜리 집 사면 복비랑 대출 얼마야?'];
export function render(root) {
  el = root; el.style.cssText = 'display:flex;flex-direction:column;padding-bottom:0;overflow:hidden';
  el.innerHTML = `<header class="top"><h1>찾기</h1><button class="more" id="fnew" data-act="fnew" style="margin:0 8px 0 0" hidden>새로 시작</button></header>
  <div id="flog" style="flex:1;overflow-y:auto;padding:6px var(--px) 18px;overscroll-behavior:contain;scrollbar-width:none"></div>
  <form id="fform" style="padding:8px 14px calc(var(--dock) + var(--sb) + 12px);position:relative"><div class="ask-in"><textarea id="fq" rows="1" placeholder="예산, 직장, 가족을 말하듯 적으세요" aria-label="찾는 조건"></textarea><button type="button" id="fmic" data-act="fmic" aria-label="말하기" style="background:var(--sf);color:var(--ink)" hidden><svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg></button><button type="submit" aria-label="찾기">${ic('up', 24)}</button></div></form>`;
  const q = $('#fq', el), grow = () => { q.style.height = 'auto'; q.style.height = Math.min(120, q.scrollHeight) + 'px'; }; q.addEventListener('input', grow);
  q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); } });
  const go = () => { const v = q.value.trim(); if (!v) return; q.value = ''; grow(); q.blur(); submit(v); }; $('#fform', el).addEventListener('submit', e => { e.preventDefault(); go(); });
  if (window.GG?.listen) $('#fmic', el).hidden = false; else window.claude?.use?.('dictation').then(d => { if (!d) return; dict = d; $('#fmic', el).hidden = false; let base = ''; d.onPartial(({ text }) => { q.value = (base + ' ' + text).trim(); grow(); }); d.onFinal(({ text }) => { base = (base + ' ' + text).trim(); q.value = base; grow(); }); d.onState(({ state }) => { $('#fmic', el).style.color = state === 'listening' ? 'var(--gam-t)' : ''; if (state === 'listening') base = q.value; }); }).catch(() => {});
  onAI(() => { if (!log.length) draw(); }); draw();
}
window.onSpeech = t => { const q = $('#fq'); if (q && t) { q.value = t; submit(t); q.value = ''; } };

export function submit(text) {
  const A = answer(text); log.push({ me: text }, A); hist.push({ role: 'user', content: text }); if (A.kind !== 'ai') hist.push({ role: 'assistant', content: A.plain || '결과를 보여 드렸어요.' }); draw(true); if (A.kind === 'ai') run(A);
}
const Qword = /어때|어떄|괜찮|사도|살까|비싸|비싼가|싼가|싼 ?거|적당|얼마|전망|오를까|내릴까|떨어질|비교|차이|좋아|나아|나은|어디가|맞아|\?|？/;
function answer(text) {
  const K = talk(text), O = mentions(text), C = O.length > Math.max(1, K.length) ? O : K.length ? K : O.filter(c => c.near > 0 || c.hit === c.k && c.k.length > 3), M = money(text), ar = /(\d{2,3})\s*(?:㎡|타입|제곱|m2)/.exec(text) || /(?:^|\s)(\d{2,3})(?=\s|$|이면|에)/.exec(text.replace(/\d+(\.\d+)?\s*(억|천|만|분|년|층|평|세대|인)/g, ' ')), py = /(\d{2,3})\s*평/.exec(text), fl = /(\d{1,2})\s*층/.exec(text);
  const ty = c => { const w = ar ? +ar[1] : py ? +py[1] * 2.5 : 0; const L = c.t.map(j => DB.T[j]).filter(t => t.est); if (!L.length) return DB.T[c.m]; return w ? L.sort((a, b) => Math.abs(a.a - w) - Math.abs(b.a - w))[0] : DB.T[c.m]; };
  if (C.length >= 2) { const L = C.slice(0, 3), z = !ar && !py && [84, 59, 74, 49, 114].find(a => L.every(c => c.t.some(j => DB.T[j].est && Math.abs(DB.T[j].a - a) < 4))); return { kind: 'cmp', L: L.map(c => [c, z ? c.t.map(j => DB.T[j]).filter(t => t.est).sort((a, b) => Math.abs(a.a - z) - Math.abs(b.a - z))[0] : ty(c)]) }; }
  if (C.length === 1 && (Qword.test(text) || M.length || text.length < 24)) { const t = ty(C[0]), p = M.length && !/전세|월세/.test(text) ? M[0].v / 10 : 0; return { kind: 'one', c: C[0], t, p, f: fl ? +fl[1] : 0 }; }
  if (M.length && /복비|중개|수수료|대출|취득세|세금|비용|얼마(나)? ?(들|필요|있어야)|드는 ?돈|필요한 ?돈/.test(text) && !/(찾아|추천|있는 집|집 있)/.test(text)) return { kind: 'calc', p: M[0].v, text, first: /생애|첫/.test(text), reg: !/비규제/.test(text) };
  if (!C.length && text.length < 24 && (Qword.test(text) || M.length)) { const w = vagueName(text); if (w) return { kind: 'where', n: w }; }
  const Q = parse(text); const only = (Q.g.length || Q.d.length || Q.sd != null) && !(Q.cash || Q.priceMax || Q.gapMax || Q.depMax || Q.moMax || Q.work.length || Q.near.length || Q.area || Q.age || Q.hh);
  if (only && Qword.test(text) && !/찾|추천|보여/.test(text)) { const two = [...new Set([...Q.g, ...Q.d.map(d => DB.D[d].g)])].slice(0, 3); if (two.length > 1 && !hasAI()) return { kind: 'regs', L: two.map(i => DB.G[i]) }; const g = Q.g.length ? DB.G[Q.g[0]] : Q.d.length ? DB.G[DB.D[Q.d[0]].g] : null; if (g && !hasAI()) return { kind: 'reg', g }; if (g) return { kind: 'ai', ctx: '', out: '' }; }
  let use = Q; if (lastQ) { const small = !(Q.cash || Q.priceMax || Q.depMax) || /말고|로 바꿔|바꾸|더 |만 |빼고|대신|추가/.test(text); if (small && Q.any) use = merge(lastQ, Q, text); }
  if (!use.any) { if (hasAI()) return { kind: 'ai', out: '' }; return { kind: 'none', text }; }
  if (!Q.any && lastQ) return hasAI() ? { kind: 'ai', out: '' } : { kind: 'none', text };
  return found(use);
}
function merge(a, b, text) { const q = structuredClone(a); if (/전세|월세|매매/.test(text)) { q.deal = b.deal; if (b.deal !== 'sale') { delete q.cash; delete q.priceMax; delete q.gapMax; } } for (const k of ['cash', 'priceMax', 'priceMin', 'gapMax', 'depMax', 'moMax', 'income', 'mins', 'area', 'areaT', 'family', 'hh', 'age', 'sub', 'park', 'noCor', 'first', 'sort']) if (b[k] != null) q[k] = b[k]; if (b.work.length) q.work = b.work; if (b.g.length || b.d.length || b.sd != null) { q.g = b.g; q.d = b.d; q.sd = b.sd; q.box = b.box; q.label = b.label; } b.near.forEach(k => { if (!q.near.includes(k)) q.near.push(k); }); q.any = true; return q; }
function found(Q) { lastQ = Q; const t0 = performance.now(), R = search(Q, 60); return { kind: 'res', Q, R, ms: Math.max(1, Math.round(performance.now() - t0)), show: 5, plain: R.list.slice(0, 5).map(r => `${addr(r.c)} ${r.c.n} ${r.t.a}㎡ ${won(r.v)}`).join('\n') }; }

function draw(down) {
  const b = $('#flog', el); $('#fnew', el).hidden = !log.length;
  if (!log.length) { b.innerHTML = `<div style="display:flex;align-items:center;gap:16px;padding:2px 0 4px"><div style="flex:1"><h1>어떤 집을 찾으세요?</h1><p class="sub" style="margin-top:4px;font-size:15.5px;line-height:1.55">말하듯 적으면 ${n(DB.C.length)}개 단지를 훑어 고른 이유까지 보여 드려요</p></div><button class="orb" data-act="fmic0" aria-label="말하거나 적기" style="flex:none;margin:0"><i></i><i></i><i></i></button></div><button class="ex" data-act="go" data-to="find-complex" style="margin-top:18px"><span style="display:flex;gap:11px;align-items:center;font-weight:660">${ic('search', 21)}단지 이름으로 바로 찾기</span>${ic('go', 20)}</button><h3 style="margin:24px 0 4px">이렇게 물어보세요</h3>${EX.map(x => `<button class="ex" data-act="fex">${esc(x)}${ic('go', 20)}</button>`).join('')}<p class="note">이름이나 전화번호는 묻지 않아요</p>`; return; }
  b.innerHTML = log.map((x, i) => x.me ? `<div style="padding:${i ? 30 : 8}px 0 16px"><div class="say">${esc(x.me)}</div></div>` : `<div id="a${i}">${body(x, i)}</div>`).join('');
  if (down) { const m = b.children[log.length - 2]; requestAnimationFrame(() => { b.scrollTop = m.offsetTop - b.offsetTop - 4; }); }
}
function body(x, i) {
  if (x.kind === 'res') return resHTML(x, i); const f = { one: oneHTML, cmp: cmpHTML, calc: calcHTML, reg: y => regHTML(y.g), regs: y => regsHTML(y.L) }[x.kind]; if (f) return `<div class="wcard">${f(x)}</div>`;
  if (x.kind === 'ai') return `<div class="wcard"><div class="ans" id="ai${i}">${esc(x.out || '자료를 찾아보는 중이에요…')}</div><p class="note">Claude가 이 앱의 실거래 자료로 답했어요. 중요한 결정 전에는 근거를 직접 확인하세요.</p></div>`;
  if (x.kind === 'where') return `<p class="ans wcard">‘${esc(x.n)}’라는 이름은 여러 동네에 있어요.\n어느 동네인지 함께 적어 주세요. 예를 들면 "평촌 ${esc(x.n.replace(/\d+$/, ''))} 어때"처럼요.</p>`;
  return `<p class="ans wcard">이 문장에서는 찾을 조건을 읽지 못했어요.\n예산이나 직장, 동네 가운데 하나만 더 적어 주세요. 예를 들면 "5억 이하, 구로 출근 40분"처럼요.</p>`;
}
const chipsHTML = (x, i) => chips(x.Q).map(([k, t]) => `<button class="chip" data-act="fdrop" data-i="${i}" data-k="${k}" aria-label="${esc(t)} 빼기">${esc(t)}${ic('x', 16)}</button>`).join('');
export function resRow(r, Q, rk) {
  const deal = Q.deal === 'jeonse' ? '전세 ' + won(r.v) : Q.deal === 'wolse' ? `${won(r.t.wd)} / 월 ${Math.round(r.t.wm)}만` : won(r.v);
  return `<button class="res" data-act="cx" data-c="${r.c.i}" data-t="${r.t.i}"><span class="bd"><span class="h">${rk ? `<i class="rk">${rk}</i>` : ''}<b>${esc(r.c.n)}</b></span><span class="sub sm" style="display:block">${esc(addr(r.c))}, ${pyeong(r.t.a)}평${r.c.by ? `, ${r.c.by}년` : ''} ${tagsOf(r.c)}</span><span class="p">${deal}</span><dl>${reasons(r, Q).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></span></button>`;
}
function resHTML(x, i) {
  const { Q, R } = x; if (!R.list.length) return `<div class="hs">${chipsHTML(x, i)}</div><p class="empty"><b>맞는 곳이 없어요</b>위 조건에서 하나를 눌러 빼 보세요.</p>`;
  return `<div class="hs">${chipsHTML(x, i)}</div><p style="margin:14px 0 0;font-weight:680;font-size:17px">${n(R.total)}곳이 맞아요 <span class="dim sm" style="font-weight:460">${(x.ms / 1000).toFixed(2)}초</span></p>${R.note ? `<p class="sub sm">${R.note}</p>` : ''}${Q.cash && !Q.income ? '<p class="sub sm">연소득을 말하면 대출 한도가 더 정확해져요</p>' : ''}
  ${R.list.slice(0, x.show).map((r, k) => resRow(r, Q, k + 1)).join('')}<div class="btns"><button class="btn line" data-act="fmore" data-i="${i}" ${x.show >= R.list.length ? 'hidden' : ''}>더 보기</button><button class="btn" data-act="fmap" data-i="${i}">${ic('map', 20)}지도에서 보기</button></div>
  <div class="hs" style="margin-top:12px">${[hasAI() && ['fai', '이 중에서 골라 줘'], ['fwant', '구해요 카드 만들기'], Q.sort !== 'value' && ['fval', '싼 곳부터'], Q.sort !== 'safe' && ['fsafe', '덜 흔들리는 곳부터']].filter(Boolean).map(([k, t]) => `<button class="chip" data-act="${k}" data-i="${i}">${t}</button>`).join('')}</div>`;
}
function oneHTML({ c, t, p, f }) { const g = gOf(c), j = p ? judge(t, p, f) : worth(t), nd = t.est ? need(t) : null; return `<div style="display:flex;gap:16px;align-items:flex-start"><div style="flex:1"><h2>${esc(c.n)}</h2><p class="sub sm">${esc(addr(c))}, ${size(t.a)}${f ? ` ${f}층` : ''}</p></div>${stamp(j, true)}</div>
  ${p ? `<p style="margin-top:10px;font-weight:640;font-size:17px;line-height:1.5">${esc(j.t)}</p><p class="sub" style="margin-top:4px">${j.more || ''}</p>` : `<p style="margin-top:10px;font-weight:640;font-size:17px">시세 ${won(t.est)}${t.fair ? `, 조건이 비슷한 집들로 계산하면 ${wonR(t.fair)}` : ''}</p>`}
  <div style="margin-top:10px">${[['시세 믿음 정도', `${CONF[conf(t)]} <span class="dim sm">1년 ${t.n12}건</span>`], [`${short(g)} 석 달 / 1년`, `<span class="${cls(g.m3)}">${pct(g.m3)}</span> / <span class="${cls(g.y1)}">${pct(g.y1)}</span>`], t.je ? ['전세', `${won(t.je)} <span class="dim sm">매매의 ${Math.round(t.jr * 100)}%</span>`] : null, nd ? ['살 때 필요한 현금', man(nd.cash)] : null].filter(Boolean).map(x => `<div class="kv"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div><div class="btns">${hasAI() ? `<button class="btn line" data-act="faione" data-t="${t.i}">Claude에게 더 묻기</button>` : ''}<button class="btn" data-act="cx" data-c="${c.i}" data-t="${t.i}">근거 보기</button></div>`; }
function cmpHTML({ L }) { const R = [['시세', (c, t) => won(t.est)], ['크기', (c, t) => `${pyeong(t.a)}평`], ['1평에', (c, t) => man(t.est * 10 / (t.a / .76 / 3.3058))], ['조건 대비', (c, t) => t.fair ? pct(t.uv, 0) : '–'], ['최고가 대비', (c, t) => t.pk ? pct(t.dd, 0) : '–'], ['전세가율', (c, t) => t.jr ? Math.round(t.jr * 100) + '%' : '–'], ['1년 거래', (c, t) => t.n12 + '건'], ['지역 석 달', c => pct(gOf(c).m3)], ['지은 해', c => c.by || '–'], ['세대수', c => c.hh ? n(c.hh) : '–'], ['가까운 역', c => `${DB.ST[c.st[0][0]].n} ${c.st[0][1] * 10}m`]]; return `<h2>나란히 놓고 보면</h2><table class="tbl" style="margin-top:8px"><tr><th></th>${L.map(([c]) => `<th style="color:var(--ink);font-weight:700">${esc(c.n)}</th>`).join('')}</tr>${R.map(([k, f]) => `<tr><td class="sub">${k}</td>${L.map(([c, t]) => `<td><b style="font-weight:640">${f(c, t)}</b></td>`).join('')}</tr>`).join('')}</table><div class="btns">${L.map(([c, t]) => `<button class="btn soft" style="font-size:14.5px;padding:0 8px;line-height:1.3" data-act="cx" data-c="${c.i}" data-t="${t.i}">${esc(c.n)}</button>`).join('')}</div>`; }
function calcHTML({ p, first, reg }) { const f = feeMax('sale', p), l = loanLimit({ price: p, regulated: reg, first, income: S.prof.income || 0 }), b = buyCost({ price: p, area: 84, homes: 1, regulated: reg, first }); return `<h2>${man(p)} 집을 살 때</h2><div style="margin-top:8px"><div class="kv"><span>중개보수 상한 (${(f.rate * 100).toFixed(1)}%)</span><b>${man(f.max)}</b></div><div class="kv"><span>취득세 등</span><b>${man(b.tax.total)}</b></div><div class="kv"><span>대출 한도 (${reg ? '규제지역' : '비규제'}${first ? ', 생애최초' : ''})</span><b>${man(l.limit)}</b></div><div class="kv"><span>매달 갚는 돈 (30년, ${l.rate}%)</span><b>${man(l.monthly)}</b></div><div class="kv sum"><span>필요한 내 돈</span><b>${man(p - l.limit + b.total)}</b></div></div><p class="note">1주택이 되는 경우, 33평(전용 84㎡) 기준이에요. 중개보수는 상한이라 그 아래로 정할 수 있고 부가세 10%가 따로 붙어요.</p><div class="btns"><button class="btn line" data-act="go" data-to="t-fee">복비 깎기</button><button class="btn" data-act="go" data-to="t-loan">조건 바꿔 계산</button></div>`; }
function regHTML(g) { const L = DB.C.filter(c => c.g === g.i && c.ppa && c.n12 >= 6).sort((a, b) => b.n12 - a.n12).slice(0, 4); return `<h2>${esc(g.n)}</h2><div class="tri"><div><small>석 달</small><b class="${cls(g.m3)}">${pct(g.m3)}</b></div><div><small>1년</small><b class="${cls(g.y1)}">${pct(g.y1)}</b></div><div><small>최고점 대비</small><b class="${cls(g.dd)}">${pct(g.dd)}</b></div></div><p style="margin-top:14px">${josa(short(g), '은', '는')} 최근 1년 ${n(g.v12)}건이 거래됐고, 석 달 거래 가운데 ${(g.newHigh * 100).toFixed(0)}%가 최고가였어요. ${g.reg ? '규제지역이자 토지거래허가구역이에요.' : '비규제지역이에요.'}</p><h3 style="margin-top:16px">거래가 많은 단지</h3>${L.map(c => cRow(c, DB.T[c.m])).join('')}<div class="btns"><button class="btn" data-act="go" data-to="g-${g.i}">${esc(short(g))} 더 보기</button></div>`; }
function regsHTML(L) { const R = [['33평 환산', g => wonR(g.ppa * 84)], ['석 달', g => pct(g.m3)], ['1년', g => pct(g.y1)], ['3년', g => pct(g.y3)], ['최고점 대비', g => pct(g.dd)], ['1년 거래', g => n(g.v12) + '건'], ['최고가 거래', g => (g.newHigh * 100).toFixed(0) + '%'], ['싸게 팔린 거래', g => (g.bargain * 100).toFixed(0) + '%'], ['규제', g => g.reg ? '허가구역' : '없음']]; return `<h2>두 동네를 나란히</h2><table class="tbl" style="margin-top:8px"><tr><th></th>${L.map(g => `<th style="color:var(--ink);font-weight:700">${esc(short(g))}</th>`).join('')}</tr>${R.map(([k, f]) => `<tr><td class="sub">${k}</td>${L.map(g => `<td><b style="font-weight:640">${f(g)}</b></td>`).join('')}</tr>`).join('')}</table><p class="note">석 달 흐름은 최근 두 해에만 이듬해 오름과 이어졌어요. 흐름만 보고 고르지 마세요.</p><div class="btns">${L.map(g => `<button class="btn soft" data-act="go" data-to="g-${g.i}">${esc(short(g))}</button>`).join('')}</div>`; }
async function run(x) { const i = log.indexOf(x); busy = x; try { const out = await ask(hist.slice(), { context: x.ctx || '', onText: t => { x.out = t; const e = $('#ai' + i, el); if (e) e.textContent = t; } }); x.out = out; hist.push({ role: 'assistant', content: out }); } catch (e) { x.out = e?.code === 'rate_limited' ? '지금은 질문이 몰려 답을 받지 못했어요. 잠시 뒤 다시 물어 주세요.' : e?.text ? e.text : '답을 받지 못했어요. 단지 이름이나 조건을 넣어 다시 물어 주세요.'; } busy = null; draw(); }

on({
  fex: (d, b) => submit(b.textContent.trim()), fnew: () => { log = []; lastQ = null; hist.length = 0; draw(); }, fdrop: d => { const x = log[d.i], q = dropChip(x.Q, d.k); q.any = chips(q).length > 0; if (!q.any) { toast('조건이 모두 빠졌어요'); return; } log[d.i] = found(q); draw(); },
  fmore: d => { log[d.i].show += 10; const y = $('#flog', el).scrollTop; draw(); $('#flog', el).scrollTop = y; }, fmap: d => { nav.tab('map'); showResults(log[d.i].R.list, log[d.i].R.total); },
  fval: d => { const q = structuredClone(log[d.i].Q); q.sort = 'value'; log.push({ me: '싼 곳부터 보여 줘' }, found(q)); draw(true); }, fsafe: d => { const q = structuredClone(log[d.i].Q); q.sort = 'safe'; log.push({ me: '덜 흔들리는 곳부터 보여 줘' }, found(q)); draw(true); },
  fai: d => { const x = log[d.i], ctx = '사람이 말한 조건: ' + x.Q.raw + '\n찾은 집:\n' + x.R.list.slice(0, 8).map(r => `${addr(r.c)} ${r.c.n} ${r.t.a}㎡ ${won(r.v)}, ${r.c.by}년, ${r.c.hh || '?'}세대, ` + reasons(r, x.Q).map(y => y.join(' ')).join(', ')).join('\n'); const q = '이 중에서 세 곳만 골라 이유와 걱정되는 점을 말해 줘'; const a = { kind: 'ai', ctx, out: '' }; log.push({ me: q }, a); hist.push({ role: 'user', content: q }); draw(true); run(a); },
  faione: d => { const t = DB.T[d.t], q = `${DB.C[t.c].n} ${t.a}㎡, 지금 사도 될지 좋은 점과 걱정되는 점을 나눠 말해 줘`; const a = { kind: 'ai', ctx: packet(t), out: '' }; log.push({ me: q }, a); hist.push({ role: 'user', content: q }); draw(true); run(a); },
  fwant: d => { nav.push('t-want', { Q: log[d.i].Q }); },
  fmic0: () => { if ($('#fmic', el).hidden) $('#fq', el).focus(); else acts.fmic(); }, fmic: () => { if (window.GG?.listen) { window.GG.listen(); return; } dict?.start().catch(() => toast('마이크를 쓸 수 없어요. 글로 적어 주세요')); },
});

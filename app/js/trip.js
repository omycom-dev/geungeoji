// 집 보러: 볼 집 한 곳마다 남기는 기록. 값을 따진 것, 가서 잰 것, 다녀와서 정한 것이 모두 이 기기 안에만 있다
import { DB, BASE, detail, gOf, dOf, addr, atFloor, err } from './data.js';
import { S, save, byKey, keyOf, typeOf, watchHook } from './store.js';
import { weigh, weighRent, verdict, alike, spanOf } from './weigh.js';
import { feeOf } from './fee.js';
import { readListing } from './listing.js';
import { delPhoto } from './sensor.js';
import { SEAS, day, unpack, open as clear, len, span, dirName, grade, turn } from './horizon.js';
import { won, near, pyeong, size, n } from './ui.js';

export const DEAL = { sale: '매매', jeonse: '전세', wolse: '월세' };
export const get = id => S.vis.find(v => v.id === id);
const DEG = { 북: 0, 북동: 45, 동북: 45, 동: 90, 남동: 135, 동남: 135, 남: 180, 정남: 180, 남서: 225, 서남: 225, 서: 270, 정동: 90, 정서: 270, 북서: 315, 서북: 315 };
// 광고 글에서 방향, 동, '도보 몇 분'. '은마 28동 1203호'처럼 두 자리 동은 호수나 층이 뒤따를 때만 동 번호로 본다(상계6동 같은 동네 이름과 헷갈리지 않게)
export function claims(s) { s = String(s || ''); const d = /(정남|정동|정서|남동|동남|남서|서남|북동|동북|북서|서북|남|동|서|북)\s*향/.exec(s), w = /역[^\d,\n]{0,8}(?:도보|걸어서)\s*(?:약\s*)?(\d{1,2})\s*(?:[~-]\s*\d{1,2}\s*)?분/.exec(s) || /(?<!(?:학교|초|중|고|공원|마트|정류장)[^\d]{0,4})(?:도보|걸어서)\s*(?:약\s*)?(\d{1,2})\s*(?:[~-]\s*\d{1,2}\s*)?분/.exec(s) || /(?:역|역까지|역에서)\s*(\d{1,2})\s*분\s*거리/.exec(s) || /(\d{1,2})\s*분\s*(?:초역세권|역세권)/.exec(s), dg = /(?<!\d)(\d{3,4})\s*동(?!\s*\d*\s*향)/.exec(s) || /(?<![가-힣\d])(\d{1,2})\s*동(?=\s*\d{3,4}\s*호|\s+\d{1,2}\s*층)/.exec(s); return { dir: d ? DEG[d[1]] : null, walk: w ? +w[1] : null, dg: dg ? +dg[1] : 0 }; }
export function make(o) {
  const v = { id: Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), k: '', a: 84, f: 0, dg: 0, deal: 'sale', p: 0, m: 0, at: Date.now(), tx: '', fl: [], say: {}, d: null, sk: null, r: {}, q: {}, memo: '', dec: '', seen: null, log: [], w: true, ...o };
  S.vis.unshift(v); for (const q of S.vis.splice(60)) for (const p of q.r?.ph || []) delPhoto(p.id); save(); return v;
}
export function fromText(text) { const r = readListing(text); if (!r.c) return null; const c = claims(text); return { r, o: { k: keyOf(r.c), a: r.t.a, f: r.f || 0, dg: c.dg, deal: r.deal, p: Math.round(r.p || 0), m: r.m || 0, tx: text.slice(0, 600), fl: r.flags.map(x => x[0]), say: { dir: c.dir, walk: c.walk } } }; }

// ---- 실거래: 그 자리에서 인터넷이 안 되어도 보이게 견준 거래를 기록 안에 담아 둔다
const DAY = 864e5, back = (L, b) => { const s = Math.round((BASE - b) / DAY); return L.map(r => ({ ...r, d: r.d + s })); };
export const dataOf = v => v.d ? { rec: back(v.d.rec, v.d.b), jr: back(v.d.jr, v.d.b) } : null;
export async function load(v, fetchText) {
  const c = byKey(v.k); if (!c) throw new Error('없는 단지'); const t = typeOf(c, v.a), D = (await detail(c, fetchText))[c.t.indexOf(t.i)];
  v.d = { b: BASE, rec: D.rec.slice(0, 16).map(r => ({ d: r.d, p: r.p, f: r.f, direct: r.direct ? 1 : 0, reg: r.reg ? 2 : 0 })), jr: (D.jr || []).slice(0, 10) }; return D;
}
// 한 집을 여는 데 드는 것을 모두 모은다
// 예시는 실제 단지의 거래와 건물로 셈하지만, 지어낸 소리와 메모가 그 단지 이야기로 읽히지 않게 이름을 가린다
export function view(v) { const c0 = byKey(v.k); if (!c0) return null; const c = v.demo ? Object.assign(Object.create(c0), { n: '예시 아파트' }) : c0, t = typeOf(c0, v.a), D = dataOf(v), w = v.deal === 'sale' ? weigh(t, v.p, v.f, D, { key: v.k, flags: v.fl }) : weighRent(t, v.deal, v.p, v.m, v.f, D); return { v, c, t, g: gOf(c), D, w, vd: verdict(w) }; }
export const dealTxt = v => v.deal === 'jeonse' && v.p ? `전세 ${won(v.p)}` : priceTxt(v);
export const priceTxt = v => v.deal === 'wolse' ? `${won(v.p)} / 월 ${n(v.m)}만` : v.p ? won(v.p) : '값 모름';
const placeTxt = x => x.v.demo ? gOf(x.c).n : addr(x.c);
export const gapTxt = x => { const { v, w } = x; if (w.mo) return Math.abs(w.mo.g) < 3 ? '보통 월세와 같아요' : `월세로 치면 ${n(Math.abs(w.mo.g))}만원 ${w.mo.g > 0 ? '비싸요' : '싸요'}`; if (!v.p || !w.ref) return ''; const g = v.p - w.ref; return Math.abs(g) < w.ref * .004 ? `${w.thin ? '어림 ' : ''}시세와 같은 값` : `${w.thin ? '어림 ' : ''}시세보다 ${near(g)} ${g > 0 ? '비싸요' : '싸요'}`; };
// 그 집에 가서 마지막으로 재거나 찍은 때. 아직 안 갔으면 0
export const wentAt = v => Math.max(0, v.r.snd?.cl?.at || 0, v.r.snd?.op?.at || 0, v.r.wk?.at || 0, v.sk?.s === 'm' || v.sk?.t ? v.sk.at || 0 : 0, ...(v.r.ph || []).map(p => p.at || 0));
export const whereTxt = x => `${placeTxt(x)}, ${pyeong(x.t.a)}평${x.v.dg ? ` ${x.v.dg}동` : ''}${x.v.f ? ` ${x.v.f}층` : ''}`;

// ---- 해: 재어 둔 하늘선으로 철마다 셈한다. 직접 그은 윗선이 있으면 그것을 쓴다
export const skyOf = v => { const k = v.sk; return k ? { az: k.az, a: unpack(k.t || k.a) || clear(k.az).a } : null; };
export function sunOf(v, s = 'win') { const H = skyOf(v); if (!H) return null; const x = SEAS[s] || s, w = day(H, x[1], x[2]); return { ...w, g: grade(w), dir: dirName(H.az), az: H.az, mine: !!v.sk.t, src: v.sk.s, nr: v.sk.t ? 0 : v.sk.nr || 0 }; } // nr: 창 바로 앞에 벽이 선 것으로 나와 믿기 어려운 값
export const spanTxt = w => w.runs.map(span).join(', ');
// 광고한 방향과 얼마나 다른가
export const dirGap = v => { const H = v.sk; if (!H || v.say?.dir == null) return null; const d = Math.abs(turn(H.az - v.say.dir)); return { say: dirName(v.say.dir), is: dirName(H.az), d }; };

// ---- 눈으로 볼 것 여덟 가지
export const EYES = [
  ['water', '물 세기', '싱크대와 샤워기를 함께 틀고, 변기 물도 내려 보세요'], ['drain', '물 빠짐과 냄새', '싱크대에 물을 채웠다 한 번에 빼며 꼬르륵 소리를 들으세요'],
  ['mold', '결로와 곰팡이', '북쪽 방 구석, 창틀 아래, 붙박이장 뒤를 불빛으로 비춰 보세요'], ['leak', '물 샌 자국', '베란다 천장과 화장실 문턱, 도배가 새것인 한 면을 보세요'],
  ['sash', '창과 문', '모든 창을 끝까지 여닫고 잠가 보세요. 방충망도요'], ['floor', '바닥과 벽', '바닥을 밟아 꺼지는 곳, 벽지가 들뜬 곳, 타일이 비는 소리를 보세요'],
  ['park', '주차와 엘리베이터', '빈자리를 세고, 엘리베이터를 몇 분 기다리는지 보세요'], ['care', '복도와 이웃', '우편함, 복도의 짐, 담배 냄새, 게시판의 다툼 글을 보세요'],
];
export const LV = [['', ''], ['좋아요', 'g'], ['그저 그래요', 'w'], ['걱정돼요', 'r']];
export const eyeSum = v => { const e = v.r.eye || {}, done = EYES.filter(x => e[x[0]]).length, bad = EYES.filter(x => e[x[0]] === 3).map(x => x[1]), mid = EYES.filter(x => e[x[0]] === 2).map(x => x[1]); return { done, bad, mid }; };
// 가서 잰 것 가운데 몇 가지를 했나
export const doneOf = v => [!!v.sk && (v.sk.t || v.sk.seen), !!(v.r.snd?.cl || v.r.snd?.op), !!v.r.wk, eyeSum(v).done >= 4];
export const stepOf = v => v.dec ? 3 : doneOf(v).some(Boolean) ? 2 : 1;

// ---- 소리. 숫자가 무슨 뜻인지
export const loud = d => d < 30 ? '속삭임보다 조용해요' : d < 40 ? '도서관쯤으로 조용해요' : d < 45 ? '조용한 거실이에요' : d < 55 ? '냉장고나 낮은 말소리쯤이에요' : d < 65 ? '보통 말소리쯤이에요' : d < 75 ? '큰길 옆이에요' : '지하철 안만큼 시끄러워요';
// 역에서 현관까지: 광고, 지도, 직접
export const walkTxt = v => v.r.wk ? `${Math.max(1, Math.round(v.r.wk.s / 60))}분` : '';

// ---- 새 거래가 들어와 판정이 바뀌었나. 이번에 처음 보는 거래와 뒤집힌 판정만 적는다
const abs = (r, b = BASE) => Math.round(b / DAY) - r.d, rk = (r, b) => `${abs(r, b)}.${r.p}.${r.f}`;
export function recheck(v) {
  const x = view(v); if (!x || !v.d) return false; const keys = v.d.rec.filter(r => !r.direct).map(r => rk(r, v.d.b)), sn = v.seen; let ch = false;
  if (sn && !v.demo) {
    const old = new Set(sn.k), lo = sn.k.length ? Math.min(...sn.k.map(k => +k.split('.')[0])) : Math.floor(sn.at / DAY) - 60, F = v.d.rec.filter(r => !r.direct && !old.has(rk(r, v.d.b)) && abs(r, v.d.b) >= lo);
    if (v.deal === 'sale') for (const r of F.slice(0, 3)) { const q = alike(x.t, { ...r, d: r.d + Math.round((BASE - v.d.b) / DAY) }, v.f); v.log.unshift({ at: Date.now(), k: q < v.p * .995 ? 'lo' : 'hi', t: `${dstr(abs(r, v.d.b))} ${r.f}층이 ${won(r.p)}에 팔렸어요`, s: `이 집 층으로 맞추면 ${won(q)}${v.p ? `, 들은 값보다 ${near(q - v.p)} ${q < v.p ? '싸요' : '비싸요'}` : ''}` }); ch = true; }
    if (sn.vd !== x.vd[0] && x.vd[0] !== 'na' && sn.vd !== 'na') { v.log.unshift({ at: Date.now(), k: x.vd[0], t: `판정이 바뀌었어요: ${x.vd[1]}`, s: sn.cap !== x.w.cap && x.w.cap ? `넘기지 말 값 ${won(sn.cap)} → ${won(x.w.cap)}` : '' }); ch = true; }
    if (ch) { v.log = v.log.slice(0, 20); v.nw = 1; }
  }
  v.seen = { vd: x.vd[0], cap: x.w.cap, k: keys, at: Date.now() }; return ch;
}
const dstr = a => { const d = new Date(a * DAY); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
export const live = () => S.vis.filter(v => v.dec !== 'no' && !v.demo);
// 자료가 바뀐 날 한 번: 보고 있는 집마다 거래를 다시 받아 견준다
export async function sweep(fetchText) { if (S.visDay === DB.v || !S.vis.length) return 0; let k = 0, ok = true; for (const v of S.vis) { if (v.dec === 'no') continue; try { await load(v, fetchText); if (recheck(v)) k++; } catch { ok = false; } } if (ok) S.visDay = DB.v; save(); watchHook.f(); return k; }
export const news = () => S.vis.filter(v => v.nw).length;
// 안드로이드가 앱을 켜지 않아도 견줄 수 있게 넘기는 것
export const watchPack = () => live().filter(v => v.w && v.deal === 'sale' && v.p).slice(0, 12).map(v => { const c = byKey(v.k); if (!c) return null; const t = typeOf(c, v.a), e = Math.round(atFloor(t, v.f)); return e ? { id: v.id, k: v.k, a: t.a, n: c.n, f: v.f, p: v.p, e } : null; }).filter(Boolean);

// ---- 한 장으로: 보고서, 중개사 글, AI에게 줄 글이 같은 사실을 쓴다
export function facts(x) {
  const { v, c, t, w, vd } = x, L = [], s = v.sk?.s === 'o' ? null : sunOf(v), g = s && dirGap(v), sn = v.r.snd, wk = v.r.wk, e = eyeSum(v);
  L.push(['값', `${priceTxt(v)}${w.ref ? `, ${w.thin ? '어림 ' : ''}${Math.abs(w.d) < .004 ? '시세와 같은 값' : `시세보다 ${near(v.p - w.ref)} ${w.d > 0 ? '비쌈' : '쌈'}`}` : w.mo && Math.abs(w.mo.g) > 2 ? `, 월세로 치면 ${n(Math.abs(w.mo.g))}만원 ${w.mo.g > 0 ? '비쌈' : '쌈'}` : ''}`, { no: 'r', cut: 'w', ok: 'g', na: '' }[vd[0]]]);
  if (s) L.push(['겨울 해', `동지에 ${len(s.total)}${s.nr ? ' (바로 앞 건물 자료를 믿기 어려워 가서 확인)' : s.mine ? ' (직접 그은 윗선으로 셈함)' : v.sk.s !== 'b' ? ' (가리는 것이 없다면)' : v.sk.f && (v.sk.f !== v.f || v.sk.dg !== v.dg) ? ` (${v.sk.dg ? v.sk.dg + '동 ' : ''}${v.sk.f}층 창으로 셈함)` : ' (지도 건물로 셈함)'}`, s.nr ? 'w' : s.g === 2 ? 'g' : s.g ? 'w' : 'r']); if (g && g.d > 30) L.push(['방향', `광고는 ${g.say}향, ${v.sk.s === 'm' ? '재 보니' : '고른 창은'} ${g.is}향`, 'w']); else if (s) L.push(['방향', `${s.dir}향`, '']);
  if (sn?.cl || sn?.op) L.push(['소리', [sn.cl && `창 닫고 ${Math.round(sn.cl.q)}dB`, sn.op && `열고 ${Math.round(sn.op.q)}dB`].filter(Boolean).join(', '), sn.cl?.q > 45 ? 'r' : sn.op?.q > 65 ? 'w' : 'g']);
  if (wk) L.push(['역에서 현관까지', `직접 걸어 ${walkTxt(v)}${v.say?.walk ? `, 광고는 ${v.say.walk}분` : ''}`, v.say?.walk && wk.s / 60 > v.say.walk + 3 ? 'w' : 'g']);
  const fe = feeOf(c, t.a); if (fe) L.push(['관리비', `단지 평균 한 달 ${n(fe.avg)}만원, 많은 달 ${n(fe.top)}만원${fe.gas ? ' (가스 따로)' : ''}`, fe.gap > .25 ? 'w' : '']);
  if (e.done) L.push(['눈으로 본 것', e.bad.length ? `걱정: ${e.bad.join(', ')}` : e.mid.length ? `그저 그런 것: ${e.mid.join(', ')}` : `${e.done}가지 모두 좋음`, e.bad.length ? 'r' : e.mid.length ? 'w' : 'g']); return L;
}
const md = d => { const x = new Date(BASE - d * DAY); return `${x.getUTCMonth() + 1}/${x.getUTCDate()}`; };
export function letter(x) { // 중개사에게: 신고된 거래와 직접 잰 것만 근거로 쓴다. 층을 맞춘 값은 상대가 확인할 수 없어, 신고된 값 그대로 센다
  const { v, c, t, w } = x, s = v.sk?.s === 'o' ? null : sunOf(v), e = eyeSum(v), sn = v.r.snd, N = w.W.L.length, raw = w.W.L.filter(r => r.p < v.p), P = [], R = [], few = raw.slice(0, 2).map(r => `${md(r.d)} ${r.f}층 ${won(r.p)}`).join(', ');
  if (v.deal === 'sale' && raw.length && N >= 2) P.push(`${spanOf(w.W)} 국토부 실거래 ${N}건 ${raw.length === N ? '모두' : `가운데 ${raw.length}건이`} 이 값보다 낮습니다(${few}).`);
  if (v.deal === 'jeonse' && w.ref) P.push(`같은 크기 전세는 ${won(w.ref)} 정도로 신고되어 있습니다${w.d > -.02 && few ? `(${few})` : ''}.`); if (v.deal === 'wolse' && t.wn) P.push(`같은 크기 월세는 ${t.wd ? `보증금 ${won(t.wd)}에` : '보증금 없이'} 월 ${n(t.wm)}만원이 보통으로 신고되어 있습니다.`);
  if (s && !s.nr && s.g < 2 && s.total < 5) P.push(s.total < .17 ? '건물 높이로 계산해 보니 동지에는 해가 거의 들지 않는 자리입니다.' : `건물 높이로 계산해 보니 동지에 해가 ${len(s.total)} 정도 드는 자리입니다.`);
  if (sn?.cl?.q > 45) R.push(`창을 닫아도 ${Math.round(sn.cl.q)}dB쯤 되었`); else if (sn?.op?.q > 65) R.push(`창을 열면 ${Math.round(sn.op.q)}dB쯤으로 시끄러웠`); if (e.bad.length) R.push(`${e.bad.join(', ')} 쪽은 손을 봐야 할 것 같`);
  const last = R.length ? `가서 보니 ${R.map((r, i) => r + (i < R.length - 1 ? '고' : '습니다')).join(', ')}.` : '', ask = w.ask && v.deal === 'sale' ? Math.min(w.ask, v.p || w.ask) : 0;
  return `안녕하세요. ${c.n} ${size(t.a)}${v.dg ? ` ${v.dg}동` : ''}${v.f ? ` ${v.f}층` : ''} ${DEAL[v.deal]} 건으로 연락드립니다.\n\n집은 마음에 들어 진지하게 보고 있습니다. ${[...P, last].filter(Boolean).join(' ')}\n\n${v.deal === 'sale' && /^너무 싸요/.test(x.vd[1]) ? '다만 신고된 값보다 많이 낮아 걱정이 됩니다. 이 값에 내놓으신 이유와 세입자, 빚, 하자가 있는지 먼저 알려 주시면 감사하겠습니다.' : ask ? `${won(ask)}이면 계약하고 싶습니다. 주인분께 전해 주시고, 어렵다면 가능한 값을 알려 주세요. 감사합니다.` : v.deal !== 'sale' && w.d <= .01 ? e.bad.length ? '들어가기 전에 고쳐 주실 수 있는지 주인분께 여쭤봐 주시면 감사하겠습니다.' : '계약 조건과 들어갈 수 있는 날을 알려 주시면 감사하겠습니다.' : '값을 조금 맞춰 주실 수 있는지 주인분께 여쭤봐 주시면 감사하겠습니다.'}`;
}
export function packet(x) { // AI에게: 가서 잰 값까지 넣어 준다
  const { v, c, t, w, g } = x, s = v.sk?.s === 'o' ? null : sunOf(v), L = facts(x), T = w.W.L.slice(0, 8).map(r => `- ${md(r.d)} ${r.f}층 ${won(r.p)}${r.q ? ` → 이 집 층과 지금 시점으로 맞추면 ${won(r.q)}` : ''}`);
  return `아래는 내가 직접 보고 온 아파트의 기록입니다. 값 자료는 국토교통부 실거래가(${DB.v}까지 신고분), 해 드는 시간은 건물 높이나 내가 그은 건물 윗선으로 계산한 값, 소리와 걸은 시간은 내 휴대폰으로 잰 값입니다. 관리비는 K-apt 에 공개된 단지 평균입니다.\n\n[집] ${placeTxt(x)} ${c.n}, 전용 ${t.a}㎡${v.dg ? `, ${v.dg}동` : ''}${v.f ? `, ${v.f}층` : ''}, ${c.by || '?'}년, ${c.hh ? n(c.hh) + '세대' : '세대수 모름'}\n[조건] ${DEAL[v.deal]} ${priceTxt(v)}\n${w.ref ? `[시세] ${won(w.ref)} (보통 오차 ±${v.deal === 'sale' ? (err(t) * 100).toFixed(0) : 5}%)\n` : w.mo ? `[시세] 같은 크기 월세는 ${t.wd ? `보증금 ${won(t.wd)}에` : '보증금 없이'} 월 ${n(t.wm)}만원이 보통(한 해 ${n(t.wn)}건)\n` : ''}${T.length ? `[견준 거래]\n${T.join('\n')}\n` : ''}\n[내가 재고 본 것]\n${L.map(l => `- ${l[0]}: ${l[1]}`).join('\n')}${s?.runs.length ? `\n- 동지에 해 드는 시각: ${spanTxt(s)}` : ''}${v.memo ? `\n- 메모: ${v.memo}` : ''}\n\n[걱정되는 점]\n${w.R.filter(r => r.lv > 0).map(r => `- ${r.t}. ${r.s}`).join('\n') || '- 없음'}\n\n이 기록에 있는 숫자만 근거로, 이 집을 ${v.deal === 'sale' ? '사는' : '얻는'} 데 반대하는 쪽에서 먼저 말해 주세요. 그다음 찬성하는 쪽 이유, 계약 전에 꼭 더 확인할 것 세 가지를 적어 주세요. 기록에 없는 숫자는 지어내지 말고 '확인 필요'라고 적어 주세요.`;
}

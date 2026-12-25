// 매물 문자, 중개사 답장, 등기부 글을 읽는다. 모두 기기 안에서 처리하고 밖으로 보내지 않는다
import { DB } from './data.js';
import { money, clean } from './nlp.js';
import { names, pick } from './name.js';

// 월세 글: '5000/200', '1억/250', '보증금 3억에 월 120', '월세 120만원(보증금 5천)'. 만원 단위로 돌려준다
const AM = '(\\d+(?:\\.\\d+)?\\s*억(?:\\s*\\d+(?:\\.\\d+)?\\s*천?)?(?:\\s*만)?|\\d+(?:\\.\\d+)?\\s*천(?:\\s*만)?|\\d{2,6}(?:\\s*만)?)\\s*원?', MO = '(\\d{1,4})(?!\\d|\\s*(?:층|억|천|㎡|m|평|동|호|년|\\/))', RT = [new RegExp(AM + '\\s*\\/\\s*' + MO, 'g'), new RegExp('보증금?\\s*[:：]?\\s*' + AM + '[^\\d]{0,12}(?:월세?|월차임|차임)\\s*[:：]?\\s*' + MO, 'g'), new RegExp(AM + '\\s*(?:에|,|·)?\\s*월세?\\s*[:：]?\\s*' + MO, 'g'), new RegExp('월세\\s*[:：]?\\s*' + AM + '\\s*에\\s*' + MO, 'g')], RV = new RegExp('월세?\\s*[:：]?\\s*' + MO + '\\s*만?\\s*원?[^\\d]{0,8}보증금?\\s*[:：]?\\s*' + AM);
const man = t => { t = t.replace(/\s|원|만/g, ''); let m; if ((m = /^(\d+(?:\.\d+)?)억(?:(\d+(?:\.\d+)?)(천)?)?$/.exec(t))) { const x = +(m[2] || 0); return Math.round(+m[1] * 1e4 + (m[3] || x < 10 ? x * 1000 : x)); } if ((m = /^(\d+(?:\.\d+)?)천$/.exec(t))) return Math.round(+m[1] * 1000); return +t || 0; };
export function rentOf(text) {
  const s = clean(text), word = /월세|보증금|월차임/.test(s), v = RV.exec(s); if (v && !/\d\s*\/\s*\d/.test(v[0])) { const p = man(v[2]), m = +v[1]; if (p >= 50 && m >= 5 && m <= 3000) return { p, m, i: v.index }; }
  for (const re of RT) { re.lastIndex = 0; let q; while ((q = re.exec(s))) { const p = man(q[1]), m = +q[2], u = /억|천|만/.test(q[1]); if (s[q.index - 1] === '/' || p < (word || u ? 100 : 300) || m < 5 || m > 3000) { re.lastIndex = q.index + 1; continue; } return { p, m, i: q.index }; } }
  return null;
}
// 층: '12/25층', '12층(총 25층)', '25층 중 12층', '고/25', '1203호', '탑층'
const FQ = { 고: .82, 중: .5, 저: .14 };
export function floorOf(s, top, W) {
  const at = (f, b, t) => ({ f: /\d/.test(f) ? +f : Math.max(1, Math.round((b || top || 20) * FQ[f])), t }); let m = /(\d{1,2})\s*층\s*(?:건물)?\s*중\s*(?:에)?\s*(\d{1,2})\s*층/.exec(s); if (m && +m[2] <= +m[1]) return at(m[2], +m[1], m[2] + '층');
  for (const q of s.matchAll(/(?<![\d.\/])(\d{1,2}|고|중|저)\s*층?\s*\/\s*(?:총\s*)?(\d{1,2})(?![\d.])(\s*층)?(?!\s*(?:만|㎡|m|평|억|천|\/))/g)) { const b = +q[2], n = /\d/.test(q[1]); if (W && q.index === W.i || b < 2 || b > 80 || n && (+q[1] > b || +q[1] < 1)) continue; if (!q[3] && n && !/층/.test(q[0]) && b < 3) continue; return at(q[1], b, q[1] + '/' + b + '층'); }
  for (const q of s.matchAll(/(?<!\d)(\d{1,2})\s*층/g)) if (!/(총|최고|지상|지하|전체)\s*$/.test(s.slice(Math.max(0, q.index - 5), q.index)) && +q[1] > 0) return at(q[1], 0, q[1] + '층');
  if ((m = /(고층|중층|저층|탑층|꼭대기|로얄층)/.exec(s))) { const T = top || 20; return { f: { 고층: Math.round(T * .82), 중층: Math.round(T * .5), 저층: Math.min(3, T), 탑층: T, 꼭대기: T, 로얄층: Math.round(T * .65) }[m[1]], t: m[1] }; }
  if ((m = /(?<!\d)(\d{3,4})\s*호(?!선)/.exec(s))) { const f = Math.floor(+m[1] / 100); if (f >= 1 && f <= (top || 60) + 1) return { f, t: f + '층' }; } return null;
}
export function readListing(text) {
  const s = clean(text).replace(/(?<!\d)0\d{1,2}[-.\s)]{1,2}\d{3,4}[-.\s]\d{4}(?!\d)/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/(확인|등록|업데이트|작성)(매물|일자?|날짜)?\s*[:：]?\s*(\d{2,4}[./-])?\d{1,2}[./]\d{1,2}\.?/g, ' '), M0 = money(s), r = { raw: text.trim(), c: null, flags: [] };
  // 호가·시세·실거래처럼 이 집 값이 아닌 돈은 빼고, '23억 5천 → 22억'은 뒤의 것을 쓴다
  const OTHER = /(호가|시세|실거래가?|최고가|신고가|감정가?|분양가|공시가?|KB|전세금?|보증금?|월세|융자|대출|채권최고액?|근저당|갭|관리비|투자금?|프리미엄|피)\s*(은|는|이|가)?\s*[:：]?\s*$/i, M = M0.filter((m, i) => !OTHER.test(s.slice(Math.max(0, m.i - 10), m.i)) && !(M0[i + 1] && /^\s*(→|⇒|➡|-+>|=>|에서|➜)\s*$/.test(s.slice(m.e, M0[i + 1].i)))), H = names(text); let C = r.c = pick(H);
  const W = /매매/.test(s) ? null : rentOf(s); r.deal = W || /월세/.test(s) && !/매매|전세/.test(s) ? 'wolse' : /전세/.test(s) && !/매매|전세\s*(끼|안)|세\s*안고|갭/.test(s) ? 'jeonse' : 'sale';
  const LM = r.deal === 'jeonse' ? M0.filter((m, i) => !/(호가|시세|실거래가?|최고가|융자|대출|채권최고액?|근저당|관리비)\s*[:：]?\s*$/.test(s.slice(Math.max(0, m.i - 10), m.i))) : M; let p = 0; const mm = /(?:매매|급매|매도)(?:가)?\s*[:：]?\s*/.exec(s); if (mm) { const k = LM.find(m => m.i >= mm.index); if (k) p = k.v; } if (!p && LM.length) p = Math.max(...LM.map(m => m.v)); if (!p && M0.length && r.deal === 'sale') p = Math.max(...M0.map(m => m.v)); if (!p) { const k = /(?:매매|전세|가격)\s*[:：]?\s*(\d{4,7})(?!\d)/.exec(s); if (k) p = +k[1]; }
  if (r.deal === 'wolse') { p = W ? W.p : M0.length ? Math.max(...M0.map(m => m.v)) : 0; r.m = W ? W.m : 0; }
  r.p = p / 10; // 10만원 단위
  const je = /(?:전세|세)\s*(?:끼고|안고|금)?\s*[:：]?\s*$/; for (const m of M0) if (m.v !== p && je.test(s.slice(Math.max(0, m.i - 8), m.i))) r.je = m.v / 10;
  const EX = /전용(?:\s*면적)?\s*[:：]?\s*(\d{2,3})(?:\.\d+)?\s*(평)?/.exec(s), a0 = /(\d{2,3})(?:\.\d+)?\s*[A-Za-z]?\s*(?:㎡|m2|m²)?\s*\/\s*(\d{2,3})(?:\.\d+)?\s*[A-Za-z]?\s*(?:㎡|m2|m²)/.exec(s), F0 = floorOf(s, C?.top, W); let a = a0; if (F0) { r.f = F0.f; r.ft = F0.t; }
  let ar = a ? Math.min(+a[1], +a[2]) : EX ? EX[2] ? +EX[1] * 3.3 : +EX[1] : 0; if (!ar) { a = /(?:전용\s*)?(\d{2,3})(?:\.\d+)?\s*[A-Za-z]?\s*(?:㎡|m2|m²|타입|제곱)/.exec(s); if (a) ar = +a[1]; } { const py = /(\d{2,3})\s*평/.exec(s); if (py && (!ar || !EX && !a0 && Math.abs(ar / py[1] - 3.3) < .3)) ar = +py[1] * 2.5; }
  if (C) { const rest = s.replace(C.n, ' '); if (!ar) { a = /(?:^|\s)(\d{2,3})\s*[A-Z]?(?=\s)/.exec(rest.replace(/\d+(\.\d+)?\s*(억|천|만|층|동|호|년|세대)/g, ' ')); if (a && +a[1] >= 20 && +a[1] < 300) ar = +a[1]; } /* 이름이 비슷하게 맞는 곳이 여럿이면, 그 크기가 있고 값이 가장 그럴듯한 곳을 고른다 */ if (H.length > 1) { const q = p / 10; C = r.c = pick(H, c => { const t = c.t.map(j => DB.T[j]).sort((x, y) => Math.abs(x.a - ar) - Math.abs(y.a - ar))[0], u = ar ? t : DB.T[c.m], e = r.deal === 'sale' ? u.est : r.deal === 'jeonse' ? u.je : 0; return (ar && Math.abs(t.a - ar) > 3 ? 1 : 0) + (!p || r.deal === 'wolse' ? 0 : e ? Math.abs(Math.log(q / e)) : .6); }); } const L = C.t.map(j => DB.T[j]); r.t = ar ? L.sort((x, y) => Math.abs(x.a - ar) - Math.abs(y.a - ar))[0] : DB.T[C.m]; r.guess = !ar; if (ar && Math.abs(r.t.a - ar) > 12) r.guess = true; }
  const F = [[/급매|급급매|초급매/, '급매라고 적힘', 0], [/세\s*안고|세\s*끼|전세\s*[\d억천만,.\s]*(끼|안고)|갭/, '세입자가 있음', 1], [/올수리|특올|풀\s*수리|인테리어/, '수리됨', 0], [/(?<!무\s?)(융자|근저당|채권최고)(?!\s*(금)?\s*(없|無|x|0원))/i, '집에 빚이 있음', 1], [/가압류|압류|경매|신탁/, '권리 문제 가능성', 2], [/주인\s*거주|주인\s*전세/, '주인이 살고 있음', 0], [/즉시\s*입주|바로\s*입주/, '바로 입주', 0], [/협의|네고|조정\s*가능/, '값 협의 가능', 0], [/분양권|입주권/, '분양권·입주권', 1], [/지분|공유\s*(물건|등기|지분)/, '지분 매물 가능성', 2]];
  for (const [re, t, w] of F) if (re.test(s)) r.flags.push([t, w]); return r;
}
const HR = /^[\s\-=_*~·•ㅡ─━]*$/;
// 가로줄과 빈 줄은 칸막이로 보고, 이름과 값이 다 찬 뒤 새 단지 이름이 나오면 새 매물로 나눈다
export function splitListings(text) {
  const cost = s => money(clean(s)).length || rentOf(s), B = []; let cur = []; const flush = () => { if (cur.length) B.push(cur.join('\n')); cur = []; };
  for (const l of text.split('\n').map(x => x.trim())) { if (HR.test(l)) { flush(); continue; } const c = cur.join('\n'); if (cur.length && cost(c) && names(c).length && names(l).length) flush(); cur.push(l); }
  flush(); const G = B.filter(b => cost(b) && names(b).length); return G.length > 1 ? G : [text];
}

// 중개사 답장 여러 개 → 견적
export function readQuotes(text, base, cap) {
  const out = []; for (const raw of text.split(/\n+/).map(x => x.trim()).filter(Boolean)) {
    const s = clean(raw); let fee = null, how = ''; const r = /(\d(?:\.\d{1,3})?)\s*(?:%|퍼센트|프로)/.exec(s), m = money(s)[0], half = /반값|절반|50\s*%/.test(s);
    if (half) { fee = cap / 2; how = '상한의 절반'; } else if (r && +r[1] <= 1) { fee = base * +r[1] / 100; how = r[1] + '%'; } else if (m) { fee = m.v; how = m.t; } else { const k = /(\d{2,4})\s*(?:에|이면|으로|정도|$)/.exec(s); if (k && +k[1] >= 30) { fee = +k[1]; how = k[1] + '만'; } }
    const nm = /([가-힣A-Za-z0-9]{2,12}\s*(?:공인중개사사무소|공인중개사|공인|부동산중개|부동산|중개사|중개))/.exec(raw); if (fee == null) { if (out.length && !nm) out[out.length - 1].memo += ' ' + raw; continue; }
    out.push({ n: nm ? nm[1] : `${out.length + 1}번째 답장`, fee, how, vat: /부가세\s*(포함|없)|vat\s*포함/i.test(s), over: fee > cap * 1.0001, memo: raw });
  } return out.sort((a, b) => a.fee * (a.vat ? 1 : 1.1) - b.fee * (b.vat ? 1 : 1.1));
}

// 등기부 글 판독
export function readDeed(text) {
  const s = text.replace(/\s+/g, ' '), F = [], add = (lv, t, d) => F.push({ lv, t, d }); const dead = new Set([...s.matchAll(/(\d+(?:-\d+)?)\s*번\s*(근저당권|전세권|가압류|압류|가처분|가등기|임차권)[^\d]{0,14}말소/g)].map(m => m[2] + m[1]));
  const L = []; for (const m of s.matchAll(/(\d{1,2})\s*근저당권설정[^말]{0,260}?채권최고액\s*금?\s*([\d,]+)\s*원/g)) if (!dead.has('근저당권' + m[1])) L.push(+m[2].replace(/,/g, '') / 10000); if (!L.length) for (const m of s.matchAll(/채권최고액\s*금?\s*([\d,]+)\s*원/g)) L.push(+m[1].replace(/,/g, '') / 10000);
  const live = (re, k) => { const a = [...s.matchAll(re)].length, b = [...dead].filter(x => x.startsWith(k)).length + (k === '경매' ? [...s.matchAll(/경매개시결정[^.]{0,12}말소/g)].length : 0); return Math.max(0, a - b); };
  if (/신탁(?!원부.{0,6}말소)/.test(s) && !/신탁등기말소|신탁\s*말소/.test(s)) add(2, '신탁된 집이에요', '집주인이 아니라 신탁회사 동의가 있어야 계약이 유효해요. 신탁원부를 꼭 떼어 보세요.');
  if (live(/경매개시결정/g, '경매') > 0) add(2, '경매가 시작된 기록', '지금도 진행 중인지 법원 경매정보에서 확인하세요.'); if (live(/(?<!가)압류(?!\S{0,12}말소)/g, '압류') > 0) add(2, '압류 기록', '세금이나 보험료가 밀렸을 수 있어요. 완납증명서를 요구하세요.'); if (live(/가압류(?!\S{0,12}말소)/g, '가압류') > 0) add(2, '가압류 기록', '빚 다툼이 걸려 있어요. 풀리기 전에는 계약금을 보내지 마세요.');
  if (live(/가처분(?!\S{0,12}말소)/g, '가처분') > 0) add(2, '가처분 기록', '소유권 다툼이 있을 수 있어요.'); if (live(/가등기(?!\S{0,12}말소)/g, '가등기') > 0) add(2, '가등기 기록', '나중에 소유권이 다른 사람에게 넘어갈 수 있어요.'); if (live(/임차권(?!\S{0,14}말소)/g, '임차권') > 0) add(2, '임차권등기', '이전 세입자가 보증금을 돌려받지 못한 적이 있어요.'); if (live(/전세권설정(?!\S{0,12}말소)/g, '전세권') > 0) add(1, '전세권 설정', '앞선 전세권이 있어요. 말소 조건을 계약서에 적으세요.');
  if (/공유자|지분\s*\d+\s*분의/.test(s)) add(1, '주인이 여러 명', '모든 주인의 동의나 위임장이 필요해요.'); const y = [...s.matchAll(/소유권이전[^\d]{0,30}(20\d\d)년\s*(\d{1,2})월/g)].map(m => +m[1] * 12 + +m[2]).sort((a, b) => b - a)[0]; if (y && DB.y * 12 + DB.m - y < 6) add(1, '주인이 바뀐 지 여섯 달이 안 됐어요', '전세라면 보증보험 가입이 되는지 먼저 확인하세요.');
  return { debt: L.reduce((a, b) => a + b, 0), n: L.length, F: F.sort((a, b) => b.lv - a.lv), ok: /등기사항전부증명서|등기부|갑\s*구|을\s*구|소유권|근저당/.test(s) };
}

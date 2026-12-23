// 매물 문자, 중개사 답장, 등기부 글을 읽는다. 모두 기기 안에서 처리하고 밖으로 보내지 않는다
import { DB, searchComplex, norm } from './data.js';
import { mentions, money, clean } from './nlp.js';

export function readListing(text) {
  const s = clean(text), C = mentions(s, 1)[0] || null, M = money(s), r = { raw: text.trim(), c: C, flags: [] };
  r.deal = /월세|\d\s*\/\s*\d{2,3}\s*(만|$)/.test(s) && !/매매/.test(s) ? 'wolse' : /전세/.test(s) && !/매매|전세\s*(끼|안)|세\s*안고|갭/.test(s) ? 'jeonse' : 'sale';
  let p = 0; const mm = /매매(?:가)?\s*[:：]?\s*/.exec(s); if (mm) { const k = M.find(m => m.i >= mm.index); if (k) p = k.v; } if (!p && M.length) p = Math.max(...M.map(m => m.v)); if (!p) { const k = /(?:매매|전세|가격)\s*[:：]?\s*(\d{4,7})(?!\d)/.exec(s); if (k) p = +k[1]; }
  r.p = p / 10; // 10만원 단위
  const je = /(?:전세|세)\s*(?:끼고|안고|금)?\s*[:：]?\s*$/; for (const m of M) if (m.v !== p && je.test(s.slice(Math.max(0, m.i - 8), m.i))) r.je = m.v / 10;
  let f = /(\d{1,2}|고|중|저)\s*(?:층)?\s*\/\s*(\d{1,2})\s*층?/.exec(s), a = /(\d{2,3})(?:\.\d+)?\s*[A-Za-z]?\s*\/\s*(\d{2,3})(?:\.\d+)?\s*(?:㎡|m2|m²)/.exec(s), top = 0;
  if (f && a && f.index === a.index) f = null; if (f) { top = +f[2]; r.f = /\d/.test(f[1]) ? +f[1] : Math.max(1, Math.round(top * { 고: .82, 중: .5, 저: .14 }[f[1]])); r.ft = f[1] + '/' + top + '층'; } else if ((f = /(\d{1,2})\s*층/.exec(s))) { r.f = +f[1]; r.ft = f[1] + '층'; } else if ((f = /(고층|중층|저층|탑층|1층)/.exec(s))) { const T = C?.top || 20; r.f = { 고층: Math.round(T * .82), 중층: Math.round(T * .5), 저층: 3, 탑층: T, '1층': 1 }[f[1]]; r.ft = f[1]; }
  let ar = a ? Math.min(+a[1], +a[2]) : 0; if (!ar) { a = /(?:전용\s*)?(\d{2,3})(?:\.\d+)?\s*[A-Za-z]?\s*(?:㎡|m2|m²|타입|제곱)/.exec(s); if (a) ar = +a[1]; } if (!ar) { a = /(\d{2,3})\s*평/.exec(s); if (a) ar = +a[1] * 2.5; }
  if (C) { const rest = s.replace(C.n, ' '); if (!ar) { a = /(?:^|\s)(\d{2,3})\s*[A-Z]?(?=\s)/.exec(rest.replace(/\d+(\.\d+)?\s*(억|천|만|층|동|호|년|세대)/g, ' ')); if (a && +a[1] >= 20 && +a[1] < 300) ar = +a[1]; } const L = C.t.map(j => DB.T[j]); r.t = ar ? L.sort((x, y) => Math.abs(x.a - ar) - Math.abs(y.a - ar))[0] : DB.T[C.m]; r.guess = !ar; if (ar && Math.abs(r.t.a - ar) > 12) r.guess = true; }
  const F = [[/급매|급급매|초급매/, '급매라고 적힘', 0], [/세\s*안고|세\s*끼|전세\s*(끼|안)|갭/, '세입자가 있음', 1], [/올수리|특올|풀\s*수리|인테리어/, '수리됨', 0], [/융자|근저당|채권최고/, '집에 빚이 있음', 1], [/가압류|압류|경매|신탁/, '권리 문제 가능성', 2], [/주인\s*거주|주인\s*전세/, '주인이 살고 있음', 0], [/즉시\s*입주|바로\s*입주/, '바로 입주', 0], [/협의|네고|조정\s*가능/, '값 협의 가능', 0], [/분양권|입주권/, '분양권·입주권', 1], [/지분|공유/, '지분 매물 가능성', 2]];
  for (const [re, t, w] of F) if (re.test(s)) r.flags.push([t, w]); return r;
}
export function splitListings(text) { const B = text.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean); if (B.length > 1) return B; const L = text.split('\n').map(x => x.trim()).filter(Boolean); return L.length > 1 && L.filter(l => money(clean(l)).length && mentions(l, 1).length).length >= 2 ? L : [text]; }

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

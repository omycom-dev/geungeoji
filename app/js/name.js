// 매물 글에서 단지 찾기. 중개사와 매물 앱이 쓰는 이름은 실거래 신고 이름과 자주 다르다(잠실5단지와 주공아파트 5단지, 목동14단지와 목동신시가지14).
// 단지마다 신고 이름과 K-apt 이름을 두 글자씩 쪼개 두고, 글에 나온 조각의 드문 정도를 더해 견준다. 동네와 단지 번호가 어긋나면 깎는다
import { DB, gOf, dOf, searchComplex } from './data.js';

// 부르는 말이 여럿인 이름을 한 가지로. 저장해 둔 기록의 열쇠(norm)와는 따로 쓴다
const SYN = [[/the\s*-?\s*sharp|더샾/g, '더샵'], [/i\s*-?\s*park|아이팍/g, '아이파크'], [/sk\s*-?\s*view|에스케이\s*뷰/g, 'sk뷰'], [/(?:에스|s)\s*-?\s*(?:클래스|class)/g, 's클래스'], [/[e이]\s*-?\s*편한\s*세상/g, 'e편한세상'], [/sky\s*-?\s*view|스카이\s*뷰/g, '스카이뷰'], [/에스케이/g, 'sk'], [/엘에이치/g, 'lh'], [/엘지/g, 'lg'], [/지에스/g, 'gs'], [/케이씨씨/g, 'kcc'], [/디엠씨/g, 'dmc'], [/hill\s*state/g, '힐스테이트'], [/xi(?![a-z])/g, '자이'], [/레미안|raemian/g, '래미안'], [/푸르지요|푸르지호|prugio/g, '푸르지오'], [/서밋|summit/g, '써밋'], [/케슬|castle/g, '캐슬'], [/펠리스|palace/g, '팰리스'], [/class/g, '클래스'], [/view/g, '뷰'], [/city/g, '시티'], [/park/g, '파크'], [/central/g, '센트럴'], [/weve/g, '위브'], [/acro/g, '아크로'], [/skyview/g, '스카이뷰']];
// 널리 쓰는 줄임말과 바뀌기 전 이름
const NICK = { 마래푸: '마포래미안푸르지오', 아리팍: '아크로리버파크', 래대팰: '래미안대치팰리스', 헬리오: '헬리오시티', 올파포: '올림픽파크포레온', 둔촌주공: '올림픽파크포레온', 경자이: '경희궁자이', 래퍼: '래미안퍼스티지', 신반자: '신반포자이', 고래힐: '고덕래미안힐스테이트', 마프자: '마포프레스티지자이', 개래블: '래미안블레스티지', 디퍼아: '디에이치퍼스티어아이파크', 개프자: '개포자이프레지던스', 올선: '올림픽선수기자촌', 아선: '아시아선수촌', 포일자이: '인덕원센트럴자이', 마자힐: '마곡엠밸리' };
// 동네 이름이면서 건설사 이름이기도 한 말. 뒤에 숫자만 남으면 동네로 떼지 않는다(대림1차, 삼성2차)
const BR = /^(대림|삼성|금호|화성|신원|신창|신성|신안|성원|동부|청구|두산|상록|장미|주공|현대|우성|한양)$/;
const CUT = /[\s()\[\]·,\/|~&+_:;!?"'“”‘’*#@{}<>.\-]+/, DROP = /아파트|주상복합|도시형생활주택/g;
const MAY = /[a-zⅰ-ⅹ\d]|에스|엘|지에스|이\s*-?\s*편|케이|디엠씨|더샾|아이팍|레미안|서밋|케슬|펠리스|스카이|푸르지[요호]/; // 바꿀 것이 있을 때만 바꾼다
const syn = s => !MAY.test(s = String(s).toLowerCase()) ? s : SYN.reduce((t, [a, b]) => t.replace(a, b), s.replace(/(\d)\.(\d)(?!\d)/g, '$1$2').replace(/ⅰ/g, '1').replace(/ⅱ/g, '2').replace(/ⅲ/g, '3')); // 2.0 은 20, Ⅱ는 2로
const plain = s => syn(s).split(CUT).join('').replace(DROP, '');
// 이름 한 가지를 글자(숫자는 |)와 단지·차 번호로 나눈다. '현대6차(78~81동)'의 괄호처럼 숫자뿐인 괄호는 버린다
const split = n => { const t = plain(String(n).replace(/\(([^)가-힣]*|[\d~·,.\-\s]*동|고층|저층|주상복합|도시형.*?|임대|분양)(\)|$)/g, ' ')), no = new Set(); return { s: t.replace(/(\d+)\s*(단지|차|블록|블럭|bl|동|호)?/g, (m, d) => { if (+d < 100) no.add(+d); return '|'; }).replace(/제\|/g, '|').replace(/^\||\|$/g, ''), no }; };
const grams = s => { const o = []; for (const p of s.split('|')) for (let i = 0; i + 2 <= p.length; i++) o.push(p.slice(i, i + 2)); return o; };

let IX = null;
// 동네를 부르는 말: 시군구, 동, 그리고 분당·평촌처럼 따로 부르는 이름
const AREA = { 분당: ['성남 분당구'], 평촌: ['안양 동안구'], 일산: ['고양 일산동구', '고양 일산서구'], 동탄: ['화성 동탄구'], 수지: ['용인 수지구'], 기흥: ['용인 기흥구'], 영통: ['수원 영통구'], 검단: ['인천 검단구'], 산본: ['군포시'], 광교: ['수원 영통구', '용인 수지구'], 판교: ['성남 분당구'], 위례: ['성남 수정구', '하남시', '서울 송파구'], 미사: ['하남시'], 송도: ['인천 연수구'], 청라: ['인천 서구', '인천 서해구'], 운정: ['파주시'], 인덕원: ['안양 동안구', '의왕시'], 다산: ['남양주시'], 별내: ['남양주시'], 배곧: ['시흥시'], 목동: ['서울 양천구'], 상계: ['서울 노원구', '서울 도봉구'], 흑석: ['서울 동작구'], 잠실: ['서울 송파구'], 반포: ['서울 서초구'], 여의도: ['서울 영등포구'] };
export function warm() {
  if (IX && IX.of === DB.C) return IX; const P = new Map(), K = [], put = (w, kind, id) => { if (w.length < 2) return; const e = P.get(w) || { g: new Set(), d: new Set(), full: 0 }; e[kind].add(id); P.set(w, e); return e; };
  for (const g of DB.G) { const L = g.n.split(' '); L.forEach((w, i) => { if (/^(경기|서울|인천)$/.test(w)) { const e = put(w, 'g', g.i); e.sd = 1; return; } const e = put(w, 'g', g.i); if (e && /[시군구]$/.test(w)) e.full = 1; if (/[시군구]$/.test(w) && w.length > 2) put(w.slice(0, -1), 'g', g.i); if (i < L.length - 1 || /시$/.test(w)) put(w.replace(/시$/, '') + '시', 'g', g.i); }); }
  P.set('경기', { g: new Set(), d: new Set(), full: 0, sd: 1 });
  for (const d of DB.D) { const w = d.n.split(' ')[0], e = put(w, 'd', d.i); if (e) e.full = 1; const s = w.replace(/\d*가?동$|\d*가$|[읍면리]$/, ''); if (s !== w) put(s, 'd', d.i); }
  for (const [w, L] of Object.entries(AREA)) for (const g of DB.G) if (L.includes(g.n)) { const e = put(w, 'g', g.i); if (e) e.area = 1; }
  const df = new Map(), post = new Map();
  for (const c of DB.C) { const k = []; for (const n of [c.n, /\(.*[가-힣]/.test(c.n) ? c.n.replace(/\([^)]*\)?/g, ' ') : '', c.al]) { if (!n) continue; const a = split(n); if ((a.s.length > 1 || a.no.size) && !k.some(b => b.s === a.s && [...a.no].join() === [...b.no].join())) k.push(a); } const all = new Set(); for (const x of k) { x.g = grams(x.s); x.g.forEach(g => all.add(g)); } K[c.i] = k; for (const g of all) { df.set(g, (df.get(g) || 0) + 1); let L = post.get(g); if (!L) post.set(g, L = []); L.push(c.i); } }
  const N = DB.C.length, idf = g => Math.min(8.5, Math.log(N / (df.get(g) || .5))); return IX = { of: DB.C, P, K, post, idf };
}
// 이름 앞에 붙은 동네 글자. 글에 안 적혔어도 흠이 아니다(의왕내손e편한세상 = 내손동 e편한세상)
const head = (s, c) => { const L = [...gOf(c).n.split(' ').flatMap(w => [w, w.replace(/[시군구]$/, '')]), ...(w => [w, w.replace(/\d*가?동$|[읍면리]$/, '')])(dOf(c).n.split(' ')[0]), ...Object.keys(AREA).filter(w => AREA[w].includes(gOf(c).n)), '신도시', '지구', '역'].filter(w => w.length > 1 || w === '역'); let p = 0, go = true; while (go) { go = false; for (const w of L) if (s.startsWith(w, p) && s.length - p - w.length >= 2) { p += w.length; go = true; break; } } return p; };

const SKIP = /^(매매|전세|월세|급매|급급매|초급매|반전세|단기|매물|추천|남향|북향|동향|서향|남동향|남서향|북동향|북서향|정남향|올수리|특올수리|수리|확장|입주|협의|즉시|주인|거주|세안고|갭투자|융자|융자무|무융자|없음|역세권|초역세권|도보|고층|중층|저층|탑층|로얄층|로얄동|실매물|최저가|네고|가능|전용|공급|보증금|관리비|방|욕실|타입|호가|시세|실거래|실거래가|최고가|신고가|부동산|공인중개사|공인중개사사무소|네이버|매물번호|확인매물|집주인|아파트|초품아|학군|공원뷰|한강뷰|뷰|풀옵션|에어컨|상태|좋은|깨끗|인테리어|특급|신축|구축|빌라|오피스텔|주택|단독주택|상가|상가주택|분양|직방|호갱노노|네이버페이|네이버부동산|kb부동산|아실|다방|피터팬|예산|학교|지하철|버스|공원|한강)$/;
// 건설사 이름만으로 된 낱말. 글에 있는데 그 단지 이름에 없으면 다른 단지일 때가 많다(목련마을 신동아와 목련마을 한신)
const BLD = /^(현대|우성|신동아|한신|삼성|대우|주공|벽산|쌍용|두산|롯데|경남|건영|청구|선경|한양|금호|대림|동아|극동|삼익|삼환|우방|동신|태영|라이프|럭키|lg|효성|코오롱|한라|풍림|성원|동부|진흥|미도|임광|신안|세종|한일|한진|동성|대원|부영|일신|동문|대동|신성|진로|한화|sk|gs)$/;
export function rank(text, n = 12) {
  const X = warm(), T0 = String(text).replace(/https?:\/\/\S+/g, ' ').replace(/(\d{1,2}(?:\s*[,·~]\s*\d{1,2})+)\s*(차|단지)/g, (m, L, u) => L.split(/\D+/).map(x => x + u).join(' ')) /* 1,2차 */.replace(/(둔촌|고덕|가락|잠실|개포)\s+(주공|시영)/g, '$1$2').replace(/([가-힣]{2,4})\s+(?=\d{1,2}\s*단지)/g, (m, a) => X.P.has(a) ? a : m) /* 목동 14단지 */, W = [], no = new Set();
  for (let w of syn(T0).split(CUT)) {
    w = w.replace(DROP, ''); if (!w) continue; const tail = /\d+(단지|차)?$/.exec(w)?.[0] || '', nk = NICK[w.slice(0, w.length - tail.length)]; if (nk) w = nk + tail;
    if (SKIP.test(w) || /^\d+(\.\d+)?(억|천|만|원|층|동|호|평|평형|㎡|m2|m²|타입|분|년|월|일|개|세대|[a-z])?/.test(w) && !/^\d{1,2}(단지|차)/.test(w)) { W.push(null); continue; }
    for (const m of w.matchAll(/(?<!\d)(\d{1,2})(?!\d)\s*(단지|차|블록|블럭|bl)?(?!\s*(?:층|억|천|만|동|호|평|분|㎡|m|년|월|일))/g)) no.add(+m[1]); W.push(w.replace(/\d+(단지|차|블록|블럭|bl|동|호)?/g, '|'));
  }
  // 글에 적힌 동네(R)와, 낱말에서 앞에 붙은 동네를 뗀 나머지(V). '송파역 도보 5분'의 역은 이 집의 동네가 아닐 수 있어 약하게 본다
  const R = [], V = W.map(w => w ? [w] : []), Q = new Map(), see = (g, i) => { let z = Q.get(g); if (!z) Q.set(g, z = new Set()); if (i >= 0) z.add(i); };
  W.forEach((w, i) => {
    if (!w) return; const e = X.P.get(w); if (e) { R.push({ e, i, w, k: e.sd ? .15 : e.full || e.area ? 1 : .7 }); return; } if (/역$/.test(w) && X.P.get(w.slice(0, -1))) { R.push({ e: X.P.get(w.slice(0, -1)), i, w: w.slice(0, -1), k: .25 }); return; }
    let r = w; for (let k = 0; k < 3; k++) { let hit = 0; for (let L = Math.min(6, r.length - 1); L >= 2; L--) { const q = X.P.get(r.slice(0, L)), z = r.slice(L); if (q && (z.length >= 2 || z === '|' && !BR.test(r.slice(0, L)))) { R.push({ e: q, i, w: r.slice(0, L), k: q.sd ? .15 : q.g.size ? .8 : q.full ? .9 : .6, pre: 1 }); r = z.replace(/^역(?=..)/, ''); V[i].push(r); hit = 1; break; } } if (!hit) break; }
  });
  V.forEach((L, i) => { if (L.length) grams(L[0]).forEach(g => see(g, i)); }); let prev = ''; for (const L of V) { const w = L[0] || ''; if (prev && w && !/\|$/.test(prev) && !/^\|/.test(w)) see(prev.slice(-1) + w[0], -1); prev = w; }
  const units = new Set(V.flat().flatMap(u => [u, ...u.split('|')]).filter(Boolean)), off = []; let flat = ''; W.forEach((w, i) => { if (!w) { flat += ' '; return; } const z = w.replace(/\|/g, ''); V[i].forEach(u => off.push(flat.length + z.length - u.replace(/\|/g, '').length)); flat += z; }); /* 이름은 낱말이 시작하는 자리나 동네를 뗀 자리에서 시작해야 통째로 맞은 것이다 */ const only = R.filter(r => r.pre && V[r.i].at(-1) === '|').length > 0 && no.size, pure = new Set(R.filter(r => !r.pre && !BR.test(r.w)).map(r => r.i)), bld = [...units].filter(u => BLD.test(u)), vil = [...units].filter(u => /^[가-힣]{2,4}마을$/.test(u));
  const acc = new Map(); for (const g of Q.keys()) { const L = X.post.get(g); if (L) { const v = X.idf(g); for (const i of L) acc.set(i, (acc.get(i) || 0) + v); } }
  const inR = (c, r) => r.e.d.has(c.d) ? 2 : r.e.g.has(c.g) ? 1 : 0, pop = c => Math.min(3, Math.sqrt(c.n12) * .32 + Math.min(1, c.hh / 2500)), out = [];
  if (only) for (const c of DB.C) if (R.some(r => r.k >= .4 && inR(c, r)) && X.K[c.i].some(x => [...x.no].some(z => no.has(z)))) acc.set(c.i, Math.max(acc.get(c.i) || 0, 99)); // '하안12단지'처럼 동네와 번호뿐인 이름
  const cand = [...acc].sort((a, b) => b[1] - a[1]), lim = cand[Math.min(cand.length - 1, 900)]?.[1] || 0;
  for (const [i, v] of cand) {
    const c = DB.C[i]; if (c.n12 < 1 && c.hh < 100) continue; if (v < lim || v < 2.2) break; let best = null;
    for (const x of X.K[i]) {
      const hp = x.hp ??= head(x.s, c), opt = x.opt ??= new Set(grams(x.s.slice(0, hp + (hp ? 1 : 0)))), G = x.set ??= new Set(x.g), rx = x.rx ??= x.s.slice(hp).replace(/\|/g, ''); let m = 0, miss = 0, own = 0; const tw = new Set();
      for (const g of G) { const z = Q.get(g), f = X.idf(g); if (opt.has(g)) { if (z) own++; continue; } if (z) { m += f; z.forEach(q => tw.add(q)); } else miss += f; }
      let reg = 0, bad = 0, dong = 0; const seen = new Set(); for (const r of R) { const q = inR(c, r); if (q) { const key = q + ':' + r.w; if (!seen.has(key)) { seen.add(key); reg += (q > 1 ? 10 : 7) * r.k; } if (q > 1 || r.k >= .7) dong = Math.max(dong, q); } else if (!r.e.sd && !x.s.includes(r.w)) bad = Math.max(bad, r.k); } reg = Math.min(17, reg);
      let u = 0; for (const q of tw) { const w = V[q].length > 1 && (dong || R.some(r => r.i === q && r.e.sd)) ? V[q].at(-1) : V[q][0]; for (const g of grams(w)) if (!G.has(g)) u += X.idf(g); }
      let nm = 0, hit = 0; if (x.no.size && no.size) { hit = [...x.no].filter(z => no.has(z)).length; nm = !hit ? -14 : hit === x.no.size ? 4 : 1.5; } else if (x.no.size) nm = -1.6; else if (no.size) nm = -4;
      const eq = rx.length > 1 && (units.has(rx) || units.has(x.s) || units.has(x.s.replace(/\|/g, ''))), part = rx.length === 2 && dong && [...units].some(z => z.startsWith(rx) || z.endsWith(rx)), sg = x.sg ??= x.s.slice(hp).split('|').filter(z => z.length > 1), whole = eq || rx.length > 3 && off.some(p => flat.startsWith(rx, p)) || sg.length > 1 && sg.every(z => [...units].some(q => q.startsWith(z)));
      const bare = only && hit && dong && !m; if (!m && !bare) continue; if (!bare && ![...tw].some(q => !pure.has(q)) && !([...tw].some(q => W[q] === x.s || W[q] === rx) && R.some(r => !tw.has(r.i) && inR(c, r) > 1))) continue; /* 동네 이름만 맞은 것. 방이동 대림처럼 다른 낱말이 동네를 말해 주면 괜찮다 */ if (R.some(r => r.pre && r.k > .5 && tw.has(r.i) && !inR(c, r) && !x.s.includes(r.w))) continue; /* 의왕파크푸르지오를 동탄 파크푸르지오로 읽지 않게 */ if (rx.length <= 2 && !eq && !part && !bare) continue;
      const s = bare ? nm + reg - 4 + Math.min(6, Math.sqrt(c.hh) / 8) + (/주공|신시가지/.test(x.s) ? 3 : 0) : m * (nm < -10 ? .5 : 1) - miss * .4 - Math.min(14, u * .36) + nm + reg - 14 * bad + (whole ? 5 : 0) + (units.has(x.s) ? 3 : 0) + (x === X.K[i][0] ? 1 : 0) + (own ? 1 : 0) - Math.min(12, bld.filter(b => !X.K[i].some(z => z.s.includes(b))).length * 6) - (vil.some(b => !X.K[i].some(z => z.s.includes(b.slice(0, -2)))) ? 8 : 0), rec = bare ? 1 : m / (m + miss), prec = bare ? 1 : m / (m + u);
      if (!best || s > best.s) best = { c, s, rec, prec, m, reg, bad, dong, whole, full: units.has(x.s), nm, key: x.s, u, bare };
    }
    if (!best) continue; best.s += pop(c); out.push(best);
  }
  return out.sort((a, b) => b.s - a.s).slice(0, n);
}
// 받아들일 만한지: 드문 조각이 충분히 맞고, 적힌 동네와 어긋나지 않아야 한다
export const sure = h => !!h && h.nm > -10 && (h.dong ? h.bare || h.rec >= (h.dong > 1 ? .42 : .75) && h.s >= 9 || h.prec >= .8 && h.s >= 6 : h.whole ? h.s >= 9 && (!h.bad || h.m >= 12) : h.rec >= .75 && h.prec >= .7 && h.s >= (h.bad > .5 ? 24 : 13));
// 가장 그럴듯한 단지. 비슷하게 맞는 곳이 여럿이면 그 크기가 있고 값이 맞는 곳을 고르고, 나머지는 후보로 남긴다. fit: 단지가 글의 크기와 값에서 벗어난 정도
export function pick(H, fit) {
  const t = H[0]; if (!t) return null; const L = H.filter(h => h.s >= t.s - 9).map(h => [(t.s - h.s) * (t.dong ? .2 : .11) + (fit ? fit(h.c) : 0), h.c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  L[0].alts = L.slice(1, 6); return L[0];
}
export const names = text => rank(text, 60).filter(sure);
// 신고 이름과 많이 다른 이름만 함께 보여 준다(주공아파트 5단지, 잠실5단지)
export const aka = c => c.ka && !c.ka.includes(c.k) && !c.k.includes(c.ka) ? c.al : '';
// 이름으로 찾기: 적은 그대로 찾고, 모자라면 비슷한 이름까지 찾는다(목동14단지, 광교중흥S클래스, 마래푸)
export function find(q, n = 30) {
  const L = searchComplex(q, n); if (L.length > 5 || q.trim().length < 3 || /^[ㄱ-ㅎ\s]+$/.test(q.trim())) return L;
  for (const h of rank(q, 12)) if (h.nm > -10 && h.s >= 9 && (h.rec >= .5 || h.prec >= .8) && !L.includes(h.c)) L.push(h.c); return L.slice(0, n);
}
// 말로 물을 때 나온 단지들. '마래푸 vs 공덕자이', '슈르랑 위버필드'처럼 이어 말하면 하나씩 찾는다. 확실한 것만 돌려주고, 없으면 빈 목록
const BRAND=/^(래미안|힐스테이트|푸르지오|자이|더샵|아이파크|롯데캐슬|e편한세상|아크로|디에이치|센트레빌|위브|두산위브|sk뷰|써밋|포레나|스위첸|하늘채|꿈에그린)$/;
let SAME=null; const twin=c=>{ if(!SAME){ SAME=new Map(); for(const x of DB.C){ const L=SAME.get(x.k); L?L.push(x):SAME.set(x.k,[x]); } } return SAME.get(c.k).some(x=>x.g!==c.g&&x.hh>=c.hh*.3); }; // 다른 시군구에 비슷한 크기로 같은 이름이 또 있나
const vague=h=>{ const k=h.key.replace(/\|/g,''); return !h.dong&&(BRAND.test(k)||h.full&&k.length<6&&twin(h.c)||k.length<3&&h.c.hh<1000); };
const ok=p=>h=>!h.bad&&(h.full||h.whole&&(h.m>=6||h.dong>1)||(h.bare||!h.m)&&/\d\s*단지/.test(p)||h.dong>1&&h.nm>3&&h.rec>.9);
export const talk = (text,n=3)=>{
  const Z=String(text).split(/\s*vs\.?\s*|,|\/|(?<=[가-힣A-Za-z0-9])(?:이랑|랑|하고|과|와)\s+/i), O=Z.map(p=>{ const H=names(p).filter(ok(p)); return H.length&&!vague(H[0])?pick(H):null; });
  // 못 찾은 쪽은 함께 말한 단지의 동네를 붙여 한 번 더 찾는다(대치 은마 vs 미도, 슈르랑 위버필드)
  const q=O.find(Boolean); if(q&&Z.length>1) O.forEach((c,i)=>{ if(c||!Z[i].trim()) return; for(const w of [dOf(q).n,q.n.slice(0,2)]){ const H=names(w+' '+Z[i]).filter(h=>h.c!==q&&!h.bad&&(h.dong>1||h.whole)&&h.c.g===q.g); if(H.length){ O[i]=pick(H); return; } } });
  return [...new Set(O.filter(Boolean))].slice(0,n); };
// 이름은 알아들었는데 여러 동네에 있어 어디인지 모를 때, 그 이름(우성, 주공1단지, 자이)
export const vagueName = text => { const h = names(text).filter(ok(text))[0]; return h && vague(h) && !/^(우리|보람|행복|사랑|미래|하나|제일|중앙|대신|희망|무지개|한마음|새한)/.test(h.key) ? h.c.n : ''; };

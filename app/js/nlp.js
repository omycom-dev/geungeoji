// 말로 찾기: 문장을 조건으로 바꾸고, 실거래 데이터에서 골라 이유를 붙인다. 네트워크 없이 기기 안에서 동작.
import { DB, norm, station, commute, conf, AMEN, walkMin, isWalk, gOf, dOf } from './data.js';
import { loanLimit, buyCost } from './calc.js';

const GAL = {
  강남3구: ['강남구', '서초구', '송파구'], 강남삼구: ['강남구', '서초구', '송파구'], 마용성: ['마포구', '용산구', '성동구'], 노도강: ['노원구', '도봉구', '강북구'], 금관구: ['금천구', '관악구', '구로구'],
  분당: ['성남 분당구'], 평촌: ['안양 동안구'], 일산: ['고양 일산동구', '고양 일산서구'], 동탄: ['화성 동탄구'], 병점: ['화성 병점구'], 검단: ['검단구'], 수지: ['용인 수지구'], 기흥: ['용인 기흥구'], 영통: ['수원 영통구'],
  성남: ['성남 분당구', '성남 수정구', '성남 중원구'], 용인: ['용인 수지구', '용인 기흥구', '용인 처인구'], 수원: ['수원 영통구', '수원 권선구', '수원 장안구', '수원 팔달구'], 안양: ['안양 동안구', '안양 만안구'], 고양: ['고양 일산동구', '고양 일산서구', '고양 덕양구'],
  부천: ['부천 원미구', '부천 소사구', '부천 오정구'], 안산: ['안산 단원구', '안산 상록구'], 화성: ['화성 동탄구', '화성 병점구', '화성 효행구', '화성 만세구'],
};
const DAL = {
  판교: ['판교동', '삼평동', '백현동', '운중동'], 광교: ['이의동', '원천동', '하동', '상현동'], 위례: ['창곡동', '학암동'], 송도: ['송도동'], 청라: ['청라동'], 미사: ['망월동', '선동'], 목동: ['목동', '신정동'], 산본: ['산본동', '금정동'], 마곡: ['마곡동'],
  여의도: ['여의도동'], 다산: ['다산동'], 별내: ['별내동'], 운정: ['목동동', '동패동', '와동동', '야당동'], 옥정: ['옥정동'], 배곧: ['배곧동'], 고덕: ['고덕동', '상일동', '강일동'], 상암: ['상암동'],
};
const SAL = { 마곡: '마곡나루', 가산: '가산디지털단지', 구로: '구로디지털단지', 상암: '디지털미디어시티', dmc: '디지털미디어시티', 테헤란로: '선릉', 코엑스: '삼성', 삼성동: '삼성', 종로: '종로3가', 을지로: '을지로입구', 송도: '인천대입구', 과천청사: '정부과천청사', 광교: '광교중앙', 서초: '서초', 문정: '문정', 시청: '시청', 종각: '종각', 분당: '서현', 수내: '수내', 인천: '인천시청', 마포: '마포', 용산: '용산', 서울역: '서울역', 영등포: '영등포', 강서: '마곡', 삼성전자: '매탄권선' };
const NEAR = [['초', /초품아|초등학교|초등|학군|학교/], ['공', /공원|산책|숲세권|녹지/], ['테', /테니스/], ['마', /마트|장보기/], ['백', /백화점/], ['병', /병원/], ['도', /도서관/], ['수', /수영/]];
const MON = /(\d+(?:\.\d+)?)\s*억(?:\s*([1-9]\d{3}(?![\d.])(?!\s*(?:㎡|년|세대|동|호|[A-Za-z]))|\d+(?:\.\d+)?(?![\d.])(?!\s*(?:㎡|평|타입|층|m2|m²|\/|동|호|년|세대|인|명|분|[A-Za-z])))\s*(천|백)?\s*(?:만)?\s*원?)?|(\d+(?:[.,]\d+)?)\s*(천만|천|백만|만)(?!\s*세대)\s*원?/g;

export const clean = s => String(s).replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/\s+/g, ' ');
export function money(s) {
  const out = []; let m; MON.lastIndex = 0;
  while ((m = MON.exec(s))) {
    let v;
    if (m[1]) { v = +m[1] * 10000; if (m[2]) { const x = +m[2]; v += m[3] === '천' ? x * 1000 : m[3] === '백' ? x * 100 : x < 10 ? x * 1000 : x; } }
    else v = +m[4].replace(',', '') * { 천만: 1000, 천: 1000, 백만: 100, 만: 1 }[m[5]];
    out.push({ v, i: m.index, e: m.index + m[0].length, t: m[0].trim() });
  }
  return out;
}
const findStation = w => { w = w.trim(); if (!w) return null; return station(SAL[w.toLowerCase()] || w) || (w.length > 2 && /[은는이가에로]$/.test(w) ? findStation(w.slice(0, -1)) : null); };

export function parse(text) {
  let s = ' ' + clean(text) + ' ';
  const Q = { deal: 'sale', near: [], work: [], g: [], d: [], raw: text };
  if (/월세/.test(s)) Q.deal = 'wolse'; else if (/전세/.test(s) && !/전세\s*(끼|안고)|갭/.test(s)) Q.deal = 'jeonse';
  const cut = (a, b) => { s = s.slice(0, a) + ' '.repeat(b - a) + s.slice(b); };
  // 금액
  for (const m of money(s)) {
    const L = s.slice(Math.max(0, m.i - 9), m.i), R = s.slice(m.e, m.e + 12);
    if (/(월급|월수입|월 소득)[^\d,]{0,5}$/.test(L)) Q.income = m.v * 12;
    else if (/(연봉|연소득|소득|수입)[^\d,]{0,5}$/.test(L) || /^\s*(을|를|씩)?\s*(벌어|벌고|벌)/.test(R)) Q.income = (Q.income || 0) + m.v;
    else if (/갭/.test(L) || /^\s*갭/.test(R)) Q.gapMax = m.v;
    else if (Q.deal === 'wolse' && m.v <= 1500) Q.moMax = m.v;
    else if (Q.deal !== 'sale') Q.depMax = m.v;
    else if (/이상|부터|넘는|초과/.test(R.slice(0, 5))) Q.priceMin = m.v;
    else if (/(현금|자본|자금|종잣돈|시드|모은|모아|투자금|가진|수중)[^\d,]{0,9}$/.test(L) || /^\s*(정도|쯤|가량)?\s*(원|이|가|은|을|를|만)?\s*(있|갖|보유|모았|모은|현금|자본|밖에)/.test(R)) Q.cash = m.v;
    else if (/^\s*(으로|로|가지고|갖고|들고)/.test(R) && m.v <= 45000) Q.cash = m.v;
    else Q.priceMax = Math.max(Q.priceMax || 0, m.v * (/^\s*대/.test(R) ? 1.1 : 1));
    cut(m.i, m.e);
  }
  // 출퇴근 시간과 직장
  const tm = /(\d{2,3})\s*분/.exec(s); if (tm) Q.mins = +tm[1];
  const addW = w => { const st = findStation(w); if (st && !Q.work.some(x => x.i === st.i) && Q.work.length < 3) { Q.work.push({ i: st.i, n: st.n }); return true; } return false; };
  const pats = [
    /(?:남편|아내|와이프|신랑|신부|배우자|본인|(?<=[\s,])(?:저|나|제|내))[은는이가]?\s*(?:직장|회사)?[은는이가]?\s*([가-힣A-Za-z0-9]{2,8}?)(?:역|에|으로|로|이|,|\s)/g,
    /(?:직장|회사|출근지|근무지|일터|출근|통근|출퇴근)[은는이가을를]?\s*(?:은|는)?\s*([가-힣A-Za-z0-9]{2,8}?)(?:역|이야|이고|인데|이라|이에요|입니다|이며|에|으로|로|,|\.|\s)/g,
    /([가-힣A-Za-z0-9]{2,8}?)(?:역)?\s*(?:까지|으로|로|에)?\s*(?:출퇴근|출근|통근|직장|회사|근무|다니|다녀|다님|\d{2,3}\s*분)/g,
  ];
  for (const p of pats) { let m; while ((m = p.exec(s))) { const w = m[1]; if (/^(도보|걸어|차로|지하철|버스|역까지|이내)$/.test(w)) continue; if (addW(w)) { const k = s.indexOf(w, m.index); cut(k, k + w.length); } p.lastIndex = m.index + Math.max(1, m[0].length - 1); } }
  // 두 직장을 '여의도랑 판교'처럼 이어 쓴 경우
  if (Q.work.length === 1) { const m = /(?:랑|하고|와|과|,|·|\/|\+)\s*([가-힣]{2,7}?)(?:역)?(?:\s|으로|로|,|에|$)/.exec(s); if (m && /출퇴근|직장|회사|맞벌이|출근|분/.test(text) && addW(m[1])) { const k = s.indexOf(m[1], m.index); cut(k, k + m[1].length); } }
  if (Q.work.length && !Q.mins) Q.mins = 45;
  // 지역
  const lab = new Set();
  for (const [k, v] of Object.entries(GAL)) if (s.includes(k)) { v.forEach(n => { const g = DB.G.find(g => g.s === n || g.n.endsWith(n)); if (g && !Q.g.includes(g.i)) Q.g.push(g.i); }); lab.add(k); cut(s.indexOf(k), s.indexOf(k) + k.length); }
  for (const [k, v] of Object.entries(DAL)) if (s.includes(k)) { DB.D.forEach(d => { if (v.includes(d.n) && !(k === '목동' && !DB.G[d.g].n.includes('양천')) && !(k === '고덕' && !DB.G[d.g].n.includes('강동')) && !(k === '산본' && !DB.G[d.g].n.includes('군포'))) Q.d.push(d.i); }); lab.add(k); cut(s.indexOf(k), s.indexOf(k) + k.length); }
  for (const g of DB.G) { const parts = g.s.split(' '), full = parts[parts.length - 1], short = full.replace(/[시군구]$/, ''); const hit = s.includes(full) ? full : short.length >= 2 && new RegExp(`(^|[\\s,·/])${short}(?=[\\s,·/에은는이가쪽권지역]|$)`).test(s) ? short : null; if (hit) { if (!Q.g.includes(g.i)) Q.g.push(g.i); lab.add(hit); } }
  if (!Q.g.length && !Q.d.length) for (const d of DB.D) { if (d.n.length < 3) continue; const sh = d.n.replace(/\d*가?동$|동$|읍$|면$/, ''); if (s.includes(d.n) || (sh.length >= 2 && new RegExp(`(^|[\\s,])${sh}(?=[\\s,에은는이가쪽]|$)`).test(s) && d.n12 > 30)) { Q.d.push(d.i); lab.add(d.n); } }
  if (/경기\s*남부|경기남부/.test(s)) { Q.box = [-1e9, 1e9, -1e9, -300]; Q.sd = 1; lab.add('경기 남부'); }
  else if (/경기\s*북부|경기북부/.test(s)) { Q.box = [-1e9, 1e9, 1200, 1e9]; Q.sd = 1; lab.add('경기 북부'); }
  else if (/경기/.test(s)) { Q.sd = 1; lab.add('경기'); } else if (/서울/.test(s) && !Q.g.length && !Q.d.length) { Q.sd = 0; lab.add('서울'); } else if (/인천/.test(s) && !Q.g.length && !Q.d.length) { Q.sd = 2; lab.add('인천'); }
  Q.label = [...lab];
  // 면적
  let m;
  if ((m = /(\d{2,3})\s*평\s*대/.exec(s))) { const p = +m[1]; Q.area = [p * 2.42, (p + 9.9) * 2.52]; Q.areaT = m[1] + '평대'; }
  else if ((m = /(\d{2,3})\s*평/.exec(s))) { const p = +m[1]; Q.area = [p * 2.48 * .93, p * 2.48 * 1.07]; Q.areaT = m[1] + '평형'; if (/평\s*(형)?\s*(이상|넘)/.test(s)) { Q.area[1] = 400; Q.areaT += ' 이상'; } }
  else if (/국평|국민\s*평형/.test(s)) { Q.area = [80, 86]; Q.areaT = '전용 84㎡'; }
  else if ((m = /(?:전용\s*)?(\d{2,3})\s*(?:㎡|제곱|타입|m2|m²)/.exec(s))) { Q.area = [+m[1] * .95, +m[1] * 1.05]; Q.areaT = `전용 ${m[1]}㎡`; }
  if ((m = /(\d)\s*(?:인|명)\s*(?:가족|가구|식구)|(\d)\s*식구/.exec(s))) Q.family = +(m[1] || m[2]); else if (/신혼|둘이|부부/.test(s)) Q.family = 2;
  if (/아이|애기|자녀|딸|아들/.test(s) && !Q.family) Q.family = 3;
  if ((m = /(\d{3,4})\s*세대/.exec(s))) Q.hh = +m[1]; else if (/대단지/.test(s)) Q.hh = 1000;
  if (/준신축/.test(s)) Q.age = [0, 15]; else if (/신축|새\s*아파트/.test(s)) Q.age = [0, 7]; else if (/재건축|30년\s*(이상|넘)/.test(s)) Q.age = [29, 99]; else if ((m = /(?:지은|입주|연식)?\s*(\d{1,2})\s*년\s*(?:이내|이하|안쪽|미만|차\s*이내)/.exec(s))) Q.age = [0, +m[1]];
  for (const [k, r] of NEAR) if (r.test(s)) Q.near.push(k);
  if (/아이|자녀|초등/.test(s) && !Q.near.includes('초')) Q.near.push('초');
  if (/역세권|(지하철|전철|역)[^,.]{0,6}(가까|근처|도보|걸어)|도보.{0,5}역/.test(s)) Q.sub = 1;
  if (/주차/.test(s)) Q.park = 1; if (/복도식\s*(말고|빼|제외|싫|아닌)/.test(s)) Q.noCor = 1;
  if (/생애\s*최초|첫\s*집|첫집|처음\s*사/.test(s)) Q.first = 1;
  if (/저평가|급매|가성비|저렴|싼|싸게|가치/.test(s)) Q.sort = 'value'; else if (/안전|안정|방어|덜\s*떨어|하락장|보수적/.test(s)) Q.sort = 'safe'; else if (/오를|상승|투자|성장|시세차익|유망|호재/.test(s)) Q.sort = 'grow';
  Q.any = !!(Q.cash || Q.priceMax || Q.priceMin || Q.gapMax || Q.depMax || Q.moMax || Q.work.length || Q.g.length || Q.d.length || Q.sd != null || Q.area || Q.near.length || Q.hh || Q.age || Q.sort || Q.sub || Q.park || Q.family);
  return Q;
}

// 문장 속 단지 이름. 1단지·2차 같은 꼬리는 떼고도 견준다
const core = c => c.kc ?? (c.kc = c.k.replace(/(\d+[,~·]?\d*(단지|차|블록|bl|동)|\(.*?\)|주상복합|테라스)+$/g, '').replace(/^(의왕|과천|수원|용인|성남|화성|김포|고양|서울)(?=.{4,})/, ''));
// 괄호 속을 뗀 이름(현대1차(12·13동) → 현대1차), 가운데 낀 '아파트'를 뗀 이름(주공아파트 5단지 → 주공5단지)
const bare = c => c.kb ?? (c.kb = norm(c.n.replace(/\([^)]*\)?/g, '')).replace(/아파트(?=\d|$)/, ''));
// 괄호로 나뉜 이름(정든마을(6단지)(우성))은 조각이 모두 글에 있으면 같은 단지로 본다
const parts = c => c.kp ?? (c.kp = /\(/.test(c.n) ? [...new Set(c.n.split(/[()\s]+/).map(norm).filter(x => x.length > 1 && !/^[\d~·,.\-]+(동)?$/.test(x)))] : []);
// short: 매물 글에서는 은마, 미도처럼 두 글자 이름도 낱말째 맞으면 알아듣는다. 번지만 적힌 이름은 그 번지가 글에 그대로 있을 때만
let PL = null; const places = () => PL ||= new Set([...DB.G.flatMap(g => g.n.split(' ')), ...DB.D.map(d => d.n)].flatMap(x => [norm(x), norm(x).replace(/[시군구동읍면리]$/, '')])), STOP = new Set('매매전세월세급매수리남향동향서향북향층수융자입주협의고층중층저층탑층전용공급'.match(/../g));
// 이름 끝 숫자 뒤에 숫자나 층·동·평·억이 이어지면 이름이 아니라 '현대 105동', '우성 15층'을 붙여 읽은 것이다
const TAIL = /^(\d|층|동|평|억|천|만|㎡|m2|m²|호|년|분|룸|세대|[a-z]?\/)/;
export function mentions(text, max = 3, short = false) {
  const k = norm(text), hits = [], PS = places(), W = short ? new Set((String(text).match(/[가-힣]{2,}/g) || []).map(w => w.replace(/아파트$/, '')).flatMap(w => { const o = [w]; for (let i = 2; i <= w.length - 2; i++) if (PS.has(w.slice(0, i))) o.push(w.slice(i)); return o; })) : null;
  const S0 = new Set(), S1 = new Set(); { let n = 0; for (const w of String(text).split(/[\s()\[\]·,\/|]+/)) { const m = norm(w + '|').length - 1; if (!m) continue; S0.add(n); n += m; S1.add(n); } } // 낱말이 시작하고 끝나는 자리
  const at = (k, key) => { for (let p = k.indexOf(key); p >= 0; p = k.indexOf(key, p + 1)) if (!/\d$/.test(key) || S1.has(p + key.length) || !TAIL.test(k.slice(p + key.length))) return p; return -1; };
  // 글에 적힌 동네. 이름 안에 든 동네 글자(목동신시가지, 반포자이)는 빼고 센다
  const loc = (c, p, len) => { const g = gOf(c), r = k.slice(0, p) + '|' + k.slice(p + len), d = norm(dOf(c).n), ds = d.replace(/\d*가?동$|[읍면리]$/, ''), P = g.s.split(' ').flatMap(w => [w, w.replace(/[시군구]$/, '')]).filter(w => w.length > 1); return (r.includes(d) ? 14 : ds.length > 1 && r.includes(ds) ? 10 : 0) + (P.some(w => r.includes(w)) ? 6 : 0); };
  // 다른 낱말 한가운데서 시작하거나 끝나면 덜 믿는다. 앞이 동네 이름(과천래미안슈르)이면 괜찮다
  const edge = (p, e) => { let q = 0; if (!S0.has(p)) { let a = p; while (a > 0 && !S0.has(a)) a--; if (!PS.has(k.slice(a, p))) q -= 7; } if (!S1.has(e) && /^[가-힣]/.test(k[e] || '') && !/^(아파트|단지|차|동|\d|은|는|이|가|에|의|로)/.test(k.slice(e))) q -= 7; return q; };
  for (const c of DB.C) {
    if (c.n12 < 1 && c.hh < 100) continue; let key = c.k, p = key.length >= 3 ? at(k, key) : -1, sc = key.replace(/\d{2,4}동$/, '').length * 5 + 6, two = 0; if (p >= 0 && !/[^\d]/.test(key) && !text.includes(c.n.replace(/[()\s]/g, ''))) continue;
    if (p < 0 && bare(c) !== c.k && bare(c).length >= 3 && (p = at(k, bare(c))) >= 0) { key = bare(c); sc = key.length * 5 + 3; }
    if (parts(c).length > 1 && parts(c).every(q => at(k, q) >= 0)) { const L = parts(c), z = L.reduce((a, q) => a + q.length, 0) * 4 + 4; if (p < 0 || z > sc) { key = L[0]; p = at(k, key); sc = z; } }
    if (p < 0 && W && (key = [c.k, bare(c), core(c)].find(q => q.length === 2)) && W.has(key) && !STOP.has(key)) { p = k.indexOf(key); two = PS.has(key) || key !== c.k ? 2 : 1; sc = 12; }
    if (p < 0) { key = core(c); if (key.length < 3 || (p = at(k, key)) < 0) continue; sc = key.length * 5; if (key.length < 4 && loc(c, p, key.length) < 4) continue; }
    const L = loc(c, p, key.length); if (two === 2 && L < 10) continue; hits.push([sc + L + edge(p, p + key.length) + Math.min(6, Math.sqrt(c.n12) * .7), p, c, key]);
  }
  hits.sort((a, b) => b[0] - a[0]); const out = [], used = [];
  for (const [, p, c, key] of hits) { const e = p + key.length; if (used.some(([a, b]) => p < b && e > a)) continue; used.push([p, e]); c.same = hits.filter(h => h[3] === key && h[2] !== c).map(h => h[2]); c.alts = c.same.slice(0, 5); c.near = loc(c, p, key.length); c.hit = key; out.push(c); if (out.length >= max) break; }
  return out;
}

const eok = v => { v = Math.round(v); if (v < 10000) return v.toLocaleString() + '만'; const e = Math.floor(v / 10000), r = v % 10000; return e.toLocaleString() + '억' + (r ? ' ' + (r % 1000 ? r.toLocaleString() : r / 1000 + '천') : ''); }; // 만원 → 3억 8천
const eokR = v => eok(v >= 10000 ? Math.round(v / 1000) * 1000 : Math.round(v / 100) * 100);
export function chips(Q) {
  const r = [];
  if (Q.deal !== 'sale') r.push(['deal', Q.deal === 'jeonse' ? '전세' : '월세']);
  if (Q.cash) r.push(['cash', `내 돈 ${eok(Q.cash)}`]); if (Q.priceMax) r.push(['priceMax', `집값 ${eok(Q.priceMax)} 이하`]); if (Q.priceMin) r.push(['priceMin', `${eok(Q.priceMin)} 이상`]);
  if (Q.gapMax) r.push(['gapMax', `갭 ${eok(Q.gapMax)} 이하`]); if (Q.depMax) r.push(['depMax', `보증금 ${eok(Q.depMax)} 이하`]); if (Q.moMax) r.push(['moMax', `월 ${Math.round(Q.moMax)}만 이하`]);
  if (Q.income) r.push(['income', `연소득 ${eok(Q.income)}`]); if (Q.first) r.push(['first', '생애최초']);
  Q.work.forEach((w, i) => r.push(['work' + i, `${w.n}역 ${Q.mins}분 안`]));
  if (Q.label.length) r.push(['region', Q.label.slice(0, 4).join('·')]);
  if (Q.areaT) r.push(['area', Q.areaT]); if (Q.family) r.push(['family', `${Q.family}인 가족`]); if (Q.hh) r.push(['hh', `${Q.hh.toLocaleString()}세대 이상`]);
  if (Q.age) r.push(['age', Q.age[0] ? '30년 안팎 재건축 연한' : `${Q.age[1]}년 이내`]);
  Q.near.forEach(k => r.push(['near' + k, AMEN.find(a => a[0] === k)[1] + ' 가까이'])); if (Q.sub) r.push(['sub', '걸어서 역']); if (Q.park) r.push(['park', '주차 넉넉']); if (Q.noCor) r.push(['noCor', '복도식 제외']);
  if (Q.sort) r.push(['sort', { value: '싼 곳부터', safe: '덜 흔들리는 곳부터', grow: '오르는 지역부터' }[Q.sort]]);
  return r;
}
export function dropChip(Q, k) {
  const q = structuredClone(Q);
  if (k.startsWith('work')) q.work.splice(+k.slice(4), 1); else if (k.startsWith('near')) q.near = q.near.filter(x => x !== k.slice(4)); else if (k === 'region') { q.g = []; q.d = []; q.sd = null; q.box = null; q.label = []; } else if (k === 'deal') q.deal = 'sale'; else { delete q[k]; if (k === 'area') delete q.areaT; }
  return q;
}

const memo = new Map();
export function needCash(est10, reg, Q) { // est10: 10만원 단위 → 만원
  const p = est10 * 10, key = Math.round(p / 50) + '|' + (reg ? 1 : 0) + '|' + (Q.first ? 1 : 0) + '|' + (Q.income || 0); if (memo.has(key)) return memo.get(key);
  const L = loanLimit({ price: p, regulated: !!reg, first: !!Q.first, income: Q.income || 0 }).limit, c = buyCost({ price: p, area: 84, homes: 1, regulated: !!reg, first: !!Q.first }).total; const r = { cash: p - L + c, loan: L, cost: c }; memo.set(key, r); return r;
}

function run(Q, k) {
  const R = [], lim = (Q.mins || 45) + (k.min || 0), gs = new Set(Q.g), ds = new Set(Q.d), reg = Q.g.length || Q.d.length, cap = 1 + (k.price || 0);
  for (const c of DB.C) {
    if (Q.sd != null && gOf(c).sd !== Q.sd) continue; if (reg && !gs.has(c.g) && !ds.has(c.d)) continue; if (Q.box && (c.x < Q.box[0] || c.x > Q.box[1] || c.y < Q.box[2] || c.y > Q.box[3])) continue;
    if (Q.deal === 'sale' && c.rent === 1) continue; if (Q.hh && c.hh < Q.hh * (k.loose ? .8 : 1)) continue; const age = c.by ? DB.y - c.by : 99; if (Q.age && (age < Q.age[0] || age > Q.age[1] + (k.loose ? 3 : 0))) continue; if (Q.noCor && c.cor === '복도식') continue;
    if (Q.near.some(n => c.am[AMEN.findIndex(a => a[0] === n)] > (n === '백' || n === '병' ? 400 : n === '테' || n === '수' || n === '도' || n === '마' ? 180 : 80) * (k.loose ? 1.6 : 1))) continue;
    if (Q.sub && c.st[0][1] > 80 * (k.loose ? 1.3 : 1)) continue; if (Q.park && !(c.park >= (k.loose ? 1 : 1.2))) continue;
    let cm = null; if (Q.work.length) { cm = Q.work.map(w => commute(c, w.i)); if (cm.some(x => x.min > lim)) continue; }
    const G = gOf(c); let best = null;
    for (const j of c.t) {
      const t = DB.T[j]; if (Q.area ? t.a < Q.area[0] || t.a > Q.area[1] : t.a < (Q.family >= 3 ? 57 : 39)) continue; if (Q.family >= 4 && !Q.area && t.a < 72) continue;
      let v, use, nc = null;
      if (Q.deal === 'jeonse') { v = t.je; if (!v || t.nj < 2 || (Q.depMax && v > Q.depMax / 10 * cap)) continue; use = Q.depMax ? v / (Q.depMax / 10) : .7; }
      else if (Q.deal === 'wolse') { if (!t.wn || (Q.moMax && t.wm > Q.moMax * cap) || (Q.depMax && t.wd > Q.depMax / 10 * cap)) continue; v = t.wd + t.wm * 10; use = Q.moMax ? t.wm / Q.moMax : .7; }
      else {
        v = t.est; if (!v || conf(t) < (k.loose ? 1 : 2)) continue; if (Q.priceMax && v > Q.priceMax / 10 * cap) continue; if (Q.priceMin && v < Q.priceMin / 10) continue; if (Q.gapMax && (!t.gap || t.gap > Q.gapMax / 10 * cap)) continue; use = .7;
        if (Q.cash) { nc = needCash(v, G.reg, Q); if (nc.cash > Q.cash * cap) continue; use = nc.cash / Q.cash; } if (Q.priceMax) use = v / (Q.priceMax / 10);
      }
      let s = 26 * Math.min(1, Math.max(0, use)) ** 1.6 + (c.hh ? Math.min(11, Math.log10(Math.max(c.hh, 40)) * 5.2 - 10.4) : -7) - (c.cls === 'D' || c.cls === 'V' ? 6 : c.cls === 'J' ? 2.5 : 0) + Math.min(6, Math.sqrt(t.n12) * 1.3) + (conf(t) === 3 ? 4 : 0);
      if (Q.deal === 'sale') { const u = t.uv < -.25 ? -.1 : t.uv; s += Math.max(-8, Math.min(10, -u * 50)) * (Q.sort === 'value' ? 2.2 : .8); }
      if (cm) s += 22 * (1 - Math.min(1, Math.max(0, (cm.reduce((a, x) => a + x.min, 0) / cm.length - 15) / lim)));
      Q.near.forEach(n => { s += 9 * Math.exp(-c.am[AMEN.findIndex(a => a[0] === n)] / 60); }); if (Q.sub) s += 8 * Math.exp(-c.st[0][1] / 50);
      s += Q.family ? Math.max(0, 7 - age / 5) : Math.max(0, 5 - age / 7); if (Q.family >= 3 && t.a >= 80 && t.a <= 90) s += 5; if (Q.park) s += Math.min(5, c.park * 2.5);
      if (Q.sort === 'safe') s += t.jr * 22 + Math.min(8, -Math.min(0, t.dd) * 25) - t.disp * 60 + (10 - c.gr) * .8; if (Q.sort === 'grow') s += G.m3 * 170 + G.y1 * 30 + (10 - c.gr) * 1.1;
      if (!best || s > best.s) best = { s, t, c, cm, nc, v };
    }
    if (best) R.push(best);
  }
  return R.sort((a, b) => b.s - a.s);
}
export function search(Q, limit = 30) {
  const steps = [[{}, null], [{ min: 8, price: .03 }, `출퇴근 ${(Q.mins || 45) + 8}분, 예산 3%까지 넓혔어요`], [{ min: 15, price: .06, loose: 1 }, '조건을 조금씩 넓혀서 찾았어요'], [{ min: 25, price: .12, loose: 1 }, '딱 맞는 곳이 없어 가장 가까운 곳을 보여드려요']];
  let R = [], note = null; for (const [k, n] of steps) { R = run(Q, k); note = n; if (R.filter(r => r.c.hh >= 100 || r.t.n12 >= 6).length >= 3) break; }
  const per = {}, out = [], more = []; for (const r of R) { per[r.c.d] = (per[r.c.d] || 0) + 1; (per[r.c.d] > 3 ? more : out).push(r); } // 한 동네가 앞자리를 다 차지하지 않게, 넷째부터는 뒤로
  return { list: out.concat(more).slice(0, limit), total: R.length, note: R.length ? note : '맞는 곳이 없어요. 조건을 하나 빼 보세요.' };
}
export const walkText = d => isWalk(d) ? `걸어서 ${Math.max(1, Math.round(walkMin(d)))}분` : `${(d / 100).toFixed(1)}km`;
export function reasons(r, Q) {
  const { c, t, cm, nc } = r, o = [];
  if (nc) o.push(['내 돈', `필요한 현금 ${eokR(nc.cash)} (대출 ${eokR(nc.loan)})`]);
  if (cm) cm.forEach((x, i) => o.push(['출퇴근', `${Q.work[i].n}역까지 약 ${x.min}분, ${DB.ST[x.via].n}역 이용`]));
  Q.near.forEach(n => { const i = AMEN.findIndex(a => a[0] === n); o.push([AMEN[i][1], walkText(c.am[i])]); });
  if (Q.sub || (!cm && c.st[0][1] < 70)) o.push(['역', `${DB.ST[c.st[0][0]].n}역 ${walkText(c.st[0][1])}`]);
  if (Q.deal === 'sale' && t.uv < -.08) o.push(['값', t.uv < -.2 ? '비슷한 조건보다 20% 넘게 낮음. 이유 확인 필요' : `비슷한 조건보다 ${Math.round(-t.uv * 100)}% 낮은 편`]);
  if (Q.gapMax) o.push(['갭', `매매와 전세 차이 ${eokR(t.gap * 10)}`]);
  if (Q.sort === 'safe' && t.jr) o.push(['전세가율', `${Math.round(t.jr * 100)}%`]); if (Q.sort === 'grow') o.push(['지역 흐름', `${gOf(c).s} 최근 3개월 ${(gOf(c).m3 * 100).toFixed(1)}%`]);
  if (Q.park && c.park) o.push(['주차', `세대당 ${c.park.toFixed(1)}대`]);
  if (o.length < 3 && c.hh) o.push(['단지', `${c.hh.toLocaleString()}세대, ${c.by}년`]); if (o.length < 4 && Q.deal === 'sale') o.push(['거래', `최근 1년 ${t.n12}건`]);
  return o.slice(0, 5);
}

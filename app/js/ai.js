// 웹판에서는 Claude에게 바로 묻고, 앱판에서는 자료를 정리해 복사해 준다
import { DB, addr, gOf, conf, CONF, err, peers, commute, scenario, searchComplex, atFloor } from './data.js';
import { parse, search, reasons } from './nlp.js';
import { loanLimit, buyCost, feeMax, gainTax, acqTax } from './calc.js';
import { won, pct, wonS } from './ui.js';
let sample = null; const wait = []; export const hasAI = () => !!sample; export const onAI = f => sample ? f() : wait.push(f);
export function initAI() { window.claude?.use?.('sample').then(s => { if (s) { sample = s; wait.splice(0).forEach(f => f()); } }).catch(() => {}); }

export function facts(t) { // 한 평형의 근거를 글로
  const c = DB.C[t.c], g = gOf(c), P = peers(t, 4), sc = scenario(g), gn = DB.ST.find(s => s.n === '강남'), cm = commute(c, gn.i), L = [];
  L.push(`${addr(c)} ${c.n}, 전용 ${t.a}㎡, ${c.by || '?'}년, ${c.hh ? c.hh.toLocaleString() + '세대' : '세대수 자료 없음'}`);
  L.push(`시세 추정(11~15층) ${won(t.est)}, 믿음 정도 ${CONF[conf(t)]}, 보통 오차 ±${(err(t) * 100).toFixed(1)}%, 최근 1년 거래 ${t.n12}건, 최근 3달 ${t.n3}건`);
  if (t.pk) L.push(`6년 최고가 ${won(t.pk)} (20${String(t.pym).slice(0, 2)}년 ${+String(t.pym).slice(2)}월), 지금은 최고가의 ${(t.est / t.pk * 100).toFixed(0)}%`);
  if (t.je) L.push(`전세 ${won(t.je)} (1년 ${t.nj}건), 전세가율 ${(t.jr * 100).toFixed(0)}%, 매매와의 차이 ${won(t.gap)}`);
  if (t.fair) L.push(`같은 조건 집들로 계산한 값 ${won(t.fair)}, 실제 시세가 ${pct(t.uv, 0)} (이 계산의 보통 오차 7~8%)`);
  L.push(`${g.n} 가격지수: 석 달 ${pct(g.m3)}, 1년 ${pct(g.y1)}, 3년 ${pct(g.y3)}, 6년 최고점 대비 ${pct(g.dd)}`);
  L.push(`과거 1년 변동의 범위(하위 10% / 가운데 / 상위 10%): ${pct(sc.low)} / ${pct(sc.mid)} / ${pct(sc.high)}`);
  L.push(`강남역까지 약 ${cm.min}분, 가까운 역 ${DB.ST[c.st[0][0]].n}역 ${c.st[0][1] * 10}m, 초등학교 ${c.am[0] * 10}m, 공원 ${c.am[1] * 10}m${c.geo !== 1 ? ' (위치는 어림)' : ''}`);
  if (P.length) L.push('비슷한 단지: ' + P.map(p => `${DB.C[p.t.c].n} ${p.t.a}㎡ ${wonS(p.t.est)}`).join(', '));
  L.push(`${g.reg ? '규제지역이자 토지거래허가구역(사면 2년 실거주 의무, 세입자가 있으면 무주택자는 2027년 말까지 신청해 입주를 미룰 수 있음)' : '비규제지역'}`);
  return L.join('\n');
}
export const packet = (t, q = '') => `아래는 국토교통부 실거래가(${DB.v}까지 신고분)와 K-apt 자료로 정리한 내용입니다.\n\n${facts(t)}\n\n이 자료만 근거로 네 사람이 돌아가며 말해 주세요. 가치 보는 사람, 살 사람, 세금과 대출 보는 사람, 반대하는 사람 순서로요. 자료에 없는 숫자는 지어내지 말고 '확인 필요'라고 적고, 마지막에 지금 할 일 세 가지를 정리해 주세요.${q ? '\n\n내 질문: ' + q : ''}`;

const T = [
  { name: 'find_homes', description: '사람이 말한 조건 문장으로 수도권 아파트를 찾는다. 예산, 직장, 가족, 지역, 평형, 가까운 시설을 한국어 문장 그대로 넣는다.', inputSchema: { type: 'object', properties: { sentence: { type: 'string' } }, required: ['sentence'] }, execute: ({ sentence }) => { const Q = parse(String(sentence)), R = search(Q, 8); return { note: R.note, total: R.total, homes: R.list.map(r => ({ name: r.c.n, where: addr(r.c), area: r.t.a, price: won(r.v), built: r.c.by, households: r.c.hh || null, why: reasons(r, Q).map(x => x.join(': ')) })) }; } },
  { name: 'complex_facts', description: '단지 이름으로 시세, 거래량, 전세, 비슷한 단지, 지역 흐름 자료를 가져온다.', inputSchema: { type: 'object', properties: { name: { type: 'string' }, area: { type: 'number', description: '전용면적 ㎡' } }, required: ['name'] }, execute: ({ name, area }) => { const c = searchComplex(String(name), 1)[0]; if (!c) throw new Error('그 이름의 단지를 찾지 못했습니다'); const t = area ? c.t.map(j => DB.T[j]).sort((a, b) => Math.abs(a.a - area) - Math.abs(b.a - area))[0] : DB.T[c.m]; return { facts: facts(t), sizes: c.t.map(j => DB.T[j].a) }; } },
  { name: 'region_trend', description: '시군구별 가격 흐름과 거래량. 이름을 비우면 많이 오른 곳과 내린 곳을 준다.', inputSchema: { type: 'object', properties: { name: { type: 'string' } } }, execute: ({ name }) => { const f = g => ({ name: g.n, m3: pct(g.m3), y1: pct(g.y1), y3: pct(g.y3), trades12: g.v12 }); if (name) { const g = DB.G.filter(g => g.n.includes(String(name).replace(/시$|구$/, ''))); if (!g.length) throw new Error('지역을 찾지 못했습니다'); return g.slice(0, 6).map(f); } const s = DB.G.filter(g => g.v12 > 600).sort((a, b) => b.m3 - a.m3); return { up: s.slice(0, 8).map(f), down: s.slice(-8).map(f) }; } },
  { name: 'money_rules', description: '집값(만원)을 넣으면 2026년 12월 기준 대출 한도, 취득세, 중개보수 상한, 필요한 현금을 계산한다.', inputSchema: { type: 'object', properties: { price_manwon: { type: 'number' }, regulated: { type: 'boolean' }, first_home: { type: 'boolean' }, income_manwon: { type: 'number' } }, required: ['price_manwon'] }, execute: o => { const p = +o.price_manwon, reg = o.regulated !== false, first = !!o.first_home, l = loanLimit({ price: p, regulated: reg, first, income: +o.income_manwon || 0 }), b = buyCost({ price: p, area: 84, homes: 1, regulated: reg, first }); return { loan_manwon: l.limit, limited_by: l.why, monthly_manwon: Math.round(l.monthly), acquisition_tax_manwon: Math.round(b.tax.total), brokerage_max_manwon: Math.round(feeMax('sale', p).max), cash_needed_manwon: Math.round(p - l.limit + b.total) }; } },
];
const SYS = () => `당신은 한국 부동산 앱 '근거지'의 도우미입니다. 존댓말로 짧고 쉽게 답합니다.
- 숫자는 도구나 아래 자료에 있는 것만 씁니다. 없으면 '자료가 없습니다'라고 말합니다.
- 시세는 실거래로 추정한 값이라 오차가 있다고 필요할 때 알립니다. 매수·매도를 단정하지 않고 근거와 위험을 나란히 보여 줍니다.
- 자료 기준일은 ${DB.v}, 지역은 서울·경기·인천 아파트입니다.
- 표나 제목 기호 없이 문장과 짧은 줄로만 씁니다.`;
export async function ask(history, { onText, context = '' } = {}) {
  const m = history.slice(-8); const first = { role: 'user', content: SYS() + (context ? '\n\n자료:\n' + context : '') + '\n\n질문: ' + m[0].content };
  const go = tools => sample([first, ...m.slice(1)], { ...(tools ? { tools } : {}), onText: x => onText?.(x.text), cache: false });
  try { return (await go(T)).text; } catch (e) { if (e?.code !== 'tools_unavailable') throw e; return (await go(null)).text; }
}
// 사진 속 매물 글자를 읽는다(사진 읽기를 지원하는 화면에서만)
export async function canSee() { try { return !!(sample && (await sample.limits()).images); } catch { return false; } }
export async function readPhoto(blob) { return sample.json('사진은 아파트 매물 광고 화면입니다. 보이는 글자만 읽어 JSON으로 답하세요. {"text":"단지 이름, 동 이름, 전용면적, 층, 매매 또는 전세 또는 월세, 가격, 설명을 한 줄로 이어 쓴 글"} 보이지 않으면 비워 두세요.', { images: [blob], cache: false }); }

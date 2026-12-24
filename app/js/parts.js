// 여러 화면에서 같이 쓰는 조각: 단지 줄, 신호 줄, 판정 도장, 네 사람 회의
import { DB, gOf, conf, err, dayStr, atFloor, commute, scenario, walkMin, isWalk, station } from './data.js';
import { loanLimit, buyCost } from './calc.js';
import { esc, won, off, pct, pyeong, n, wonR, wonM } from './ui.js';
import { S } from './store.js';
import { thumb } from './art.js';

export const CLS = { J: '주상복합', D: '도시형', V: '연립', E: '기타' };
export const tagsOf = c => [c.cls && CLS[c.cls] ? `<span class="tag">${CLS[c.cls]}</span>` : '', c.rent === 2 ? '<span class="tag">임대 섞임</span>' : ''].join('');
export const josa = (w, a, b) => { const k = w.charCodeAt(w.length - 1) - 0xac00; const has = k >= 0 && k < 11172 ? k % 28 !== 0 : /[013678LMNR]$/i.test(w); return w + (has ? a : b); };
export const short = g => g.s.replace(/^(\S+) (\S+구)$/, '$2').replace(/(..+)[구시군]$/, '$1');
export const ago = d => d === 0 ? '오늘' : d === 1 ? '어제' : d < 7 ? d + '일 전' : `${+dayStr(d).slice(3, 5)}월 ${+dayStr(d).slice(6)}일`;
export const walk = d => isWalk(d) ? `걸어서 ${Math.max(1, Math.round(walkMin(d)))}분` : `${(d / 100).toFixed(1)}km`;

export const cRow = (c, t, extra = '') => `<button class="row" data-act="cx" data-c="${c.i}" data-t="${t.i}">${thumb(c)}<span class="g"><span class="t">${esc(c.n)}</span><span class="s" style="display:block">${esc(gOf(c).s)}, ${pyeong(t.a)}평${c.by ? `, ${c.by}년` : ''}${c.hh ? `, ${n(c.hh)}세대` : ''}</span></span><span class="r">${extra || `<b>${won(t.est || t.je)}</b><span class="s">${t.est ? `1년 ${t.n12}건` : '전세'}</span>`}</span></button>`;

// 신호 한 줄. r = [평형, 며칠 전, 값, 층, 차이(0.1%), 등기]
export function sigRow(r, kind) {
  const t = DB.T[r[0]], c = DB.C[t.c], d = r[4] / 1000, hi = kind === 'hi', was = Math.round(r[2] / (1 + d) / 10) * 10;
  return `<button class="nr" data-act="cx" data-c="${c.i}" data-t="${t.i}" data-f="${r[3]}"><span class="n1">${esc(c.n)}</span><span class="w1">${ago(r[1])}</span><span class="m1">${esc(gOf(c).s)}, ${pyeong(t.a)}평 ${r[3]}층${r[5] ? ', 등기 끝남' : ''}</span><b class="p1">${kind === 'je' ? '<small>전세</small>' : ''}${won(r[2])}</b>${hi ? '<b class="v1 no">6년 최고가</b><span></span><span></span>' : `<b class="v1">${off(d)} 싸게</b><span class="b1">그때 ${kind === 'je' ? '전세 ' : ''}시세 ${won(was)}</span><span></span>`}</button>`;
}
export const sigScore = (r, kind) => { const t = DB.T[r[0]], c = DB.C[t.c], d = Math.abs(r[4]) / 1000; return (kind === 'hi' ? .1 : Math.min(d, .13)) * (1 + Math.log10(Math.max(50, c.hh)) * .6) * (1 + Math.sqrt(t.n12) / 9) * Math.exp(-r[1] / 22) * (kind === 'hi' ? 1 : d > .2 ? .4 : d > .16 ? .7 : 1); };

export function judge(t, price, floor = 0) { // price: 10만원 단위
  if (!t.est) return { k: 'no', w: '자료\n없음', d: 0, t: '최근 거래가 없어 견줄 값이 없어요' };
  const base = atFloor(t, floor), d = price / base - 1, e = err(t), far = Math.max(.08, e * 1.7);
  const say = `${floor ? floor + '층 ' : ''}시세 ${won(base)}보다 ${won(Math.abs(price - base))} ${d < 0 ? '싸요' : '비싸요'} (${(Math.abs(d) * 100).toFixed(1)}%)`;
  if (d < -.2) return { k: 'gam', w: '이유\n확인', d, base, t: say, more: '너무 싸요. 세입자, 하자, 가족 간 거래, 미끼 매물인지 먼저 확인하세요.' };
  if (d < -far) return { k: 'lo', w: '싸다', d, base, t: say, more: '오차를 넘어서는 차이예요. 왜 싼지만 확인되면 볼 만해요.' };
  if (d < -e) return { k: 'lo', w: '조금\n싸다', d, base, t: say, more: '시세 오차 범위를 살짝 벗어났어요.' };
  if (d <= e) return { k: '', w: '제값', d, base, t: Math.abs(d) < .003 ? `${floor ? floor + '층 ' : ''}시세 ${won(base)}와 같아요` : say, more: '시세 오차 범위 안이에요. 층, 방향, 수리 상태로 깎을 여지를 찾으세요.' };
  if (d <= far) return { k: 'hi', w: '조금\n비싸다', d, base, t: say, more: '깎을 근거로 아래 최근 거래를 보여 주세요.' };
  return { k: 'hi', w: '비싸다', d, base, t: say, more: '최근 거래로는 설명되지 않는 값이에요.' };
}
// 값을 크게, 얼마나 싼지 한 상자로, 견주는 값은 막대로. 급매 화면과 매물 판독기가 같이 쓴다
export const big = v => { v = Math.round(v); const e = Math.floor(v / 1000), r = v % 1000 * 10; return (e ? `${n(e)}<small>억</small>` : '') + (r ? `${e ? ' ' : ''}${n(r)}<small>만원</small>` : '<small>원</small>'); };
// 얼마나 싼지: 무엇과 견줬는지 그 값까지 먼저 적는다
export const saveBox = (gap, r, than, bv) => `<div class="save${gap > 0 ? '' : ' no'}"><p>${than}${bv ? ' ' + won(bv) : ''}${gap ? '보다' : josa(than, '과', '와').slice(than.length)}</p><div><b>${gap ? `${wonM(Math.abs(gap)).replace(/원$/, '')} ${gap > 0 ? '싸요' : '비싸요'}` : '값이 같아요'}</b>${gap ? `<span>${off(r)} ${gap > 0 ? '낮은 값' : '높은 값'}</span>` : ''}</div></div>`;
export const cmpBars = L => { const R = L.filter(Boolean), m = Math.max(...R.map(r => r[2])); return `<div class="cmp">${R.map(([c, t, v]) => `<div class="${c}"><span>${t}</span><b>${won(v)}</b><u style="--w:${(v / m * 100).toFixed(1)}%"></u></div>`).join('')}</div>`; };
export const stamp = (j, hit) => `<span class="stamp ${j.k}${hit ? ' hit' : ''}">${j.w}</span>`;
export function worth(t) { // 같은 조건 집들과 견준 값
  if (!t.est || !t.fair) return { k: 'no', w: '자료\n부족' }; const u = t.uv;
  return u < -.2 ? { k: 'gam', w: '싼 이유\n확인' } : u < -.08 ? { k: 'lo', w: '싼 편' } : u <= .1 ? { k: '', w: '제값' } : u <= .22 ? { k: 'hi', w: '비싼 편' } : { k: 'hi', w: '많이\n비싼 편' };
}
export const homesAfterBuy = () => (S.prof.homes || 0) + 1;
export function need(t) { // 이 집을 살 때 필요한 현금(만원)
  const g = gOf(DB.C[t.c]), p = t.est * 10, o = { price: p, regulated: !!g.reg, first: !!S.prof.first, homes: S.prof.homes || 0, sellOld: (S.prof.homes || 0) > 0, income: S.prof.income || 0, other: S.prof.other || 0 };
  const l = loanLimit(o), b = buyCost({ price: p, area: t.a, homes: 1, regulated: !!g.reg, first: !!S.prof.first }); return { p, l, b, cash: p - l.limit + b.total };
}
export const workStations = () => (S.works.length ? S.works : ['강남']).map(w => station(w)).filter(Boolean);

// 네 사람 회의: 자료에서 바로 나오는 말만 한다
export function meeting(t, D) {
  const c = DB.C[t.c], g = gOf(c), nd = need(t), sc = scenario(g), age = c.by ? DB.y - c.by : null, R = [];
  { let v = 0; const s = [];
    if (t.fair) { s.push(`조건이 비슷한 집들로 계산하면 ${wonR(t.fair)}인데 실제는 ${josa(wonR(t.est), '이에요', '예요')}.`); v += t.uv < -.08 ? 1 : t.uv > .12 ? -1 : 0; }
    if (t.pk) { s.push(t.dd < -.03 ? `6년 최고가보다 ${Math.round(-t.dd * 100)}% 낮아요.` : '6년 최고가 언저리예요.'); v += t.dd < -.12 ? 1 : t.dd > -.03 ? -.5 : 0; }
    s.push(`${short(g)} 지수는 석 달 동안 ${pct(g.m3)}예요.`); R.push(['가치 보는 사람', v > .4 ? 1 : v < -.4 ? -1 : 0, s.join(' ')]); }
  { let v = 0; const s = []; const ws = workStations(), cm = ws.map(w => [w, commute(c, w.i).min]); s.push(cm.map(([w, m]) => `${w.n}역까지 약 ${m}분`).join(', ') + '이에요.'); v += cm.every(x => x[1] <= 40) ? 1 : cm.some(x => x[1] > 65) ? -1 : 0;
    s.push(`초등학교는 ${walk(c.am[0])}, 공원은 ${walk(c.am[1])}.`); if (c.am[0] < 45) v += .4; if (c.park) { s.push(`주차는 세대당 ${c.park.toFixed(1)}대라 ${c.park >= 1.2 ? '넉넉해요' : c.park >= .9 ? '보통이에요' : '밤에 부족할 수 있어요'}.`); v += c.park >= 1.2 ? .3 : c.park < .8 ? -.5 : 0; } if (age != null && age >= 28) { s.push(`${age}년 된 단지라 수리비를 따로 잡으세요.`); v -= .3; } R.push(['살 사람', v > .6 ? 1 : v < -.4 ? -1 : 0, s.join(' ')]); }
  { const s = [`대출은 ${won(nd.l.limit / 10)}까지(${nd.l.why}), 내 돈은 ${won(nd.cash / 10)}이 들어요.`]; let v = 0; if (S.prof.cash) { const ok = S.prof.cash >= nd.cash; s.push(ok ? '가진 돈으로 살 수 있어요.' : `${won((nd.cash - S.prof.cash) / 10)}이 모자라요.`); v = ok ? 1 : -1; }
    s.push(g.reg ? '토지거래허가구역이라 사면 2년 동안 직접 살아야 해요.' : '비규제지역이라 전세를 끼고 살 수 있어요.'); R.push(['세금과 대출 보는 사람', v, s.join(' ')]); }
  { const s = []; let v = 0; if (conf(t) < 3) { s.push(`${t.n12 < 12 ? `1년 거래가 ${t.n12}건뿐이라` : '팔린 값이 고르지 않아'} 시세가 ±${(err(t) * 100).toFixed(0)}%쯤 틀릴 수 있어요.`); v -= .5; } if (c.hh && c.hh < 300) { s.push(`${c.hh}세대라 팔고 싶을 때 오래 걸릴 수 있어요.`); v -= .5; }
    if (t.jr && t.jr < .45) { s.push(`전세가 매매의 ${Math.round(t.jr * 100)}%라 하락장에서 받쳐 줄 바닥이 얇아요.`); v -= .4; } if (g.y1 > .15) { s.push(`${short(g)}는 1년 새 ${pct(g.y1, 0)} 올랐어요. 뒤늦게 사는 자리일 수 있어요.`); v -= .4; }
    s.push(sc.low < 0 ? `나쁜 해에는 1년에 ${Math.round(-sc.low * 100)}% 내린 적이 있어요.` : '지난 6년에 크게 내린 해가 없어 하락에 견디는 힘은 아직 몰라요.'); if (g.cancel >= 15) s.push(`이 지역에서 석 달 새 취소된 계약이 ${g.cancel}건이에요.`); R.push(['반대하는 사람', v < -.7 ? -1 : 0, s.join(' ')]); }
  const yes = R.filter(r => r[1] > 0).length, no = R.filter(r => r[1] < 0).length;
  return { R, yes, no, say: yes >= 3 ? '한 번 가 볼 만해요' : no >= 2 ? '서두르지 않는 편이 나아요' : yes > no ? '값을 깎을 수 있으면 볼 만해요' : '비슷한 단지와 더 견줘 보세요' };
}

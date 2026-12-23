// 최근 거래 가운데 '그때 그 층 시세'보다 싸게·비싸게 팔린 거래, 싸게 계약된 전세(sig.json)와 새로 신고된 거래(nw.json)
import fs from 'fs'; import { DB, setCore, setComplexes, detail, conf, recDiff, atFloor, gOf, dOf } from '../app/js/data.js';
const [,, DATA, ST] = process.argv; setCore(JSON.parse(fs.readFileSync(DATA + '/core.json', 'utf8'))); setComplexes(fs.readFileSync(DATA + '/cx.txt', 'utf8'));
const ft = async p => fs.readFileSync(DATA + '/../' + p, 'utf8').replace(/^#.*\n/, ''); const low = [], je = [], hi = []; let n = 0;
for (const c of DB.C) { const D = await detail(c, ft); c.t.forEach((j, k) => { const t = DB.T[j], d = D[k];
  if (t.est && conf(t) >= 2 && c.rent !== 1) for (const r of d.rec) { if (r.d > 60) continue; n++; if (r.direct) continue; const df = recDiff(t, r);
    if (df <= -.07 && df > -.3 && t.n12 >= 4 && (c.hh >= 100 || t.n12 >= 8)) low.push([j, r.d, r.p, r.f, Math.round(df * 1000), r.reg ? 1 : 0]); if (t.pk && r.p >= t.pk && t.n12 >= 4 && c.hh >= 200) hi.push([j, r.d, r.p, r.f, Math.round(df * 1000), r.reg ? 1 : 0]); }
  if (t.je && t.nj >= 4) for (const r of d.jr) { if (r.d > 45) continue; const df = r.p / t.je - 1; if (df <= -.12 && df > -.4) je.push([j, r.d, r.p, r.f, Math.round(df * 1000), 0]); } }); }
for (const L of [low, hi, je]) L.sort((a, b) => a[1] - b[1]); fs.writeFileSync(DATA + '/sig.json', JSON.stringify({ low, hi, je })); console.log('최근 60일', n, '싸게', low.length, '최고가', hi.length, '싼 전세', je.length);
// 새로 신고된 매매: 수집기가 어제 보관함과 견줘 남긴 줄(new.json) → [단지 열쇠, 평형, 값, 층, 계약일, 직거래, 시세 차이(0.1%), 신고가 잡힌 날]
let N = {}; try { N = JSON.parse(fs.readFileSync(ST + '/new.json', 'utf8')); } catch { /* 첫날에는 없다 */ }
const K = new Map(); for (const c of DB.C) K.set([gOf(c).n, dOf(c).n, c.n, c.jb].join('|'), c); const gn = s => { s = s.replace('서울특별시', '서울').replace('인천광역시', '인천').replace('경기도 ', ''); return /시 \S+구$/.test(s) ? s.replace(/시 (\S+구)$/, ' $1') : s; };
const rows = []; for (const [day, L] of Object.entries(N)) for (const [g, d, jb, nm, a, dt, f, p, dr] of L) { const c = K.get([gn(g), d.split(' ')[0], nm.replace(/,/g, '·'), jb].join('|')), t = c && c.t.map(j => DB.T[j]).find(t => t.a === a); if (!t) continue; const age = Math.round((Date.parse(DB.v) - Date.parse(dt)) / 864e5); rows.push([[gn(g), d.split(' ')[0], c.n, jb].join('|'), a, p, f, dt.replace(/-/g, ''), dr ? 1 : 0, t.est && !dr ? Math.round(recDiff(t, { p, f, d: Math.max(0, age) }) * 1000) : 0, day.replace(/-/g, '')]); }
rows.sort((a, b) => b[7] - a[7] || b[4] - a[4]); fs.writeFileSync(DATA + '/nw.json', JSON.stringify({ day: DB.v, n: Object.fromEntries(Object.entries(N).map(([k, v]) => [k, v.length])), r: rows.slice(0, 6000) })); console.log('새로 신고', rows.length);

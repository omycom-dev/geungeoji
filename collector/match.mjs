// 경매 물건 ↔ 앱 단지·평형 짝짓기 (시도+동+지번 → 단지, 없으면 같은 동에서 이름)
import fs from 'fs'; import {DB,setCore,setComplexes,detail,norm} from '../app/js/data.js';
export function load(dir){ setCore(JSON.parse(fs.readFileSync(dir+'/core.json'))); setComplexes(fs.readFileSync(dir+'/cx.txt','utf8')); }
const SD=g=>g.startsWith('서울')?'11':g.startsWith('인천')?'28':'41';
let L1,L2;
export function index(){ L1=new Map();L2=new Map(); const add=(m,k,c)=>{const a=m.get(k);a?a.push(c):m.set(k,[c])};
  for(const c of DB.C){const g=DB.G[c.g].n,d=DB.D[c.d].n.split(' ').pop(),s=SD(g); add(L1,s+'|'+d+'|'+c.jb,c); add(L2,s+'|'+d,c);} }
export const nm=s=>norm(String(s||'').replace(/\(.*?\)/g,'').replace(/제(\d+)차/g,'$1차').replace(/제(\d+)단지/g,'$1단지')).replace(/아파트/g,'').replace(/^주상복합빌딩/,'');
const dig=s=>(String(s).match(/\d+/g)||[]).join(','); // 이름 속 숫자(차수·단지)가 다르면 다른 단지다
const big=(a,b)=>{ if(!a||!b) return 0; const S=x=>{const r=new Set();for(let i=0;i<x.length-1;i++)r.add(x.slice(i,i+2));return r}; const A=S(a),B=S(b); let n=0; for(const x of A) if(B.has(x)) n++; return 2*n/(A.size+B.size||1)};
export function parse(r){ // 층·호·전용면적·단지 이름
  const s=r.printSt.replace(/\s+/g,' '), par=(s.match(/\(([^()]*)\)\s*$/)||[])[1]||'';
  let name=(r.buldNm||'').trim(); if(!name||/^\d+동$/.test(name)||/^제?\d+동/.test(name)){const p=par.split(',').map(x=>x.trim()).filter(x=>x&&!/동$|리$|가$/.test(x)||/아파트|단지/.test(x)); name=p.pop()||name}
  const fl=(s.match(/(?:제)?(\d+)\s*층/)||[])[1], ho=(s.match(/([가-힣A-Za-z]?\d+)\s*호/)||[])[1];
  const ar=[...String(r.pjbBuldList||'').matchAll(/([\d.]+)\s*㎡/g)].map(m=>+m[1]).filter(x=>x>8&&x<400);
  return {name,f:fl?+fl:(ho&&/^\d+$/.test(ho)&&+ho>=100?Math.floor(+ho/100):0),ho,a:ar.length?Math.max(...ar):+r.maxArea||0,na:ar.length,dongho:(s.match(/([\dA-Za-z가-힣]+동)\s+(?:제)?\d+\s*층/)||[])[1]||'',get dn(){return +(this.dongho.match(/(\d{1,4})동$/)||[])[1]||0}};
}
const lot=r=>String(r.daepyoLotno||'').trim().replace(/^[^\d산가]+/,''); // '시화지구1868' → '1868'
const cont=(a,b)=>{ const S=x=>{const r=new Set();for(let i=0;i<x.length-1;i++)r.add(x.slice(i,i+2));return r}; const A=S(a),B=S(b); let n=0; for(const x of A) if(B.has(x)) n++; return n/Math.max(1,Math.min(A.size,B.size)) };
export function find(r){
  const p=parse(r), d=(r.hjguRd||'').trim()||r.hjguDong.trim(), n=nm(p.name), sd=r.daepyoSidoCd, jb=lot(r);
  const fit=c=>{const t=c.t.map(j=>DB.T[j]).map(t=>[Math.abs(t.a+.45-p.a),t]).sort((a,b)=>a[0]-b[0])[0]; return t&&t[0]<=1.2?t[1]:null};
  const E=(r.hjguRd||'').trim()?r.hjguDong.trim():''; // 읍·면은 앱에 '읍' 단위로 들어 있어 이름까지 맞아야 한다
  if(E){ const pool=L2.get(sd+'|'+E)||L2.get(sd+'|'+E.replace(/면$/,'읍'))||L2.get(sd+'|'+E.replace(/읍$/,'면'))||[], e=pool.map(c=>{const k=nm(c.n).replace(E.slice(0,-1),''),m=n.replace(E.slice(0,-1),''),same=c.jb===jb; let s=k===m?1:m.length>=3&&k.length>=3&&(k.includes(m)||m.includes(k))?.9:big(k,m); if(same) s=Math.max(s,cont(norm(c.n),norm(p.name))>=.5?.75:0); return [s+(same?.5:0),c,same]}).filter(x=>x[2]?x[0]>=.7:x[0]>=.8).sort((x,y)=>y[0]-x[0]);
    const L=e.filter(x=>x[2]); if(L.length){const w=L.find(([,c])=>fit(c))||L[0]; return {c:w[1],t:fit(w[1]),how:'지번',s:w[0],p}}
    const same=e.filter(x=>x[0]>=.9&&dig(x[1].n)===dig(p.name)); if(same.length===1&&fit(same[0][1])) return {c:same[0][1],t:fit(same[0][1]),how:'이름',s:same[0][0],p}; return {p}; }
  const a=L1.get(sd+'|'+d+'|'+jb)||[];
  if(a.length){ const b=a.map(c=>[big(nm(c.n),n),c]).sort((x,y)=>y[0]-x[0]); const w=b.find(([,c])=>fit(c))||b[0]; return {c:w[1],t:fit(w[1]),how:'지번',s:w[0],p} }
  const e=(L2.get(sd+'|'+d)||[]).map(c=>{const k=nm(c.n);let s=k===n?1:n.length>=3&&(k.includes(n)||n.includes(k))&&k.length>=3?.9:big(k,n);return [s,c]}).filter(x=>x[0]>=.62).sort((x,y)=>y[0]-x[0]);
  const same=e.filter(x=>x[0]>=.9&&dig(x[1].n)===dig(p.name)); if(same.length===1&&fit(same[0][1])) return {c:same[0][1],t:fit(same[0][1]),how:'이름',s:same[0][0],p};
  return {p};
}

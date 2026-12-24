// 지금 살 수 있는 값(경매·줍줍)을 실거래와 견줘 now.json을 만든다.  node now.mjs <앱 data 폴더> <state 폴더> <임시 폴더> [지난 now.json]
import fs from 'fs'; import {DB,detail,atFloor,conf,norm} from '../app/js/data.js'; import {load,index,find} from './match.mjs'; import {NOW,setNow} from '../app/js/now.js';
const [,,DATA,ST,TMP=ST,PREV='']=process.argv, rj=(p,d)=>{try{return JSON.parse(fs.readFileSync(p,'utf8'))}catch{return d}}, rd=(f,d)=>rj(ST+'/'+f,d), wr=(p,o)=>{fs.writeFileSync(p+'.tmp',JSON.stringify(o));fs.renameSync(p+'.tmp',p)};
load(DATA); index(); const ft=async p=>fs.readFileSync(DATA+'/../'+p,'utf8').replace(/^#.*\n/,'');
const kst=new Date(Date.now()+324e5), now=kst.toISOString().slice(0,16).replace('T',' '), day=now.slice(0,10), ymd=day.replace(/-/g,''), B0=Date.parse(DB.v+'T00:00:00Z'), ds=d=>new Date(B0-d*864e5).toISOString().slice(0,10).replace(/-/g,'');
const idOf=r=>r.boCd+r.saNo+'-'+r.maemulSer, P=v=>Math.round(+v/1e5), R3=x=>Math.round(x*1000)/1000;
// ---- 비고와 특이사항 코드에서 위험 신호만 뽑는다. 원문과 사람 이름은 싣지 않는다
export function flags(r){
  const b=String(r.mulBigo||'').replace(/\s+/g,' '), s=String(r.spJogCd||''), F=new Set(); let dep=0;
  const waive=/(대항력|임차권)[^.]{0,40}포기|말소[^.]{0,20}동의|인수하지\s*(않|아니)/.test(b), take=/매수인(이|에게)[^.]{0,60}인수(함|한다|될|하여야|해야)|잔액[^.]{0,20}인수|보증금[^.]{0,30}인수(함|한다)/.test(b)&&!/인수하지\s*(않|아니)/.test(b);
  const am=[...b.matchAll(/(?:보증금|임차보증금)[^0-9]{0,12}(?:금\s*)?([\d,]{8,})\s*원/g)].map(m=>+m[1].replace(/,/g,''));
  if(waive&&!take) F.add('ok'); else if(take||/대항할 수 있는[^.]{0,30}(임차|전세)/.test(b)){F.add('dep'); if(am.length) dep=Math.max(...am);} else if(/대항력|배당요구\s*(철회|하지)|선순위\s*(임차|전세)/.test(b)||/0004309/.test(s)) F.add('dep');
  if(/유치권/.test(b)||/0004303/.test(s)) F.add('lien'); if(/가등기|가처분|예고등기/.test(b)||/0004308/.test(s)) F.add('prov'); if(/법정지상권/.test(b)||/0004301/.test(s)) F.add('land2');
  if(/대지권[^.]{0,12}(미등기|없)/.test(b)) F.add('land'); if(/별도등기/.test(b)||/0004302/.test(s)) F.add('sep'); if(/위반/.test(b)) F.add('viol'); if(/특별매각조건|보증금\s*(20|30)\s*%/.test(b)||/0004306/.test(s)) F.add('cond'); if(/재매각/.test(b)||/0004305/.test(s)||r.remaeordDay) F.add('re');
  if(/조합원|정비사업|재건축|재개발/.test(b)) F.add('redev'); if(/관리비[^.]{0,20}(미납|체납)/.test(b)) F.add('fee'); if(/(사무소|사무실|점포|근린생활|소매점|교회|어린이집)[^.]{0,20}이용/.test(b)) F.add('use'); if(/제시외/.test(b)) F.add('extra');
  return {F:[...F],dep:Math.round(dep/1e5)};
}
const share=r=>/지분/.test(String(r.mulBigo||'').replace(/대지지분|대지권\s*지분|미등기 지분|지분을 포함/g,''))||/0004310/.test(r.spJogCd||'');
const BAD=new Set(['dep','lien','prov','land2']);
// ---- 지난 매각결과를 쌓아 '최저가가 시세의 몇 %일 때 얼마에 팔렸나'를 배운다
const W=rd('won.json',{}), RS=rj(TMP+'/court_result.json',{L:[]}); let add=0;
for(const r of RS.L){ const id=idOf(r)+'@'+r.maeGiil; if(W[id]&&W[id].w) continue; const m=find(r); if(!m.c||!m.t||!m.t.est||share(r)) continue; const est=atFloor(m.t,m.p.f), mn=P(r.notifyMinmaePrice1), won=P(r.maeAmt); if(!mn||won>est*2) continue; if(!W[id]) add++;
  W[id]={d:r.maeGiil,s:r.daepyoSidoCd,m:R3(mn/est),w:won?R3(won/est):0,y:+r.yuchalCnt||0,b:flags(r).F.some(x=>BAD.has(x))?1:0}; }
const old=new Date(Date.now()-540*864e5).toISOString().slice(0,10).replace(/-/g,''); for(const k in W) if(W[k].d<old) delete W[k]; wr(ST+'/won.json',W);
const H=Object.values(W), nWon=H.filter(x=>x.w).length, dayN=s=>Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6,8))/864e5, D0=dayN(ymd);
const WS=H.filter(x=>x.w&&!x.b).map(x=>x.w).sort((a,b)=>a-b), MED=WS.length>20?Math.round(WS[Math.floor(WS.length/2)]*100):0;
export function expect(m,s,b,y,skip){ // 가까운 조건의 낙찰을 더 크게 쳐서 20·50·80% 자리와 팔릴 확률
  const sold=[]; let a=0,z=0; for(const x of H){ if(x===skip) continue; const u=(x.m-m)/.09; let w=Math.exp(-u*u/2)*(x.s===s?1:.55)*(x.b===b?1:.4)*Math.exp(-(((Math.min(4,x.y)-Math.min(4,y))/1.6)**2)/2)*Math.exp(-(D0-dayN(x.d))/240); if(w<1e-4) continue; z+=w; if(x.w){a+=w; sold.push([x.w,w]);} }
  if(a<1.5) return null; sold.sort((p,q)=>p[0]-q[0]); const q=f=>{let c=0;for(const [v,w] of sold){c+=w;if(c>=a*f)return v}return sold.at(-1)[0]}; const lo=m*1.005; return [q(.2),q(.5),q(.8)].map(v=>Math.max(lo,v)).concat((a+.9)/(z+3));
}
{ const e=[]; for(const x of H) if(x.w){const v=expect(x.m,x.s,x.b,x.y,x); if(v) e.push([Math.abs(v[1]/x.w-1),x.w>=v[0]&&x.w<=v[2]])} e.sort((a,b)=>a[0]-b[0]); if(e.length) console.log('예상 낙찰가 자체 검증',e.length,'건 중앙 오차',(e[Math.floor(e.length/2)][0]*100).toFixed(1)+'%','범위 안',(e.filter(x=>x[1]).length/e.length*100).toFixed(0)+'%'); }
// ---- 경매 물건
// 6년 거래가 그때 시세에서 벗어난 정도. 그림에 찍을 점은 고르게 솎아 서른여섯까지만 싣는다
const DV=rd('store/dv.json',{}), thin=L=>L.length<=36?L:Array.from({length:36},(_,i)=>L[Math.round(i*(L.length-1)/35)]), rare=(k,a)=>{ const v=DV[k+'|'+a]; return v?{y:v[0],m:v.length-1,L:v.slice(1)}:null; };
const CL=rj(TMP+'/court_list.json',{L:[]}), SEEN=rd('seen.json',{}), items=[], cnt={all:0,nocx:0,notype:0,norec:0,share:0}, dup=new Set();
for(const r of CL.L){ const id=idOf(r); if(dup.has(id)||r.maeGiil<ymd) continue; dup.add(id); cnt.all++; const m=find(r); if(!m.c){cnt.nocx++;continue} if(!m.t){cnt.notype++;continue} if(share(r)){cnt.share++;continue}
  const c=m.c,t=m.t,D=(await detail(c,ft))[c.t.indexOf(t.i)], rec=D.rec.filter(x=>!x.direct).sort((a,b)=>a.d-b.d); if(!rec.length||!t.est){cnt.norec++;continue}
  const pr=P(r.notifyMinmaePrice1), est=Math.round(atFloor(t,m.p.f)), {F,dep}=flags(r), yu=+r.yuchalCnt||0, b=F.some(x=>BAD.has(x))?1:0, g=DB.G[c.g], d=DB.D[c.d]; if(!pr) continue;
  const m0=pr/est, ap=P(r.gamevalAmt), prev=yu?m0*Math.pow(100/(+r.notifyMinmaePriceRate1||100),1/yu):9; if(!b&&!F.includes('ok')&&(prev<.62||m0<.35)) F.push('deep'); else if(yu<=1&&ap/est<.8) F.push('low'); // deep: 시세의 62% 아래로도 팔리지 않았던 물건, low: 감정가가 지금 시세보다 한참 낮게 매겨진 물건
  const e=expect(F.includes('low')?Math.max(.7,m0):m0,r.daepyoSidoCd,b,yu); if(e) e[0]=Math.max(e[0],m0);
  const s=SEEN[id]||(SEEN[id]={f:day,h:[]}); s.l=day; const lh=s.h.at(-1); if(!lh||lh[1]!==pr) s.h.push([r.maeGiil,pr]); else if(lh[0]!==r.maeGiil) lh[0]=r.maeGiil;
  items.push({id,cs:r.srnSaNo,ct:r.jiwonNm,dp:r.jpDeptNm,tel:String(r.tel||'').split('(')[0],pl:r.maePlace,dt:r.maeGiil,hm:r.maeHh1,k:[g.n,d.n,c.n,c.jb].join('|'),g:g.n,d:d.n,n:c.n,a:t.a,f:m.p.f,x:c.x,y:c.y,by:c.by,hh:c.hh,cf:conf(t),n12:t.n12,pr,ap:P(r.gamevalAmt),yu,est,lt:rec.slice(0,3).map(x=>[ds(x.d),x.p,x.f]),e:e?[...e.slice(0,3).map(v=>Math.round(v*est)),Math.round(e[3]*100)]:null,je:t.je||0,fl:F,dep,dg:m.p.dn||0,rr:(()=>{const v=rare([g.n,d.n,c.n,c.jb].join('|'),t.a); if(!v) return undefined; const q=x=>v.L.filter(z=>z<=x*1000).length; return [v.m,v.y,q(pr/est-1),e?q(e[1]-1):q(pr/est-1),thin(v.L)];})(),fs:s.f,h:s.h.length>1?s.h:undefined});
}
for(const k in SEEN) if(Date.parse(SEEN[k].l||SEEN[k].f)<Date.now()-120*864e5) delete SEEN[k];
// ---- 줍줍: 주변 새 아파트의 같은 크기 시세와 견준다
const AP=rd('apply.json',{L:[]}), Z=[];
for(const x of AP.L){ if(!x.b||x.b<day) continue; const w=x.loc.split(/[\s,(]+/), sd=x.sd, gs=DB.G.filter(g=>(sd==='서울'?g.n.startsWith('서울'):sd==='인천'?g.n.startsWith('인천'):g.sd===1)&&g.s.split(' ').every(p=>w.includes(p)||w.includes(p+'시')||w.some(q=>q.replace(/시$/,'')===p)));
  const ds2=DB.D.filter(d=>gs.some(g=>g.i===d.g)&&w.some(q=>q===d.n||q.replace(/\d가$/,'')===d.n)).sort((a,b)=>b.n.length-a.n.length); const same=DB.C.filter(c=>gs.some(g=>g.i===c.g)&&norm(c.n).length>3&&(norm(x.n).startsWith(norm(c.n))||norm(c.n)===norm(x.n.replace(/\(.*$/,''))))[0]; const at=same||ds2[0]||gs[0]; if(!at) continue;
  const OWN=new Map(); if(same){ const D=await detail(same,ft); same.t.forEach((j,k)=>OWN.set(j,D[k].rec.filter(r=>!r.direct).sort((a,b)=>a.d-b.d))); }
  const yr=+day.slice(0,4), U=x.u.map(u=>{ let near=null; for(const [km,age] of [[1.5,8],[2.5,10],[4,12]]){ const v=[]; for(const c of DB.C){ if(Math.hypot(c.x-at.x,c.y-at.y)>km*100||c.by<yr-age||c.rent===1) continue; for(const j of c.t){const t=DB.T[j]; if(t.est&&t.n12>=2&&Math.abs(t.a-u.a)<=Math.max(4,u.a*.08)) v.push([t.est/t.a*(u.a+.5),t.n12,c.n,km])} } if(v.length>=3){ v.sort((a,b)=>a[0]-b[0]); near={p:Math.round(v[Math.floor(v.length/2)][0]),n:v.length,km}; break; } } const own=same&&same.t.map(j=>DB.T[j]).filter(t=>Math.abs(t.a-u.a)<=1&&t.est)[0]; let lt=null; if(own){ const R=OWN.get(own.i); if(R&&R.length) lt=R.slice(0,3).map(r=>[ds(r.d),r.p,r.f]); } return {ty:u.ty.replace(/^0+/,'').replace(/\.\d+/,''),a:u.a,n:u.n,sp:u.sp||0,p:Math.round(u.p/10),nr:near,lt,est:own?own.est:0}; });
  const s=SEEN['Z'+x.no]||(SEEN['Z'+x.no]={f:day}); s.l=day; Z.push({id:'Z'+x.no,no:x.no,n:x.n,kind:x.kind,g:(gs[0]||{}).n||sd,d:(ds2[0]||{}).n||'',x:at.x,y:at.y,loc:x.loc,ann:x.ann,a:x.a,b:x.b,win:x.win,mv:x.mv,u:U,k:same?[DB.G[same.g].n,DB.D[same.d].n,same.n,same.jb].join('|'):'',fs:s.f});
}
// 목록을 못 받은 날에는 지난번 물건을 그대로 두고, 언제 것인지 밝힌다
const old1=PREV?rj(PREV,null):null; let court={at:CL.at||'',ok:!!CL.ok}; if(!items.length&&old1){ for(const i of old1.a) if(i.dt>=ymd) items.push(i); Object.assign(cnt,old1.cnt); court={at:old1.court.at,ok:false}; }
wr(ST+'/seen.json',SEEN);
const cheap=items.filter(i=>i.pr<i.lt[0][1]&&i.pr<i.est), safe=cheap.filter(i=>!i.fl.some(f=>BAD.has(f)||f==='deep'));
if(!items.length) throw new Error('짝지은 물건이 하나도 없음');
const J={v:1,day:DB.v,at:now,court,apply:{at:AP.at||'',ok:!!AP.ok},cnt:{...cnt,pair:items.length,cheap:cheap.length,safe:safe.length,won:nWon,res:H.length,med:MED},a:items,z:Z};
// 위젯과 알림이 쓰는 납작한 목록. 고르는 셈은 앱 화면과 같은 코드(app/js/now.js)를 쓴다
setNow(J); J.top=NOW.L.filter(o=>o.hit&&!o.bad).sort((a,b)=>b.sc-a.sc).map(o=>({i:o.id,k:o.k,n:o.n,g:o.g,sd:o.sd,a:o.a,p:o.pr,b:o.base,s:Math.max(1,Math.round(o.sc*1000)),d:String(o.dt).replace(/-/g,''),e:Math.round(o.end/1000),t:o.k==='a'?`${o.hm.slice(0,2)}:${o.hm.slice(2)} ${o.ct.replace(/지방법원 ?/,'')}`:'청약홈'}));
wr(DATA+'/now.json',J);
console.log('물건',cnt,'짝',items.length,'실거래·시세보다 낮은 곳',cheap.length,'위험 신호 없는 곳',safe.length,'줍줍',Z.length,'누적 결과',H.length,'(낙찰',nWon+')','새로',add,'크기',fs.statSync(DATA+'/now.json').size);

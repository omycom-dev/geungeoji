"""단지마다 위치, 가까운 역, 생활시설, K-apt 정보를 붙인다. agg.pkl → link.pkl"""
import json,lzma,re,math,pickle,os,sys
from collections import defaultdict,Counter
from difflib import SequenceMatcher
import numpy as np
from shapely.geometry import shape,Point,Polygon
from shapely.ops import unary_union
from scipy.spatial import cKDTree
from lines import L as LINES
H=os.path.dirname(os.path.abspath(__file__)); GEO=os.path.join(H,'..','geo'); jx=lambda n:json.loads(lzma.open(os.path.join(GEO,n)).read())
LX,LY=126.98,37.5; KX=111.32*math.cos(math.radians(LY)); KY=110.99; pr=lambda x,y:((x-LX)*KX,(y-LY)*KY)
RE=[('이편한세상','e편한세상'),('e-편한세상','e편한세상'),('이-편한세상','e편한세상'),('에스케이','sk'),('엘에이치','lh'),('엘지','lg'),('지에스','gs'),('더샾','더샵'),('thesharp','더샵'),('skview','sk뷰'),('에스케이뷰','sk뷰'),('xi','자이'),('i-park','아이파크'),('ipark','아이파크'),('차아파트','차'),('주공아파트','주공'),('아파트',''),('주상복합',''),('마을',''),('도시형생활주택','')]
def norm(n):
    n=n.lower().replace(' ',''); n=re.sub(r'\((고층|저층|주상복합|도시형.*?|임대|분양|[\d\-,~동]+)\)','',n)
    for a,b in RE: n=n.replace(a,b)
    return re.sub(r'[\(\)\[\]\.,·\-_/&~]','',n)
def nums(n): return tuple(sorted(re.findall(r'\d+',re.sub(r'제(\d)',r'\1',n))))
def sim(a,b):
    if not a or not b: return 0
    if a==b: return 1
    na,nb=nums(a),nums(b); la,lb=re.sub(r'\d+|단지|차|제','',a),re.sub(r'\d+|단지|차|제','',b); r=SequenceMatcher(None,la,lb).ratio()
    if la and lb and (la in lb or lb in la) and min(len(la),len(lb))>=2: r=max(r,0.72+0.28*min(len(la),len(lb))/max(len(la),len(lb)))
    if na!=nb: r-=.12 if not na or not nb else .08 if set(na)&set(nb) else .35
    return r
def short(n): return n.replace('서울특별시','서울').replace('경기도','경기').replace('인천광역시','인천')
def dongs(S,C):
    """동 이름 → 경계. 새로 생긴 동은 같은 시군구 안에서 어림잡는다."""
    E=jx('emd.json.xz'); pol=defaultdict(list); sg=defaultdict(list)
    for f in E:
        p=f['p']; g=shape(dict(type=f['t'],coordinates=f['c'])).buffer(0); sd=short(p['SIDO_NM']); pol[(sd,p['EMD_KOR_NM'])].append((p['SGG_NM'] or '',g,p['EMD_CD'])); sg[(sd,(p['SGG_NM'] or ''))].append(g)
    ex={}
    for f in E:
        p=f['p']
        if p['SIDO_NM']=='경기도' and (p['SGG_NM'] or '').startswith('용인') and p['EMD_KOR_NM']=='양지면': ex['양지읍']=p
        if p['SIDO_NM']=='경기도' and (p['SGG_NM'] or '').startswith('화성') and p['EMD_KOR_NM']=='오산동': ex['여울동']=p
    D={}; miss=Counter()
    for c in C:
        k=(c['g'],c['dong'].split(' ')[0])
        if k in D: continue
        n=S[c['g']]['n'].split(' '); sd=short(n[0]); L=pol.get((sd,k[1]),[])
        if sd=='경기':
            L2=[x for x in L if x[0].startswith(n[1])]
            if len(L2)>1 and len(n)>2: L2=[x for x in L2 if n[2] in x[0]] or L2
            L=L2
        elif sd=='서울': L=[x for x in L if x[0]==n[1]]
        if L: D[k]=L[0]; continue
        if k[1] in ex and sd=='경기': p=ex[k[1]]; D[k]=[x for x in pol[(sd,p['EMD_KOR_NM'])] if x[2]==p['EMD_CD']][0]; continue
        if k[1]=='새솔동': D[k]=('화성시',Point(126.816,37.283).buffer(0.012),'x'); continue
        miss[(S[c['g']]['n'],k[1])]+=1; G=[g for (s,t),v in sg.items() if s==sd and (t.startswith(n[1]) or t==n[-1]) for g in v] or [g for (s,t),v in sg.items() if s==sd for g in v]; D[k]=('',unary_union(G).centroid.buffer(0.02),'x')
    if miss: print('경계 없는 동',dict(miss))
    return D
def fees(K):
    """K-apt 에 공개된 관리비: 전용면적 1㎡에 한 달 얼마인지(한 해 평균, 겨울에 가장 많은 달, 여름에 가장 많은 달, 그 가운데 장기수선충당금). 단지 표와 순서를 맞춘 표라, 단지 표가 바뀌었으면 쓰지 않는다"""
    try: f=jx('fee.json.xz')
    except FileNotFoundError: return {}
    if f['n']!=len(K): print('관리비 표가 단지 표와 맞지 않아 뺀다'); return {}
    return {id(k):v for k,v in zip(K,f['v']) if v}
def main(src,out):
    S,C,meta=pickle.load(open(src,'rb')); D=dongs(S,C); o=jx('ov.json.xz')
    # ---- 좌표
    P=[(norm(n),x,y,1.) for n,x,y in o['res']]+[(norm(n),x,y,.9 if k else .8) for n,x,y,k in o['place']]; grid=defaultdict(list)
    for i,p in enumerate(P): grid[(int(p[1]*50),int(p[2]*50))].append(i)
    bd={}
    for k,(sg,pl,cd) in D.items():
        b=pl.buffer(0.0015); x0,y0,x1,y1=b.bounds; ids=[i for gx in range(int(x0*50),int(x1*50)+1) for gy in range(int(y0*50),int(y1*50)+1) for i in grid.get((gx,gy),[])]; bd[k]=[i for i in ids if b.contains(Point(P[i][1],P[i][2]))]
    memo={}
    def sm(a,b):
        k=(a,b); v=memo.get(k)
        if v is None: v=memo[k]=sim(a,b)
        return v
    for q in C:
        k=(q['g'],q['dong'].split(' ')[0]); a=norm(q['nm']); best=(0,None); dn=re.sub(r'(동|읍|면|가)\d*$','',k[1])
        for i in bd[k]:
            b,x,y,w=P[i]; s=max(sm(a,b),sm(a.replace(dn,''),b.replace(dn,'')) if len(dn)>=2 else 0)*(0.9+0.1*w)
            if s>best[0]: best=(s,i)
        if best[0]>=0.74: q['xy']=(P[best[1]][1],P[best[1]][2]); q['geo']=1
        else: c0=D[k][1]; ct=c0.centroid if c0.contains(c0.centroid) else c0.representative_point(); q['xy']=(ct.x,ct.y); q['geo']=0
    J=defaultdict(list); jn=lambda j:(lambda m:int(m.group(1)) if m else None)(re.match(r'산?(\d+)',j or ''))
    for q in C:
        if q['geo'] and jn(q['jb']): J[(q['g'],q['dong'])].append((jn(q['jb']),q['xy']))
    for q in C:
        if q['geo'] or not jn(q['jb']): continue
        z=jn(q['jb']); v=[u for u in sorted(J.get((q['g'],q['dong']),[]),key=lambda u:abs(u[0]-z))[:3] if abs(u[0]-z)<=25]
        if v: w=[1/(1+abs(u[0]-z)) for u in v]; q['xy']=(sum(u[1][0]*a for u,a in zip(v,w))/sum(w),sum(u[1][1]*a for u,a in zip(v,w))/sum(w)); q['geo']=2
    for q in C: q['p']=pr(*q['xy'])
    print('좌표',Counter(q['geo'] for q in C),flush=True)
    # ---- K-apt
    K=[l.split('|') for l in jx('kapt.json.xz')]; FE=fees(K); rk=lambda r:re.sub(r'\s+','',r)
    nsg=lambda n: short(n).replace('시 ','',1) if re.search(r'시 \S+구$',n) and '특별시' not in n and '광역시' not in n else short(n)
    byroad={};byjb={};byd=defaultdict(list)
    for r in K:
        if r[3]: byroad[(r[0],rk(r[3]))]=r
        if r[2]: byjb.setdefault((r[0],r[1].split(' ')[0],r[2]),r)
        byd[(r[0],r[1].split(' ')[0])].append(r)
    nm=lambda n:re.sub(r'아파트|[\s\(\)\-\.,]','',n.lower().replace('이편한세상','e편한세상').replace('에스케이','sk')); L2={(a,b,c,d):v for a,b,c,d,v in jx('link2.json.xz')}; hk=Counter()
    for q in C:
        full=S[q['g']]['n']; n=nsg(full); r=byroad.get((n,rk(q['road']))) if q['road'] else None
        r=r or byjb.get((n,q['dong'].split(' ')[0],q['jb']))
        if not r:
            best=(0,None)
            for z in byd.get((n,q['dong'].split(' ')[0]),[]):
                a,b=nm(q['nm']),nm(z[4]); s=SequenceMatcher(None,a,b).ratio()-(.2 if re.findall(r'\d+',a)!=re.findall(r'\d+',b) else 0)
                if s>best[0]: best=(s,z)
            if best[0]>=.86: r=best[1]
        r=r or L2.get((full,q['dong'],q['jb'],q['nm'])); q['k']=r; q['fee']=FE.get(id(r)) if r else None; hk[bool(r)]+=1
        if not q['by'] and r and r[5][:4].isdigit(): q['by']=int(r[5][:4])
    big=[q for q in C if sum(t['n12'] for t in q['t'])>=12]; print('K-apt',dict(hk),'활발한 단지 가운데',round(sum(bool(q['k']) for q in big)/max(1,len(big)),3),flush=True)
    # ---- 역과 노선
    st=defaultdict(list)
    for n,x,y in o['st']:
        for k in {re.sub(r'\s*\(.*?\)','',n).strip(),n.replace(' ','')}:
            st[k].append(pr(x,y))
            if k.endswith('역') and k!='서울역': st[k[:-1]].append(pr(x,y))
    def pick(name,near):
        v=st[name]
        if near is not None: v2=sorted(v,key=lambda p:math.dist(p,near)); v=[p for p in v2 if math.dist(p,v2[0])<0.7]
        else: v=max(([p for p in v if math.dist(p,a)<0.7] for a in v),key=len)
        return (sum(p[0] for p in v)/len(v),sum(p[1] for p in v)/len(v))
    stn=[];key={};edges=[]
    for ln,seq in LINES.items():
        ln=ln.strip(); seq=[s for s in seq if s!='연천']; pos=[None if s in('중앙','양평','신촌','시청','송정','금정','남성') else pick(s,None) for s in seq]
        for i,s in enumerate(seq):
            if pos[i] is None: pos[i]=pick(s,pos[i-1] if i and pos[i-1] else pos[i+1])
        ids=[]
        for s,p in zip(seq,pos):
            k=None
            for j in key.get(s,[]):
                if math.dist(stn[j]['p'],p)<1.3: k=j
            if k is None: stn.append(dict(n=s,p=p,l=set())); k=len(stn)-1; key.setdefault(s,[]).append(k)
            stn[k]['l'].add(ln); ids.append(k)
        for a,b in zip(ids,ids[1:]):
            d=math.dist(stn[a]['p'],stn[b]['p'])*1.08; sp={'GTX-A':95,'신분당선':62,'공항철도':68,'경강선':62,'경춘선':55,'경의중앙선':46,'서해선':48,'수인분당선':44}.get(ln,40); edges.append((a,b,ln,round(d/sp*60+0.55,1)))
    lines=sorted({e[2] for e in edges}); T=cKDTree([s['p'] for s in stn]); d,i=T.query([q['p'] for q in C],k=4)
    for q,dd,ii in zip(C,d,i): q['st']=[(int(j),float(z)) for z,j in zip(dd,ii)][:3]
    for k,v in o['am'].items():
        z=cKDTree([pr(*p) for p in v]).query([q['p'] for q in C])[0]
        for q,x in zip(C,z): q.setdefault('am',{})[k]=float(x)
    print('역',len(stn),'구간',len(edges)); pickle.dump((S,C,{k:(v[0],v[2]) for k,v in D.items()},stn,edges,lines,meta),open(out,'wb'))
if __name__=='__main__': main(sys.argv[1],sys.argv[2])

"""조건(위치·연식·규모·교통·학교…)만으로 본 값. link.pkl → model.pkl"""
import pickle,re,math,json,sys,os,lzma,time,numpy as np
from collections import defaultdict,Counter
from heapq import heappush,heappop
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.model_selection import GroupKFold
from scipy.spatial import cKDTree
H=os.path.dirname(os.path.abspath(__file__)); GEO=os.path.join(H,'..','geo')
def main(src,out,seeds=(1,2),quick=False):
    t0=time.time(); S,C,D,stn,edges,lines,meta=pickle.load(open(src,'rb')); Y1=int(meta['date'][:4])
    last=lambda t: t['rec'][0][0] if t['rec'] else 9999      # 두 해 안에 매매가 있는 단지, 두 해 안에 매매나 새 전세가 있는 평형만
    for c in C: c['t']=[t for t in c['t'] if last(t)<=730 or t['nj']>0]
    C=[c for c in C if any(last(t)<=730 for t in c['t'])]; print('단지',len(C),'평형',sum(len(c['t']) for c in C))
    G=defaultdict(list)
    for a,b,l,t in edges: G[a].append((b,l,t)); G[b].append((a,l,t))
    def dij(s):
        dist={};pq=[(0,s,None)];best={}
        while pq:
            d,u,l=heappop(pq)
            if (u,l) in dist: continue
            dist[(u,l)]=d; best.setdefault(u,d)
            for v,l2,t in G[u]:
                nd=d+t+(5 if l and l2!=l else 0)
                if (v,l2) not in dist: heappush(pq,(nd,v,l2))
        return best
    nm={}
    for i,s in enumerate(stn): nm.setdefault(s['n'],i)
    hub={h:dij(nm[h]) for h in ['강남','여의도','광화문','판교','마곡나루','잠실','성수','수원시청','인천시청','동탄']}
    walk=lambda km:(lambda m:m if m<=20 else 6+km*1.3/0.3)(km*1.25/0.075)
    top=['래미안','자이','아크로','디에이치','힐스테이트','푸르지오','e편한세상','이편한세상','더샵','롯데캐슬','아이파크','SK뷰','에스케이뷰','트리마제','포레나','호반','써밋','센트레빌','두산위브','한화','르엘','오티에르']
    CL={tuple(a[:3]):a[3] for a in (l.split('|') for l in json.loads(lzma.open(os.path.join(GEO,'cls.json.xz')).read())) if len(a)==4}
    for q in C:
        k=q['k']; q['hub']={h:min(walk(d)+g.get(i,150) for i,d in q['st'])+3 for h,g in hub.items()}; q['cls']=CL.get((k[0],k[1],k[4]),'A') if k else ('D' if re.search('도시형|오피스텔',q['nm']) else 'U')
    CLN={'A':0,'J':1,'D':2,'V':3,'E':4,'U':5}; rows=[];Y=[];grp=[];ref=[]
    def F(q,t):
        k=q['k']; hh=int(k[7]) if k else 0; par=int(float(k[12] or 0)) if k else 0; age=Y1-(q['by'] or 2000); b=next((i for i,x in enumerate(top) if x.lower() in q['nm'].lower() or (k and x.lower() in k[4].lower())),-1); cor={'계':0,'혼':1,'복':2,'타':0}.get(k[10],np.nan) if k else np.nan; heat={'개':0,'지':1,'중':2}.get(k[9],np.nan) if k else np.nan
        return [q['p'][0],q['p'][1],q['g'],math.log(t['a']+1),age,math.log(hh) if hh else np.nan,par/hh if hh and par else np.nan,int(k[14] or 0) if k else np.nan,cor,heat,b,1 if k and k[8]=='임대' else 0,math.log(q['st'][0][1]+.1),math.log(q['am']['초']+.05),math.log(q['am']['공']+.05),math.log(q['am']['마']+.2),math.log(q['am']['백']+.3),math.log(q['am']['병']+.3)]+[q['hub'][h] for h in hub]+[CLN[q['cls']],1 if q['cls']=='J' else 0,len(q['t'])]
    for i,q in enumerate(C):
        for j,t in enumerate(q['t']): rows.append(F(q,t)); Y.append(math.log(t['est']/t['a']) if t['est'] and t['a']>0 else np.nan); grp.append(i); ref.append((i,j))
    X=np.array(rows,float); Y=np.array(Y); grp=np.array(grp); n12=np.array([C[i]['t'][j]['n12'] for i,j in ref]); src_=np.array([C[i]['t'][j]['src'] for i,j in ref]); ok=np.isfinite(Y); P=X[:,:2]; tr0=ok&(src_==1)&(n12>=2)&(np.exp(X[:,3])>=30); w=np.minimum(n12,12)**.5
    def neigh(mask,idx):          # 동네 값(자기 단지 빼고), 면적·연식이 비슷할수록 크게 본다
        T=np.where(mask)[0]; d,ii=cKDTree(P[T]).query(P[idx],k=60); J=T[ii]; m=(grp[J]!=grp[idx][:,None]).astype(float)
        s1=np.exp(-d/.6)*np.exp(-np.abs(X[J,4]-X[idx,4][:,None])/8)*np.exp(-np.abs(X[J,3]-X[idx,3][:,None])/.35)*w[J]*m+1e-9*m+1e-15; s2=np.exp(-d/.35)*w[J]*m+1e-9*m+1e-15; o=np.argsort(np.where(m>0,d,1e9),1)[:,:5]
        return np.c_[(s1*Y[J]).sum(1)/s1.sum(1),(s2*Y[J]).sum(1)/s2.sum(1),np.take_along_axis(d,o,1).mean(1)]
    oof=np.full(len(Y),np.nan)
    for tr,te in GroupKFold(n_splits=5).split(X,Y,grp):
        m=np.zeros(len(Y),bool); m[tr]=True; m&=tr0; ti=np.where(m)[0]; Nt=neigh(m,ti); Ne=neigh(m,te); p=np.zeros(len(te))
        for s in seeds: md=HistGradientBoostingRegressor(max_iter=450,learning_rate=.05,max_leaf_nodes=31,min_samples_leaf=20,l2_regularization=2,loss='absolute_error',random_state=s,max_features=.5); md.fit(np.hstack([X[ti],Nt]),Y[ti],sample_weight=w[ti]); p+=md.predict(np.hstack([X[te],Ne]))/len(seeds)
        oof[te]=p; print('조건 모델',round(time.time()-t0),'초',flush=True)
    e=Y-oof; a=np.abs(np.exp(e[tr0])-1); hh=np.array([int(C[i]['k'][7]) if C[i]['k'] else 0 for i,j in ref]); b=np.abs(np.exp(e[tr0&(hh>=300)&(n12>=6)])-1); q=lambda z:[len(z),round(float(np.median(z)*100),1),round(float(np.quantile(z,.8)*100),1)]
    print('전체',q(a),'300세대·6건 이상',q(b)); meta['bt']['fair']=q(b)
    for (i,j),v in zip(ref,oof): C[i]['t'][j]['fair']=float(v)
    pickle.dump((S,C,D,stn,edges,lines,meta),open(out,'wb'))
if __name__=='__main__': main(sys.argv[1],sys.argv[2])

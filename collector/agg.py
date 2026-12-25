"""원자료 → 지역 지수, 평형별 지금 시세, 최근 거래, 전월세. 결과는 build/agg.pkl (S, C, META)"""
import sys,os,re,math,json,pickle,time,datetime as D
import numpy as np, pandas as pd
from collections import defaultdict
M=72
FLB=np.array([1,2,3,5,10,15,20,30]); 
def fb(f): return np.searchsorted(FLB,f,side='left')          # 0:1층 1:2층 2:3층 3:4~5 4:6~10 5:11~15 6:16~20 7:21~30 8:31~
def months(day,ym1):                                            # 달 번호. 마지막 달(ym1)이 71
    m=day.astype('datetime64[M]').astype(int); return m-ym1+(M-1)
def smooth(n,l2,l1):
    D1=np.diff(np.eye(n),axis=0); D2=np.diff(np.eye(n),2,axis=0); return l2*D2.T@D2+l1*D1.T@D1+1e-6*np.eye(n)
def index(y,t,m,w,n=M,l2=55.,l1=10.,it=4):
    """단지·평형 고정효과를 뺀 월별 지수(로그, 마지막 달=0)와 잔차. 거래가 적은 달은 이웃 달로 부드럽게 잇는다."""
    nt=t.max()+1; h=np.ones(len(y)); P=smooth(n,l2,l1); k=t.astype(np.int64)*n+m
    for _ in range(it):
        W=w*h; Wtm=np.bincount(k,W,nt*n).reshape(nt,n); Ytm=np.bincount(k,W*y,nt*n).reshape(nt,n); Wt=Wtm.sum(1); Wt[Wt==0]=1e-9
        A=np.diag(Wtm.sum(0))-(Wtm/Wt[:,None]).T@Wtm; r=Ytm.sum(0)-(Wtm/Wt[:,None]).T@Ytm.sum(1)
        b=np.linalg.solve(A+P,r); b-=b[-1]; c=(Ytm.sum(1)-Wtm@b)/Wt; e=y-c[t]-b[m]; s=1.4826*np.median(np.abs(e))+1e-6; h=np.minimum(1,1.5*s/np.maximum(np.abs(e),1e-9))
    return b,c,e
def wmed(v,w):
    o=np.argsort(v); c=np.cumsum(w[o]); return v[o][np.searchsorted(c,c[-1]/2)]
def robust(v,w,k=.05):
    if len(v)==1: return v[0],0.
    u=wmed(v,w)
    for _ in range(3): r=np.abs(v-u); q=w*np.minimum(1,k/np.maximum(r,1e-9)); u=(q*v).sum()/q.sum()
    return u,1.4826*wmed(np.abs(v-u),w)
TAU,SIB,DIR=150.,.3,.2
def price_now(adj,age,direct,sib_adj,sib_age,tau=TAU,sib=SIB):
    """지수로 지금 값에 맞춘 거래들의 가중 평균. 같은 단지 다른 평형의 최근 거래도 약하게 더한다."""
    w=np.exp(-age/tau)*np.where(direct,DIR,1.)
    if sib and len(sib_adj): v=np.concatenate([adj,sib_adj]); w=np.concatenate([w,sib*np.exp(-sib_age/tau)])
    else: v=adj
    return robust(v,w+1e-12)
class Sale:
    """매매 거래 한 묶음(지역 지수까지)"""
    def __init__(s,df,today,F):
        s.today=np.datetime64(today); s.ym1=int(s.today.astype('datetime64[M]').astype(int)); s.F=F
        s.df=df
def fit(y0,t,m,direct,g,ng,F_,n=M):
    """지역별 지수. y0는 층 보정한 로그값"""
    B=np.zeros((ng,n)); c=np.full(t.max()+1,np.nan); e=np.zeros(len(y0)); w=np.where(direct,.3,1.)
    o=np.argsort(g,kind='stable'); cut=np.searchsorted(g[o],np.arange(ng+1))
    for k in range(ng):
        i=o[cut[k]:cut[k+1]]
        if len(i)<30: continue
        u,ti=np.unique(t[i],return_inverse=True); b,cc,ee=index(y0[i],ti,m[i],w[i],n); B[k]=b; c[u]=cc; e[i]=ee
    return B,c,e
def main(store,out,today,quick=False):
    T0=time.time(); today=np.datetime64(today); ym1=int(today.astype('datetime64[M]').astype(int)); y1,mo1=1970+ym1//12,ym1%12+1
    A=pd.read_parquet(store+'/sale.parquet'); A=A[(A['day']<=pd.Timestamp(today))&(A['p']>0)&(A['area']>8)].reset_index(drop=True); rows=len(A)
    m=months(A['day'].values.astype('datetime64[D]'),ym1); A=A[m>=0].reset_index(drop=True); m=m[m>=0]
    for k in ('g','dong','jb','nm','road'): A[k]=A[k].astype(str)
    G=sorted(A['g'].unique()); gi={n:i for i,n in enumerate(G)}; g=A['g'].map(gi).values
    ck=A['g']+'|'+A['dong']+'|'+A['jb']+'|'+A['nm']; cu,ci=np.unique(ck.values,return_inverse=True); a=np.floor(A['area'].values.astype(float)+1e-4).astype(int)
    tk=ci.astype(np.int64)*1000+a; tu,ti=np.unique(tk,return_inverse=True); nt=len(tu); tc=tu//1000; ta=tu%1000
    dead=A['x'].ne('').values; live=~dead; dr=A['direct'].values.astype(bool); fl=A['fl'].values.astype(int); f=fb(fl); lp=np.log(A['p'].values/100.)   # 10만원 단위 로그
    lp=np.log(A['p'].values/10.)
    age=(today-A['day'].values.astype('datetime64[D]')).astype(int); print('매매',rows,'단지',len(cu),'평형',nt,'해제',dead.sum(),round(time.time()-T0),'초',flush=True)
    F=np.array([-8.50,-5.05,-3.35,-2.56,-0.60,0,0.35,0.79,2.71])/100; L=np.where(live)[0]
    for _ in range(2):   # 층 효과는 잔차로 다시 잰다
        B,c,e=fit(lp[L]-F[f[L]],ti[L],m[L],dr[L],g[L],len(G),F); q=np.array([np.median(e[(f[L]==k)&~dr[L]]) if ((f[L]==k)&~dr[L]).sum()>200 else 0 for k in range(9)]); F=F+q-q[5]
    B,c,e=fit(lp[L]-F[f[L]],ti[L],m[L],dr[L],g[L],len(G),F); print('층 효과 %',np.round(F*100,2),'잔차 중앙 %.3f'%np.median(np.abs(e)),round(time.time()-T0),'초',flush=True)
    E=np.full(len(A),np.nan); E[L]=e
    # ---- 평형별 시세
    now=np.full(len(A),np.nan); now[L]=lp[L]-F[f[L]]-B[g[L],m[L]]     # 층·지수를 맞춘 '지금 값'
    est,disp,src=estimate(now,age,dr,ti,tc,ta,nt,live)
    # ---- 정확도: 달 첫날 이전 자료만으로 그달 거래를 맞혀 본다
    bt=backtest(lp,f,F,m,g,ti,tc,ta,nt,dr,live,A['day'].values.astype('datetime64[D]'),ym1,len(G),len(cu)) if not quick else None
    # ---- 전월세
    R=pd.read_parquet(store+'/rent.parquet'); R=R[(R['day']<=pd.Timestamp(today))&(R['area']>8)].reset_index(drop=True); rows+=len(R)
    rent=rents(R,cu,tu,today,ym1,gi); print('전월세',len(R),round(time.time()-T0),'초',flush=True)
    # ---- 묶어서 내보내기
    S=regions(G,B,g,m,ti,live,dr,E,lp,dead,rent['ix'],nt,age)
    C=complexes(A,cu,ci,tu,ti,tc,ta,g,lp,f,F,m,age,dr,dead,live,est,disp,src,rent,ym1,G,gi)
    spread(store,cu,tu,ti,tc,ta,E,dr,live,age)
    meta=dict(date=str(today),rows=rows,F=[round(x*100,2) for x in F],bt=bt,ym0=f"{1970+(ym1-71)//12}-{(ym1-71)%12+1:02d}",sales30=int((live&(age<=30)).sum()),last=str(A['day'].max())[:10])
    os.makedirs(out,exist_ok=True); pickle.dump((S,C,meta),open(out+'/agg.pkl','wb')); json.dump(meta,open(out+'/meta.json','w'),ensure_ascii=False); print('끝',meta,round(time.time()-T0),'초'); return S,C,meta
def estimate(now,age,dr,ti,tc,ta,nt,live,tau=TAU,sib=SIB,maxage=1100):
    ok=np.where(live&np.isfinite(now)&(age<=2200)&(age>=0))[0]; o=ok[np.lexsort((age[ok],ti[ok]))]; cut=np.searchsorted(ti[o],np.arange(nt+1))
    lvl=np.full(nt,np.nan)                     # 평형의 긴 기간 수준(같은 단지 평형끼리 값을 옮길 때 쓴다)
    for t in range(nt):
        i=o[cut[t]:cut[t+1]]
        if len(i): lvl[t]=np.median(now[i[:40]])
    est=np.full(nt,np.nan); disp=np.zeros(nt); src=np.zeros(nt,int); by=defaultdict(list)
    for t in range(nt): by[tc[t]].append(t)
    for cc,Ts in by.items():
        rec={}
        for t in Ts:
            i=o[cut[t]:cut[t+1]]; i=i[age[i]<=270]; i=i[~dr[i]]; rec[t]=(now[i]-lvl[t],age[i]) if len(i) else None
        for t in Ts:
            i=o[cut[t]:cut[t+1]]
            if not len(i): continue
            k=i[age[i]<=maxage]; k=k if len(k) else i[:3]; own=age[k].min(); sa=[];sg=[]
            for u in Ts:
                if u!=t and rec[u] is not None and abs(math.log(ta[u]/ta[t]))<.75: sa.append(rec[u][0]+lvl[t]); sg.append(rec[u][1])
            est[t],disp[t]=price_now(now[k],age[k].astype(float),dr[k],np.concatenate(sa) if sa else np.empty(0),np.concatenate(sg).astype(float) if sg else np.empty(0),tau,sib)
            src[t]=1 if own<=365 else 2
    return est,disp,src
def backtest(lp,f,F,m,g,ti,tc,ta,nt,dr,live,day,ym1,ng,nc,ks=(3,2,1,0),tau=TAU,sib=SIB,say=True):
    out=[]
    for k in ks:
        d0=np.datetime64(ym1-k,'M').astype('datetime64[D]'); d1=np.datetime64(ym1-k+1,'M').astype('datetime64[D]'); tr=live&(day<d0); te=np.where(live&(day>=d0)&(day<d1)&~dr)[0]
        if not len(te): continue
        n=M-1-k; L=np.where(tr&(m<n))[0]; B,_,_=fit(lp[L]-F[f[L]],ti[L],m[L],dr[L],g[L],ng,F,n); now=np.full(len(lp),np.nan); now[L]=lp[L]-F[f[L]]-B[g[L],m[L]]; ag=(d0-day).astype(int)
        es,di,sr=estimate(now,ag,dr,ti,tc,ta,nt,tr,tau,sib); n12=np.bincount(ti[L][(ag[L]<=365)],minlength=nt); t=ti[te]; er=lp[te]-F[f[te]]-es[t]; good=np.isfinite(er)
        cf=np.where((sr[t]==1)&(n12[t]>=6)&(di[t]<.06),3,np.where((sr[t]==1)&(n12[t]>=2),2,1)); out.append(np.c_[er[good],cf[good]])
    R=np.concatenate(out); a=np.abs(np.exp(R[:,0])-1); q=lambda z:[int(len(z)),round(float(np.median(z)*100),1),round(float(np.quantile(z,.8)*100),1)] if len(z) else [0,0,0]
    r=dict(n=len(a),med=q(a)[1],p80=q(a)[2],hi=q(a[R[:,1]==3]),mid=q(a[R[:,1]==2]),lo=q(a[R[:,1]==1]),bias=round(float(np.median(R[:,0])*100),2))
    if say: print('정확도(지난달까지 자료로 이달 거래 맞히기)',r,flush=True)
    return r
def rents(R,cu,tu,today,ym1,gi):
    for k in ('g','dong','jb','nm'): R[k]=R[k].astype(str)
    R=R[R['g'].isin(gi)].reset_index(drop=True); ck=(R['g']+'|'+R['dong']+'|'+R['jb']+'|'+R['nm']).values; pos=np.searchsorted(cu,ck); pos=np.minimum(pos,len(cu)-1); hit=cu[pos]==ck
    a=np.floor(R['area'].values.astype(float)+1e-4).astype(int); tk=pos.astype(np.int64)*1000+a; tp=np.minimum(np.searchsorted(tu,tk),len(tu)-1); ok=hit&(tu[tp]==tk)
    age=(today-R['day'].values.astype('datetime64[D]')).astype(int); m=months(R['day'].values.astype('datetime64[D]'),ym1); p=R['p'].values/10.; mo=R['m'].values; kd=R['kind'].values; f=fb(R['fl'].values.astype(int)); g=R['g'].map(gi).values
    J=np.where(ok&(mo==0)&(kd!=2)&(p>50)&(m>=M-24))[0]; N=24; Bj=np.zeros((len(gi),N)); o=J[np.argsort(g[J],kind='stable')]; cut=np.searchsorted(g[o],np.arange(len(gi)+1)); FJ=np.array([-3.,-1.8,-1.2,-.8,-.2,0,.1,.3,1.])/100
    for k in range(len(gi)):
        i=o[cut[k]:cut[k+1]]
        if len(i)>60: u,t=np.unique(tp[i],return_inverse=True); Bj[k]=index(np.log(p[i])-FJ[f[i]],t,m[i]-(M-N),np.ones(len(i)),N)[0]
    out=dict(ix=Bj,t={}); q=np.where(ok&(age<=730))[0]; q=q[np.lexsort((age[q],tp[q]))]; cut=np.searchsorted(tp[q],np.arange(len(tu)+1))
    for t in np.unique(tp[q]):
        i=q[cut[t]:cut[t+1]]; js=i[(mo[i]==0)&(kd[i]!=2)&(p[i]>50)]; re_=i[(mo[i]==0)&(kd[i]==2)&(age[i]<=365)]; r={}
        r['nj']=int((age[js]<=365).sum()); r['nr']=len(re_); r['je']=0
        if len(js): v=np.log(p[js])-FJ[f[js]]-Bj[g[js],np.maximum(0,m[js]-(M-N))]; r['je']=int(round(math.exp(robust(v,np.exp(-age[js]/150.),.07)[0])))
        r['jr']=[(int(age[k]),int(round(p[k])),max(0,int(R['fl'].values[k]))) for k in js[:8] if age[k]<1290]
        w=i[(mo[i]>0)&(kd[i]!=2)&(age[i]<=365)]
        if len(w)>=1: d=np.median(p[w]); z=w[np.abs(p[w]-d)<=max(50,d*.4)]; z=z if len(z) else w; r['w']=(len(w),int(round(np.median(p[z]))),int(round(np.median(mo[z]))))
        out['t'][int(t)]=r
    return out
def spread(store,cu,tu,ti,tc,ta,E,dr,live,age):
    """평형마다 6년 거래가 그때 그 층 시세에서 얼마나 벗어났는지(천분율, 작은 것부터). '이 값이 얼마나 드문가'를 셀 때 쓴다"""
    q=np.nonzero(live&~dr&np.isfinite(E)&(age<=2200))[0]; o=q[np.lexsort((E[q],ti[q]))]; cut=np.searchsorted(ti[o],np.arange(len(tu)+1)); D={}
    for t in range(len(tu)):
        i=o[cut[t]:cut[t+1]]
        if len(i)<6: continue
        gg,dong,jb,nm=cu[tc[t]].split('|',3); D['|'.join([gg.replace('서울특별시','서울').replace('인천광역시','인천').replace('경기도 ',''),dong,nm,jb,str(int(ta[t]))])]=[int(round(age[i].max()/36.5)),*np.round((np.exp(E[i])-1)*1000).astype(int).tolist()]
    json.dump(D,open(store+'/dv.json','w'),ensure_ascii=False,separators=(',',':')); print('드문 정도',len(D),'평형')
def regions(G,B,g,m,ti,live,dr,E,lp,dead,Bj,nt,age):
    S=[]; o=np.lexsort((age[::1]*-1,ti)); hi=np.full(nt,-np.inf); cnt=np.zeros(nt,int); new=np.zeros(len(g),bool); high_dead=np.zeros(len(g),bool)
    for i in o:                       # 오래된 것부터: 앞선 거래 중 최고가보다 높은가
        t=ti[i]
        if dead[i]: high_dead[i]=cnt[t]>=3 and lp[i]>hi[t]; continue
        if dr[i]: continue
        if cnt[t]>=3 and lp[i]>hi[t]: new[i]=True
        cnt[t]+=1; hi[t]=max(hi[t],lp[i])
    regions.high_dead=high_dead
    for k,n in enumerate(G):
        z=g==k; vol=np.bincount(m[z&live],minlength=M)[:M]; ms=[]
        for q in range(M-24,M): i=z&(m==q); l=i&live&~dr; ms.append([int(l.sum()),int((l&new).sum()),int((l&(E<math.log(.93))).sum()),int((i&dead).sum())])
        S.append(dict(n=n,ix=[int(round(1000*math.exp(x))) for x in B[k]],vol=[int(x) for x in vol],m=ms,j=[int(round(1000*math.exp(x))) for x in Bj[k][-12:]]))
    return S
def redo(ti,fl,p,age,dead):
    """취소했지만 넉 달 안에 같은 층·같은 값으로 다시 신고된 것(날짜나 이름을 고친 신고). 값을 띄운 흔적으로 세지 않는다"""
    L=defaultdict(list); out=np.zeros(len(ti),bool)
    for i in np.nonzero(~dead)[0]: L[(ti[i],fl[i],p[i])].append(age[i])
    for i in np.nonzero(dead)[0]: out[i]=any(abs(a-age[i])<=120 for a in L.get((ti[i],fl[i],p[i]),()))
    return out
def complexes(A,cu,ci,tu,ti,tc,ta,g,lp,f,F,m,age,dr,dead,live,est,disp,src,rent,ym1,G,gi):
    n=len(A); o=np.lexsort((age,ti)); cut=np.searchsorted(ti[o],np.arange(len(tu)+1)); hd=regions.high_dead
    again=redo(ti,A['fl'].values.astype(int),A['p'].values,age,dead); x24=np.bincount(ci[dead&~again&(age<=730)],minlength=len(cu)); xh=np.bincount(ci[hd&~again&(age<=730)],minlength=len(cu)); print('최고가로 신고했다 취소',int((hd&(age<=730)).sum()),'그중 고쳐 다시 신고한 것',int((hd&again&(age<=730)).sum()),'경고할 단지',int((xh>0).sum())); first=np.zeros(len(cu),int); oo=np.lexsort((age,ci)); cc=np.searchsorted(ci[oo],np.arange(len(cu)+1)); by=A['by'].values; road=A['road'].values; fl=A['fl'].values; day=A['day'].values.astype('datetime64[D]'); reg=A['reg'].ne('').values; P=A['p'].values/10.
    C=[]; T=defaultdict(list)
    for t in range(len(tu)): T[tc[t]].append(t)
    qn=m//3; qoff=(M//3)
    ymod=(ym1+1)%3  # 마지막 달이 분기 끝이 아니면 분기 경계를 달력 분기에 맞춘다
    cal=(day.astype('datetime64[M]').astype(int))//3; cal1=ym1//3; qi=cal-cal1+23
    for k in range(len(cu)):
        gg,dong,jb,nm=cu[k].split('|',3); i=oo[cc[k]:cc[k+1]]; b=[x for x in by[i] if x]; rd=[x for x in road[i] if x not in('-','','None')]
        q=dict(g=gi[gg],dong=dong,jb=jb,nm=nm,by=int(b[0]) if b else 0,road=rd[0].strip() if rd else '',x=int(x24[k]),xh=int(xh[k]),t=[])
        for t in T[k]:
            z=o[cut[t]:cut[t+1]]; z=z[live[z]]
            if not len(z): continue
            y=z[age[z]<=365]; nd=z[~dr[z]]; hq=[0]*24
            for u in range(24):
                w=nd[qi[nd]==u]
                if len(w): hq[u]=int(round(float(np.median(np.exp(lp[w]-F[f[w]])))/10))
            pk=nd[np.argmax(P[nd])] if len(nd) else z[np.argmax(P[z])]; d=day[pk].astype('datetime64[M]').astype(int); h=''
            if len(y)>=4:
                v=P[y]; lo,hi=v.min(),v.max(); lo=int(lo//10); st=max(1,int(math.ceil((hi/10-lo+1e-6)/12))); b_=np.minimum(11,((v/10-lo)//st).astype(int)); h=(lo,st,[int(x) for x in np.bincount(b_,minlength=12)])
            r=rent['t'].get(t,{}); e=est[t]
            q['t'].append(dict(a=int(ta[t]),est=int(round(math.exp(e))) if np.isfinite(e) else 0,disp=min(1290,int(round(disp[t]*1000))),src=int(src[t]),n12=int((~dr[y]).sum()+dr[y].sum()),n3=int((age[y]<=91).sum()),nd=int(dr[y].sum()),
                rec=[(int(age[j]),int(round(P[j])),max(0,int(fl[j])),(1 if dr[j] else 0)|(2 if reg[j] else 0)) for j in z[:8] if age[j]<1290],q=hq,pk=int(round(P[pk])),pym=int((1970+d//12)%100*100+d%12+1),h=h,nj=r.get('nj',0),nr=r.get('nr',0),je=r.get('je',0),jr=r.get('jr',[]),w=r.get('w')))
        if q['t']: C.append(q)
    return C
if __name__=='__main__': main(sys.argv[1],sys.argv[2],sys.argv[3])

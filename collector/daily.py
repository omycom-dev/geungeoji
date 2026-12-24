"""근거지 자료 새로고침.
  python3 daily.py full  실거래(국토부)를 새로 받아 시세까지 다시 계산하고, 지금 값(경매·줍줍)도 확인한다
  python3 daily.py now   지금 값만 다시 확인한다
폴더: state(이어 쓰는 보관함, 공개) · tmp(원문, 저장하지 않음) · build(중간 계산) · out(앱이 읽는 자료)"""
import sys,os,json,time,subprocess,shutil,hashlib,datetime as D,traceback
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(H); sys.path.insert(0,H)
from due import mark
ST,TMP,BD,OUT=[os.path.join(R,x) for x in ('state','tmp','build','out')]; DATA=OUT+'/data'
if (sys.argv[1:] or ['now'])[0]!='site':   # 화면만 올릴 때는 계산 도구가 필요 없다
    import numpy as np, pandas as pd
    import molit,store,court,applyhome
now=lambda:D.datetime.now(D.timezone.utc)+D.timedelta(hours=9); T0=time.time(); say=lambda *a:print(f'[{round(time.time()-T0)}초]',*a,flush=True)
def run(*a): subprocess.run(a,check=True,cwd=R)
def node(f,*a): run('node',os.path.join('collector',f),*a)
def rj(p,d=None):
    try: return json.load(open(p,encoding='utf8'))
    except Exception: return d
SID={'11':'서울특별시','41':'경기도','28':'인천광역시'}
def trades(today):
    """국토부 실거래 CSV → 보관함(state/store). 받은 기간은 통째로 바꾼다. 새로 신고된 매매는 state/new.json 에 남긴다."""
    os.makedirs(ST+'/store',exist_ok=True); sp,rp=ST+'/store/sale.parquet',ST+'/store/rent.parquet'; have=os.path.exists(sp) and os.path.exists(rp); jobs=[]; y=today.year; mo=y*12+today.month-1-71; first=D.date(mo//12,mo%12+1,1)   # 72달 창의 첫 달
    if not have:
        say('보관함이 없어 처음부터 받는다')
        for yy in range(y,first.year-1,-1):
            for sd in SID: jobs.append((sd,'1',D.date(yy,1,1),min(today,D.date(yy,12,31))))
        for yy in range(y,(today-D.timedelta(715)).year-1,-1):
            for sd in SID: jobs.append((sd,'2',D.date(yy,1,1),min(today,D.date(yy,12,31))))
    else:
        wide=today.weekday()==6   # 일요일에는 한 해치를 다시 받아 해제·등기를 고친다
        for sd in SID: jobs.append((sd,'1',today-D.timedelta(364 if wide else 125),today)); jobs.append((sd,'2',today-D.timedelta(180 if wide else 70),today))
    if not molit.start(): raise RuntimeError('국토부 사이트가 열리지 않는다')
    old={'1':pd.read_parquet(sp) if have else None,'2':pd.read_parquet(rp) if have else None}; new=[]; bad=[]
    for sd,k,a,b in jobs:
        f=f'{TMP}/{sd}_{k}_{a}.csv'; df=None
        for t in range(4):   # 사이트가 조건을 잊고 다른 지역이나 기간을 줄 때가 있어, 물은 것과 맞는지 보고 다시 묻는다
            r=molit.get(sd,k,str(a),str(b),f); time.sleep(13)
            if not r: break
            df=store.read(f,k); os.remove(f); dd=df['day'].values.astype('datetime64[D]'); why='빈 자료' if not len(df) else '다른 지역' if not df['g'].astype(str).str.startswith(SID[sd]+' ').all() else '다른 기간' if dd.min()<np.datetime64(a) or dd.max()>np.datetime64(b) else ''
            if not why: break
            say('물은 것과 다르다',sd,k,a,why,len(df)); df=None; time.sleep(10+10*t); molit.start()
        if df is None: bad.append((sd,k,str(a))); continue
        o=old[k]
        if o is not None and have:
            day=o['day'].values.astype('datetime64[D]'); m=(day>=np.datetime64(a))&(day<=np.datetime64(b))&o['g'].astype(str).str.startswith(SID[sd]).values
            if len(df)<m.sum()*.93: bad.append((sd,k,str(a),f'{len(df)}<{m.sum()}')); say('줄이 너무 적어 버린다',sd,k,len(df),int(m.sum())); continue
            if k=='1':
                key=lambda x:list(zip(x['g'].astype(str),x['dong'].astype(str),x['jb'].astype(str),x['nm'].astype(str),np.floor(x['area'].values.astype(float)+1e-4).astype(int),x['day'].values.astype('datetime64[D]').astype(str),x['fl'],x['p'])); seen=set(key(o[m]))
                fresh=[t for t,d in zip(key(df),df['x']) if t not in seen and not d]; dr=dict(zip(key(df),df['direct'])); new+=[[g,dg,jb,nm,int(ar),dt,int(fl),int(round(p/10)),int(bool(dr[(g,dg,jb,nm,ar,dt,fl,p)]))] for g,dg,jb,nm,ar,dt,fl,p in fresh]
        old[k]=store.merge(o,df,str(a),str(b)); say(SID[sd],{'1':'매매','2':'전월세'}[k],a,'~',b,len(df),'건')
    if bad: say('받지 못한 것',bad)
    if not have and bad: raise RuntimeError('첫 자료를 다 받지 못했다')
    if len(bad)>=len(jobs): raise RuntimeError('실거래를 하나도 받지 못했다')
    old['1']=old['1'][old['1']['day']>=pd.Timestamp(first-D.timedelta(40))]; old['2']=old['2'][old['2']['day']>=pd.Timestamp(today-D.timedelta(800))]
    for k,p in (('1',sp),('2',rp)): store.tidy(old[k].reset_index(drop=True)).to_parquet(p+'.tmp',compression='zstd',compression_level=12,index=False); os.replace(p+'.tmp',p)
    if have:
        N=rj(ST+'/new.json',{}); d=str(today); N[d]=N.get(d,[])+new; N={k:N[k] for k in sorted(N)[-7:]}; json.dump(N,open(ST+'/new.json','w'),ensure_ascii=False); say('새로 신고된 매매',len(new),'건')
    return bad
def check(prev,cur):
    """어제와 견줘 크게 어긋나면 올리지 않는다"""
    a,b=rj(prev+'/core.json'),rj(cur+'/core.json'); n=lambda p:open(p+'/cx.txt',encoding='utf8').read().count('\n')+1; L=n(cur)
    assert L>14000,('단지가 너무 적다',L); assert len(b['g'])>=78; assert b['bt']['med']<6,('정확도가 나빠졌다',b['bt'])
    if a:
        k=n(prev); assert abs(L/k-1)<.06,('단지 수가 갑자기 바뀌었다',k,L); A={g[0]:g for g in a['g']}
        if a['m0']==b['m0']: d=[abs(np.log(g[2][-3]/g[2][-15])-np.log(A[g[0]][2][-3]/A[g[0]][2][-15])) for g in b['g'] if g[0] in A]; assert np.median(d)<.02,('지수가 어긋난다',float(np.median(d)))
    lag=(D.date.fromisoformat(b['v'])-D.date.fromisoformat(b['last'])).days; assert lag<12,('거래가 끊겼다',b['last']); say('점검 통과: 단지',L,'마지막 계약일',b['last'],'정확도',b['bt']['med'])
def slot(was):
    """[이번 때, 이번 때에 해 본 횟수, 법원 사이트가 거절했는지, 실패로 표시한 횟수]. due.py 가 읽는다"""
    k=f'{mark(now().replace(tzinfo=None)):%Y-%m-%d %H:%M}'; w=was.get('slot') or ['']; return w if w[0]==k and len(w)==4 else [k,0,0,0]
def live(today,prev,no=False):
    """법원 목록·결과와 청약홈. 하나가 안 되면 지난번 것을 쓴다. no: 법원 사이트가 이번 때에 이미 거절했으면 묻지 않는다"""
    os.makedirs(TMP,exist_ok=True)
    try:
        if no: say('법원 사이트가 이번 때에 거절했다. 다음 때까지 묻지 않는다')
        elif court.start():
            L,ok=court.listing()
            if ok or len(L)>200: court.save(TMP+'/court_list.json',dict(at=now().strftime('%Y-%m-%d %H:%M'),ok=ok,L=L))
            say('경매 목록',len(L),ok); W=ST+'/won_day.txt'; last=open(W).read().strip() if os.path.exists(W) else ''
            if ok and last!=str(today):
                L,ok=court.results()
                if L: court.save(TMP+'/court_result.json',dict(at=now().strftime('%Y-%m-%d %H:%M'),ok=ok,L=L)); ok and open(W,'w').write(str(today)); say('매각결과',len(L),ok)
    except Exception: traceback.print_exc()
    try: say('줍줍',applyhome.run(ST+'/apply.json'))
    except Exception: traceback.print_exc()
    node('now.mjs',DATA,ST,TMP,*([prev] if prev else []))
def ver(kind,was,full='',bad=0):
    """앱이 새 자료가 있는지 알아보는 표. full(실거래까지 마지막으로 다 받은 때) · ct(법원 목록을 마지막으로 다 받은 때) · slot 은 예약 차례가 밀린 일을 알아보는 데 쓴다(due.py)"""
    h=lambda f:hashlib.sha256(open(DATA+'/'+f,'rb').read()).hexdigest()[:16]; F={f:[h(f),os.path.getsize(DATA+'/'+f)] for f in ('core.json','cx.txt','geo.json','sig.json','nw.json','now.json')}; core=rj(DATA+'/core.json'); j=rj(DATA+'/now.json')
    site=kind=='site'; k=was.get('slot') if site else slot(was); k=k if site else [k[0],k[1]+1,int(bool(k[2] or court.STOP)),k[3]+int(bool(bad and k[1]))]; c=j.get('court') or {}
    v=dict(v=1,day=core['v'],last=core['last'],at=was.get('at') if site and was.get('at') else now().strftime('%Y-%m-%d %H:%M'),now=j['at'],f=F,apk=rj(R+'/site/apk.json'),full=full or was.get('full',''),ct=c['at'] if c.get('ok') else was.get('ct',''),slot=k); json.dump(v,open(DATA+'/ver.json','w'),ensure_ascii=False,separators=(',',':')); say('ver',v['day'],v['now'],'법원',v['ct'],'이번 때',k,{k:x[1] for k,x in F.items()}); return k
def stamp():   # 구별 거래 파일 첫 줄에 날짜를 적어, 앱이 다른 날 자료와 섞어 읽지 않게 한다
    d=rj(DATA+'/core.json')['v']
    for f in os.listdir(DATA+'/t'):
        p=DATA+'/t/'+f; t=open(p,encoding='utf8').read(); t=t.split('\n',1)[1] if t.startswith('#') else t; open(p,'w',encoding='utf8').write('#'+d+'\n'+t)
def main(kind):
    was=rj(DATA+'/ver.json',{})
    if kind=='site': ver(kind,was); return 0      # 화면이나 설치 파일만 바뀌었다
    today=now().date(); prev=BD+'/prev'; begin=now().strftime('%Y-%m-%d %H:%M'); part=[]
    for d in (ST,TMP,BD,OUT): os.makedirs(d,exist_ok=True)
    if kind=='full':
        shutil.rmtree(prev,ignore_errors=True)
        if os.path.exists(DATA+'/core.json'): shutil.copytree(DATA,prev)
        try:
            part=trades(today); new=BD+'/new'; shutil.rmtree(new,ignore_errors=True); py=sys.executable
            for a in (['agg.py',ST+'/store',BD,str(today)],['link.py',BD+'/agg.pkl',BD+'/link.pkl'],['model.py',BD+'/link.pkl',BD+'/model.pkl'],['pack.py',BD+'/model.pkl',new]): run(py,'-W','ignore',os.path.join('collector',a[0]),*a[1:]); say(a[0],'끝')
            node('sig.mjs',new+'/data',ST); check(prev,new+'/data')
            if os.path.exists(prev+'/now.json'): shutil.copy(prev+'/now.json',new+'/data/now.json')
            shutil.rmtree(DATA,ignore_errors=True); shutil.copytree(new+'/data',DATA); stamp(); bad=0
        except Exception:
            traceback.print_exc(); bad=1; say('실거래 새로고침 실패. 어제 자료를 그대로 둔다')
            if not os.path.exists(DATA+'/core.json'): raise
    else: bad=0
    p=TMP+'/now_prev.json'; os.path.exists(DATA+'/now.json') and shutil.copy(DATA+'/now.json',p); live(today,p if os.path.exists(p) else '',bool(slot(was)[2]))
    again=part and not slot(was)[1]   # 일부 지역만 못 받았으면 이번 때에 한 번은 더 받게 둔다
    k=ver(kind,was,begin if kind=='full' and not bad and not again else '',bad); say('끝',kind); return k[1] if bad else 0
if __name__=='__main__':
    b=main(sys.argv[1] if len(sys.argv)>1 else 'now')
    if b: open(TMP+'/failed','w').write(str(b))   # 사이트는 올리되 실거래를 못 받았다. 이번 때에 몇 번째인지 적어, 두 번째부터 작업을 실패로 표시한다

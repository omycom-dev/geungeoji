"""실거래 원자료 보관함: 국토부 CSV → parquet(매매·전월세). 받은 기간은 통째로 새것으로 바꾼다(해제·등기 갱신 반영)."""
import csv,io,os,re,sys,glob,datetime as D
import numpy as np, pandas as pd
def split(a):
    t=a.split(); s,g=t[0],t[1]; k=2
    if len(t)>3 and g.endswith('시') and t[2].endswith('구'): g+=' '+t[2]; k=3
    return s+' '+g,' '.join(t[k:])
def num(s): return s.replace(',','').strip()
def read(path,kind):
    raw=open(path,'rb').read().decode('cp949','replace'); i=raw.find('"NO"'); 
    if i<0: raise ValueError('형식이 다름 '+path)
    R=list(csv.reader(io.StringIO(raw[i:]))); H=R[0]; R=[r for r in R[1:] if len(r)==len(H)]
    c={h:k for k,h in enumerate(H)}; sp={}
    def loc(a):
        v=sp.get(a)
        if v is None: v=sp[a]=split(a)
        return v
    L=[loc(r[c['시군구']]) for r in R]; col=lambda h:[r[c[h]] for r in R]
    d=dict(g=[x[0] for x in L],dong=[x[1] for x in L],jb=col('번지'),nm=[re.sub(r'\s+',' ',x).strip() for x in col('단지명')],area=np.array([float(x or 0) for x in col('전용면적(㎡)')],'float32'),
        day=np.array([np.datetime64(f"{a[:4]}-{a[4:6]}-{int(b):02d}") for a,b in zip(col('계약년월'),col('계약일'))],'datetime64[D]'),
        fl=np.array([int(x) if re.fullmatch(r'-?\d+',x) else 0 for x in col('층')],'int16'),by=np.array([int(x) if x.isdigit() else 0 for x in col('건축년도')],'int16'),road=col('도로명'))
    if kind=='1':
        d.update(p=np.array([int(num(x) or 0) for x in col('거래금액(만원)')],'int32'),x=[ '' if v in('-','') else v for v in col('해제사유발생일')],direct=np.array([v=='직거래' for v in col('거래유형')]),reg=['' if v in('-','') else v for v in col('등기일자')])
    else:
        d.update(p=np.array([int(num(x) or 0) for x in col('보증금(만원)')],'int32'),m=np.array([int(num(x) or 0) for x in col('월세금(만원)')],'int32'),kind=np.array([{'신규':1,'갱신':2}.get(v,0) for v in col('계약구분')],'int8'))
    return pd.DataFrame(d)
def tidy(df):
    for k in ('g','dong','jb','nm','road'): df[k]=df[k].astype('category')
    return df
def merge(old,new,a,b):
    """old에서 [a,b] 기간·같은 시도 행을 빼고 new를 넣는다"""
    if old is None: return new
    sd=set(x.split()[0] for x in new['g'].astype(str).unique()); day=old['day'].values.astype('datetime64[D]')
    m=(day>=np.datetime64(a))&(day<=np.datetime64(b))&old['g'].astype(str).str.split().str[0].isin(sd).values
    for k in ('g','dong','jb','nm','road'): old[k]=old[k].astype(str); new[k]=new[k].astype(str)
    return pd.concat([old[~m],new],ignore_index=True)
if __name__=='__main__':   # 처음 한 번: 내려받은 CSV 전부로 보관함을 만든다
    src,out=sys.argv[1],sys.argv[2]; os.makedirs(out,exist_ok=True)
    for kind,name in (('1','sale'),('2','rent')):
        F=sorted(glob.glob(f'{src}/??_{kind}_20??.csv'))+sorted(glob.glob(f'{src}/??_{kind}_20??[ab].csv'))
        if not F: continue
        df=pd.concat([read(f,kind) for f in F],ignore_index=True); print(name,len(df),df['day'].min(),df['day'].max()); tidy(df).to_parquet(f'{out}/{name}.parquet',compression='zstd',compression_level=12,index=False); print(os.path.getsize(f'{out}/{name}.parquet')//1024,'KB')

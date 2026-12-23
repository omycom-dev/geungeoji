"""청약홈 잔여세대(줍줍) 공고: 서울·경기·인천. 하루 한두 번, 목록 2쪽과 새 공고 상세만 읽는다."""
import re,html,json,subprocess,sys,time,os,datetime as d
UA="GeungeojiBot/1.0 (+https://omycom-dev.github.io/geungeoji/; daily, low volume)"; B="https://www.applyhome.co.kr/ai/aia/"
def get(u,tries=3):
    for k in range(tries):
        r=subprocess.run(["curl","-s","-m","60","-A",UA,"-w","\n%{http_code}",u],capture_output=True,text=True).stdout; t,_,s=r.rpartition("\n")
        if s=="200" and len(t)>2000: return t
        time.sleep(5+5*k)
    return None
tx=lambda s:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',s))).strip()
def listing(p):
    t=get(B+f"selectAPTRemndrLttotPblancListView.do?pageIndex={p}"); out=[]
    if not t: return None
    i=t.find('<tbody'); b=t[i:t.find('</tbody>',i)]
    for r in re.findall(r'<tr(.*?)</tr>',b,re.S):
        a=dict(re.findall(r'data-(\w+)="([^"]*)"',r)); c=[tx(x) for x in re.findall(r'<td[^>]*>(.*?)</td>',r,re.S)]
        if len(c)<7 or 'pbno' not in a: continue
        f=re.findall(r'\d{4}-\d\d-\d\d',c[5]); out.append(dict(no=a['pbno'],hm=a['hmno'],n=html.unescape(a.get('honm') or c[2]),sd=c[0],kind=c[1],ann=c[4],a=f[0] if f else '',b=f[-1] if f else '',win=c[6][:10]))
    return out
def detail(x):
    t=get(B+f"selectAPTRemndrLttotPblancDetailView.do?houseManageNo={x['hm']}&pblancNo={x['no']}")
    if not t: return None
    t=re.sub(r'<!--.*?-->|<script.*?</script>','',t,flags=re.S); o={}; m=re.search(r'공급위치.*?<td[^>]*>(.*?)</td>',t,re.S); o['loc']=tx(m.group(1)) if m else ''
    m=re.search(r'입주예정월\s*:?\s*(20\d\d\.\d\d)',tx(t)); o['mv']=m.group(1) if m else ''; U={}
    for tb in re.findall(r'<table.*?</table>',t,re.S):
        H=[tx(x) for x in re.findall(r'<th[^>]*>(.*?)</th>',tb,re.S)]
        for r in re.findall(r'<tr.*?</tr>',tb,re.S):
            c=[tx(x) for x in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>',r,re.S)]; k=next((i for i,v in enumerate(c) if re.fullmatch(r'\d{3}\.\d{2,5}\s?[A-Za-z0-9\-]*',v)),None)
            if k is None: continue
            u=U.setdefault(c[k],dict(ty=c[k],a=int(float(re.match(r'[\d.]+',c[k]).group())),n=0,p=0)); rest=c[k+1:]
            price=[int(v.replace(',','')) for v in rest if re.fullmatch(r'\d{1,3}(,\d{3})+',v)]; cnt=[int(v) for v in rest if re.fullmatch(r'\d{1,4}',v)]; mv=[v for v in rest if re.fullmatch(r'20\d\d\.\d\d',v)]
            if price: u['p']=max(price)
            if len(cnt)>=3 and '특별' in H: u['n']=max(u['n'],cnt[2]); u['sp']=max(u.get('sp',0),cnt[1])
            elif cnt and '세대' in ' '.join(H): u['n']=max(u['n'],cnt[0])
            if mv: o['mv']=mv[0]
    o['u']=list(U.values()); return o
def run(path):
    try: K={x['no']:x for x in json.load(open(path))['L']}
    except Exception: K={}
    L=[]; ok=True
    for p in (1,2,3):
        v=listing(p); time.sleep(2)
        if v is None: ok=False; break
        L+=v
    today=(d.datetime.now(d.timezone.utc)+d.timedelta(hours=9)).strftime('%Y-%m-%d')
    for x in L:
        if x['sd'] not in('서울','경기','인천') or x['b']<today: continue
        o=K.get(x['no'])
        if not o or not o.get('u'):
            y=detail(x); time.sleep(2)
            if y: x.update(y)
            K[x['no']]=x
        else: o.update(x)
    K={k:v for k,v in K.items() if v.get('b','')>=today}
    if ok or K: json.dump(dict(at=time.strftime('%Y-%m-%d %H:%M',time.gmtime(time.time()+32400)),ok=ok,L=list(K.values())),open(path+'.tmp','w'),ensure_ascii=False); os.replace(path+'.tmp',path)
    return ok,len(K)
if __name__=='__main__': print('줍줍',run(sys.argv[1]))

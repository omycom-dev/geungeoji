"""앱이 읽는 자료 파일(core.json, cx.txt, geo.json, t/NN.txt)로 묶는다. model.pkl → <사이트>/data"""
import pickle,re,math,json,os,sys,gzip
from collections import Counter,defaultdict
from shapely.geometry import shape,Polygon
from shapely.ops import unary_union
from link import jx,pr,norm
REG={'과천시','광명시','성남시 분당구','성남시 수정구','성남시 중원구','수원시 영통구','수원시 장안구','수원시 팔달구','안양시 동안구','용인시 수지구','의왕시','하남시'}; REG2={'화성시 동탄구','용인시 기흥구','구리시'}
def disp(n):
    n=n.replace('서울특별시','서울').replace('인천광역시','인천').replace('경기도 ',''); return re.sub(r'시 (\S+구)$',r' \1',n) if re.search(r'시 \S+구$',n) else n
def b36(n,w):
    n=max(0,int(round(n))); s=''
    while n: n,r=divmod(n,36); s='0123456789abcdefghijklmnopqrstuvwxyz'[r]+s
    return s.rjust(w,'0')
def geo(D,di,out):
    E=jx('emd.json.xz'); o=jx('ov.json.xz'); water=unary_union([Polygon(p[0],p[1:]).buffer(0) for p in o['water']]); code=defaultdict(list); G=[]
    for k,v in D.items():
        if k in di: code[v[1]].append(di[k])
    def ring(r):
        q=[];px=None
        for x,y in list(r.coords)[:-1]:
            a,b=pr(x,y); a=(round(a*100),round(b*100))
            if a!=px: q+=a; px=a
        return q
    for f in E:
        p=f['p']; g=shape(dict(type=f['t'],coordinates=f['c'])).buffer(0)
        if p['SGG_NM']=='옹진군' or p['EMD_KOR_NM'] in('서도면','삼산면','교동면'): continue
        g=g.simplify(0.0009 if p['SIDO_NM']!='서울특별시' else 0.00055).buffer(0).difference(water).buffer(0); P=[g] if g.geom_type=='Polygon' else sorted([x for x in getattr(g,'geoms',[]) if x.geom_type=='Polygon'],key=lambda z:-z.area); polys=[]
        for x in [x for x in P if x.area>4e-6][:6]:
            rr=[ring(x.exterior)]+[ring(i) for i in x.interiors if Polygon(i).area>6e-6]
            if len(rr[0])>=6: polys.append(rr)
        if polys: G.append([code.get(p['EMD_CD'],[-1])[0],polys])
    wp=[[ring(x.simplify(0.0006).exterior)] for x in ([water] if water.geom_type=='Polygon' else water.geoms) if x.area>2e-5]; json.dump(dict(w=wp,p=G),open(out+'/geo.json','w'),separators=(',',':'),ensure_ascii=False)
def alias(q):   # K-apt 에 적힌 단지 이름. 신고 이름과 다를 때만 싣는다. 매물 글과 사람들은 이 이름을 더 자주 쓴다(목동14단지, 잠실5단지)
    k=q['k']
    if not k or not k[4]: return ''
    a=re.sub(r'\s*(제?\s*\d*\s*관리(사무소)?|입주자대표회의|관리단|\(?(국민|공공|영구|50년)?임대\)?|\(?분양\)?|아파트)+\s*$','',re.sub(r'\s+',' ',k[4]).strip().replace(',','·'))
    return '' if len(a)<2 or norm(a)==norm(q['nm']) else a
def fee_span():   # 관리비 표가 언제부터 언제까지의 것인지
    try: import lzma; f=json.loads(lzma.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','geo','fee.json.xz')).read()); return [f['from'],f['to']]
    except FileNotFoundError: return None
def main(src,site):
    S,C,D,stn,edges,lines,meta=pickle.load(open(src,'rb')); OUT=site+'/data'; os.makedirs(OUT+'/t',exist_ok=True); gi={};G=[]
    for g in sorted({q['g'] for q in C},key=lambda g:S[g]['n']):
        n=S[g]['n']; t=n.replace('경기도 ',''); s=S[g]; gi[g]=len(G); G.append([disp(n),1 if n.startswith('서울') or t in REG else 2 if t in REG2 else 0,s['ix'],s['vol'],[x for m in s['m'] for x in m],s['j'],0 if n.startswith('서울') else 1 if n.startswith('경기') else 2])
    di={};DD=[];dk=lambda q:(q['g'],q['dong'].split(' ')[0])
    for q in C:
        if dk(q) not in di: di[dk(q)]=len(DD); DD.append([dk(q)[1],gi[q['g']]])
    cd=defaultdict(lambda:[0,0,0]); cg=defaultdict(lambda:[0,0,0])
    for q in C:
        w=1+sum(t['n12'] for t in q['t'])
        for c in (cd[di[dk(q)]],cg[gi[q['g']]]): c[0]+=q['p'][0]*w; c[1]+=q['p'][1]*w; c[2]+=w
    for i,d in enumerate(DD): c=cd[i]; d+=[round(c[0]/c[2]*100),round(c[1]/c[2]*100)]
    for i,g in enumerate(G): c=cg[i]; g+=[round(c[0]/c[2]*100),round(c[1]/c[2]*100)]
    geo(D,di,OUT); bl=Counter(q['k'][11] for q in C if q['k'] and q['k'][11]); B=['']+[b for b,_ in bl.most_common(400)]; bix={b:i for i,b in enumerate(B)}; AK=['초','공','테','마','백','병','도','수']
    C.sort(key=lambda q:(gi[q['g']],-sum(t['n12'] for t in q['t']),q['nm'],q['jb'])); rows=[];det=defaultdict(list)
    for q in C:
        k=q['k']; g=gi[q['g']]; ts=[t for t in q['t'] if t['est']] or q['t']
        f=[g,di[dk(q)],q['nm'].replace(',','·'),q['jb'],q['by'] or '',(k[7] if k and int(k[7]) else ''),round(q['p'][0]*100),round(q['p'][1]*100),q['geo']]+[f'{i}:{round(d*100)}' for i,d in q['st']]+[':'.join(str(min(999,round(q['am'][a]*100))) for a in AK)]
        f+=[int(float(k[12] or 0)) or '',{'개':1,'지':2,'중':3}.get(k[9],0),{'계':1,'혼':2,'복':3,'타':1}.get(k[10],0),bix.get(k[11],0),max(int(k[14] or 0),max((r[2] for t in q['t'] for r in t['rec']),default=0)) or '',k[13] or 0,1 if k[8]=='임대' else 2 if k[8]=='혼합' else 0] if k else ['',0,0,0,'',0,0]
        f+=[q['x'] or '',q['xh'] or '',{'A':'','U':''}.get(q['cls'],q['cls'])]; T=[]
        for t in ts:
            fr=round(math.exp(t['fair'])*t['a']) if t.get('fair') is not None and math.isfinite(t['fair']) else ''; w=t['w']
            T.append(':'.join(str(v) if v else '' for v in [t['a'],t['est'],t['disp'],t['src'],t['n12'],t['n3'],t['nd'],t['pk'],t['pym'],t['je'],t['nj'],t['nr'],fr]+(list(w[:3]) if w else ['','',''])).rstrip(':'))
        rows.append(','.join(map(str,f))+','+(','.join([' '.join(T),':'.join(map(str,q['fee'])) if q.get('fee') else '',alias(q)])).rstrip(',')); hs=lambda h:b36(h[0]/1,3)+b36(h[1],2)+''.join(b36(min(35,x),1) for x in h[2]) if h else ''
        det[g].append('/'.join('|'.join([' '.join(b36(a,2)+b36(b,4)+b36(c,2)+str(d) for a,b,c,d in t['rec']),'.'.join(b36(x,1) if x else '' for x in t['q']),hs(t['h']),' '.join(b36(a,2)+b36(b,4)+b36(c,2) for a,b,c in t['jr'])]) for t in ts))
    open(OUT+'/cx.txt','w').write('\n'.join(rows)); F=['\n'.join(det[g]) for g in range(len(G))]
    for f in os.listdir(OUT+'/t'): os.unlink(OUT+'/t/'+f)
    for i in range(0,len(F),3): open(f'{OUT}/t/{i//3:02d}.txt','w').write('\n\n'.join(F[i:i+3]))
    ST=[[s['n'],round(s['p'][0]*100),round(s['p'][1]*100),sorted(lines.index(l) for l in s['l'])] for s in stn]
    core=dict(v=meta['date'],m0=meta['ym0'],last=meta['last'],F=[float(x) for x in meta['F']],bt=meta['bt'],rows=meta['rows'],g=G,d=DD,st=ST,ln=lines,e=[[a,b,lines.index(l),t] for a,b,l,t in edges],b=B); core.update(fee=fee_span()); json.dump(core,open(OUT+'/core.json','w'),separators=(',',':'),ensure_ascii=False)
    for f in ('core.json','cx.txt','geo.json'): z=open(f'{OUT}/{f}','rb').read(); print(f,len(z)//1024,'KB gz',len(gzip.compress(z))//1024)
    z='\n\n'.join(F).encode(); print('t',len(z)//1024,'KB gz',len(gzip.compress(z))//1024,'시군구',len(G),'단지',len(rows))
if __name__=='__main__': main(sys.argv[1],sys.argv[2])

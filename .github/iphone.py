# 아이폰 시뮬레이터의 사파리로 공개 주소를 열어 사람처럼 눌러 보고 화면을 찍는다
import subprocess as sp, json, time, os, urllib.request, urllib.error, base64, re, sys
O='shots'; os.makedirs(O,exist_ok=True); log=open(O+'/log.txt','w'); U='https://omycom-dev.github.io/geungeoji/'
def say(*a): s=' '.join(str(x) for x in a); print(time.strftime('%T'),s,flush=True); log.write(time.strftime('%T ')+s+'\n'); log.flush()
def sh(c,t=240):
    try: r=sp.run(c,shell=True,capture_output=True,timeout=t); return (r.stdout+r.stderr).decode('utf8','replace').strip()
    except sp.TimeoutExpired: return '(시간 넘김)'
D=json.loads(sp.run('xcrun simctl list devices available -j',shell=True,capture_output=True).stdout)['devices']; L=[(k.split('.')[-1],d['name'],d['udid']) for k,v in D.items() if 'iOS' in k for d in v if d['name'].startswith('iPhone')]
say('있는 아이폰',sorted(set((a,b) for a,b,_ in L))[:40]); P=[x for x in L if re.fullmatch(r'iPhone \d+',x[1])] or L; os_,name,ud=sorted(P,key=lambda x:[int(n) for n in re.findall(r'\d+',x[0])]+[int((re.findall(r'\d+',x[1]) or [0])[0])])[-1]; say('고른 것',os_,name)
say('켜기',sh(f'xcrun simctl boot {ud}; xcrun simctl bootstatus {ud} -b | tail -2',400)[-200:]); sh(f'xcrun simctl spawn {ud} defaults write -g AppleLocale ko_KR')
def snap(n): f=f'{O}/{n}.png'; sh(f'xcrun simctl io {ud} screenshot {f}',60); say('화면',f,os.path.getsize(f) if os.path.exists(f) else 0)
sh(f'xcrun simctl openurl {ud} {U}'); time.sleep(25); snap('00-소개쪽')
# 웹드라이버로 사파리를 눌러 본다
W='http://127.0.0.1:4723'; sh('sudo safaridriver --enable'); dr=sp.Popen('safaridriver -p 4723',shell=True); time.sleep(3); sid=None
def rq(m,p,b=None,t=120):
    r=urllib.request.Request(W+p,data=json.dumps(b or {}).encode() if m=='POST' else None,method=m,headers={'Content-Type':'application/json'})
    try: return json.loads(urllib.request.urlopen(r,timeout=t).read() or b'{}').get('value')
    except urllib.error.HTTPError as e: raise RuntimeError(e.read().decode('utf8','replace')[:400])
for k in range(3):
    try:
        v=rq('POST','/session',{'capabilities':{'alwaysMatch':{'browserName':'safari','platformName':'iOS','safari:useSimulator':True,'safari:deviceUDID':ud}}},400); sid=v['sessionId']; say('사파리',v['capabilities'].get('browserVersion'),v['capabilities'].get('platformVersion') or v['capabilities'].get('safari:platformVersion')); break
    except Exception as e: say('연결 못 함',repr(e)[:500]); time.sleep(8)
if not sid:
    for h in ('app/','app/#map','app/#trip','app/#vadd'): sh(f"xcrun simctl openurl {ud} '{U}{h}'"); time.sleep(20); snap('x-'+re.sub(r'\W+','',h))
    dr.terminate(); sys.exit(0)
S=f'/session/{sid}'; n=[0]
def go(u): rq('POST',S+'/url',{'url':u})
def js(c,*a): return rq('POST',S+'/execute/sync',{'script':c,'args':list(a)})
def wait(c,t=60,gap=.5):
    a=time.time(); r=None
    while time.time()-a<t:
        try: r=js('return '+c)
        except Exception as e: r=None
        if r: return r
        time.sleep(gap)
    say('기다려도 안 됨:',c[:90]); return r
def pic(nm): n[0]+=1; f=f'{O}/{n[0]:02d}-{nm}.png'; open(f,'wb').write(base64.b64decode(rq('GET',S+'/screenshot'))); say('화면',f,os.path.getsize(f),'오류',js('return (window.__e||[]).slice(-3)'))
R=[]
def ok(t,c,x=''): R.append((bool(c),t)); say('됨' if c else '안 됨 !!',t,('→ '+str(x)[:300]) if x!='' else '')
ERR="window.__e=window.__e||[];if(!window.__h){window.__h=1;addEventListener('error',e=>__e.push(String(e.message).slice(0,160)));addEventListener('unhandledrejection',e=>__e.push('약속 '+String(e.reason&&e.reason.message||e.reason).slice(0,160)))}"
Q="document.querySelector('.page:last-child %s')"
def press(s,t=20): v=wait(f"!!({s})",t); js(ERR+f"const e={s};e&&e.click();return !!e"); return v
def settle(t=60): wait("(()=>{const R=window.__relief;return !R||(R.shown&&!R.arr&&!R.fly&&!R.busy&&!R.jobs.length&&!R.q.length)})()",t); time.sleep(1.5)
def part(f):
    say('——',f.__doc__)
    try: f()
    except Exception as e: ok(f.__doc__+': 중간에 멈췄다',False,repr(e)[:300]); pic('멈춤')
def first():
    '처음 열기'
    a=time.time(); go(U+'app/'); ok('소개가 뜬다',wait("!!document.querySelector('.hello.on')",70),f'{time.time()-a:.1f}초'); js(ERR); time.sleep(2); pic('소개'); say('기기',js("const g=document.createElement('canvas').getContext('webgl2');return {ua:navigator.userAgent,w:innerWidth,h:innerHeight,dpr:devicePixelRatio,gl2:!!g,max:g&&g.getParameter(g.MAX_TEXTURE_SIZE),clip:CSS.supports('overflow','clip'),has:CSS.supports('selector(:has(a))'),subgrid:CSS.supports('grid-template-columns','subgrid'),sw:'serviceWorker' in navigator}"))
    press("document.querySelector('.hello #h2')"); settle(); pic('급매'); ok('급매 목록이 있다',js("return document.querySelectorAll('#nl .nr').length")>3,js("return document.querySelector('#nl .nr').innerText.replace(/\\s+/g,' ')")); ok('도시를 그렸다',js("return document.querySelector('#stage').classList.contains('on')"),js("const R=window.__relief;return R&&{fno:R.fno,gt:Math.round(R.gt||0),low:!!R.low,still:!!R.still,ql:R.ql||1}")); ok('옆으로 안 넘친다',js("const t=document.querySelector('#t-today');return t.scrollWidth<=t.clientWidth+1"))
def add():
    '집 보러'
    press("document.querySelector('#dock [data-to=trip]')"); time.sleep(1.2); pic('집보러'); js("location.hash='vadd'"); wait("!!"+Q%'#tx'); time.sleep(.8); js("const t="+Q%'#tx'+";t.value='래미안 옥수 리버젠 매매 24억 5,000\\n전용 84㎡ 12/20층 남향\\n급매, 옥수역 도보 7분';t.dispatchEvent(new Event('input',{bubbles:true}))"); press(Q%'#rd'); f=wait("(()=>{const e=document.querySelector('.page:last-child');return e.querySelector('#fm')&&{n:e.querySelector('#chg .t').innerText,p:e.querySelector('#p').value,f:e.querySelector('#f').value}})()",15); time.sleep(1); pic('읽은값'); ok('글을 읽었다',f and f['p']=='24.5' and f['f']=='12',f)
    press(Q%'#ok'); v=wait("location.hash.startsWith('#v-')&&!!"+Q%'#ld .vdc'+"&&location.hash.slice(3)",30); time.sleep(1.5); pic('따진값'); ok('값을 따졌다',v,js("return "+Q%'#ld'+".innerText.replace(/\\s+/g,' ')")); global ID; ID=v
def sun():
    '해와 방향'
    js(f"location.hash='vsun-{ID}'"); time.sleep(2); settle(90); wait("!!"+Q%'#go'+"||!!"+Q%'#rs',30); pic('창고르기'); press(Q%'#go',5); wait("!!"+Q%'#rs h2',40); settle(60); pic('해'); ok('해가 드는 시간을 셈했다',js("return !!"+Q%'#rs h2'),js("return "+Q%'#rs'+"?.innerText.replace(/\\s+/g,' ')"))
def eye():
    '카메라와 소리 화면'
    js(f"location.hash='vcam-{ID}'"); time.sleep(3); pic('카메라'); js("window.onBack()"); time.sleep(1); js(f"location.hash='vsnd-{ID}'"); time.sleep(2); pic('소리'); js("window.onBack()"); time.sleep(1); js(f"location.hash='vwalk-{ID}'"); time.sleep(2); pic('걷기'); js("window.onBack()"); time.sleep(1); js(f"location.hash='veye-{ID}'"); time.sleep(2); pic('눈'); js("window.onBack()"); time.sleep(1)
def rest():
    '나머지 화면'
    js(f"location.hash='v-{ID}'"); time.sleep(1.5); js("[...document.querySelectorAll('.page:last-child #st button')][2]?.click()"); time.sleep(1.5); pic('한장'); js("location.hash='map'"); time.sleep(2); settle(60); pic('지도'); js("location.hash='mine'"); time.sleep(1.5); pic('내집'); js("location.hash='tools'"); time.sleep(1.5); pic('도구함'); js("location.hash='today'"); time.sleep(2); js("document.querySelectorAll('#nl .nr')[1].click()"); time.sleep(2); settle(60); pic('매물')
def again():
    '다시 열기'
    go(U+'app/'); a=time.time(); ok('다시 열면 소개 없이 뜬다',wait("!document.querySelector('#boot')&&document.querySelectorAll('#nl .nr').length>3&&!document.querySelector('.hello')",60),f'{time.time()-a:.1f}초'); ok('넣은 집이 남아 있다',js("return JSON.parse(localStorage.getItem('geungeoji.v1')).vis.length")==1)
ID=''
for f in (first,add,sun,eye,rest,again): part(f)
say('화면 오류',js('return window.__e||[]')); bad=[t for c,t in R if not c]; say('아이폰 시험: 됨',len(R)-len(bad),'안 됨',len(bad),bad or '')
try: rq('DELETE',S)
except Exception: pass
dr.terminate(); log.close()

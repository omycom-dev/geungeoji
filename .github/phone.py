# 가상 휴대폰(안드로이드)에 공개된 설치 파일을 깔고 사람처럼 눌러 보며 화면을 찍는다
import subprocess as sp, time, re, json, sys, os, urllib.request
O='shots'; os.makedirs(O,exist_ok=True); PK='kr.geungeoji.app'; log=open(O+'/log.txt','w')
def say(*a): s=' '.join(str(x) for x in a); print(time.strftime('%T'),s,flush=True); log.write(time.strftime('%T ')+s+'\n'); log.flush()
def adb(c,t=90,raw=False):
    try: r=sp.run('adb '+c,shell=True,capture_output=True,timeout=t)
    except sp.TimeoutExpired: return b'' if raw else '(시간 넘김)'
    return r.stdout if raw else (r.stdout+r.stderr).decode('utf8','replace').strip()
def sh(c,t=90):
    try: r=sp.run(['adb','shell',c],capture_output=True,timeout=t)
    except sp.TimeoutExpired: return '(시간 넘김)'
    return (r.stdout+r.stderr).decode('utf8','replace').strip()
n=[0]
def alive():
    if 'device' in adb('get-state',20).split(): return True
    say('가상 휴대폰이 꺼졌다'); print(open('/tmp/emu.log').read()[-1500:]); log.close(); sys.exit(0)
def shot(name):
    alive(); n[0]+=1; b=adb('exec-out screencap -p',60,True); f=f'{O}/{n[0]:02d}-{name}.png'; open(f,'wb').write(b); say('화면',f,len(b))
def tree():
    for _ in range(4):
        r=sh('uiautomator dump /sdcard/u.xml >/dev/null 2>&1; cat /sdcard/u.xml',60)
        if '<node' in r: break
        time.sleep(1)
    return [(m[1] or m[2],tuple(map(int,m[3:7]))) if False else (m.group(1) or m.group(2),tuple(map(int,m.group(3,4,5,6)))) for m in re.finditer(r'text="([^"]*)"[^>]*?content-desc="([^"]*)"[^>]*?bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"',r) if (m.group(1) or m.group(2))]
def tap(t,exact=False,last=False):
    L=[b for s,b in tree() if (s==t if exact else t in s) and b[2]>b[0] and b[3]>b[1]]
    if not L: say('없음:',t); return False
    b=L[-1 if last else 0]; sh(f'input tap {(b[0]+b[2])//2} {(b[1]+b[3])//2}'); say('누름:',t,b); return True
# 앱 안의 화면에 물어보기: 시험용 안드로이드에서는 WebView 를 들여다볼 수 있다
def web(js,t=20):
    import websocket
    pid=sh(f'pidof {PK}').split()[0]; adb(f'forward tcp:9222 localabstract:webview_devtools_remote_{pid}')
    L=json.load(urllib.request.urlopen('http://127.0.0.1:9222/json',timeout=10)); u=[x for x in L if x['type']=='page'][0]['webSocketDebuggerUrl']
    w=websocket.create_connection(u,timeout=t,suppress_origin=True); w.send(json.dumps({'id':1,'method':'Runtime.evaluate','params':{'expression':js,'awaitPromise':True,'returnByValue':True}}))
    while True:
        m=json.loads(w.recv())
        if m.get('id')==1: w.close(); r=m['result']; return r.get('exceptionDetails',{}).get('text') or r['result'].get('value')
def ask(js,name=''):
    try: r=web(js)
    except Exception as e: r='못 물어봄 '+repr(e)[:160]
    say(name or js[:60],'→',json.dumps(r,ensure_ascii=False)[:1200]); return r
# 앱이 꺼졌으면 왜 꺼졌는지 안드로이드가 적어 둔 까닭을 본다
def why(t=''):
    say('살아 있나',t,sh(f'pidof {PK}') or '꺼짐'); say('꺼진 까닭','\n'.join(l.strip()[:300] for l in sh(f'dumpsys activity exit-info {PK}',60).splitlines() if re.search(r'timestamp|reason|description|importance|pss|rss|status',l))[:3000])
    say('멈춘 기록',adb('logcat -b crash -d -v brief',60)[-3500:]); say('메모리 정리','\n'.join([l for l in adb('logcat -d -v time',60).splitlines() if re.search(r'lowmemorykiller|am_kill|am_proc_died|has died|Killing|Fatal signal|ANR in|Input dispatching|Reason: |No response to|Force finishing|Force removing',l)][-14:])[:3000]); say('남은 메모리',sh('grep -E "MemTotal|MemFree|MemAvailable|SwapFree" /proc/meminfo').replace('\n',' '))
def start(): r=sh(f'am start -W -n {PK}/.MainActivity',120); say('켜기',' '.join(re.findall(r'(?:Status|TotalTime|WaitTime): \S+',r)) or r[:200])
S="""(()=>{const t=[...document.querySelectorAll('.page')].pop()||[...document.querySelectorAll('.tab')].find(x=>!x.hidden);const c=document.querySelector('#stage');return {w:innerWidth,h:innerHeight,dpr:devicePixelRatio,hash:location.hash,boot:!!document.querySelector('#boot'),wide:t&&t.scrollWidth>t.clientWidth+1,ua:navigator.userAgent.replace(/.*Chrome/,'Chrome'),stamp:document.querySelector('#frs')?.textContent,h1:document.querySelector('#hl')?.innerText.replace(/\\n/g,' '),card:(document.querySelector('.flag')?.innerText||'').replace(/\\n/g,' ')+' // '+(document.querySelector('#nl .nr')?.innerText||'').replace(/\\n/g,' | '),gl:!!c&&c.width,ver:window.GG&&GG.ver&&String(GG.ver())}})()"""
say('안드로이드',sh('getprop ro.build.version.release'),sh('wm size'),sh('wm density'),'WebView',re.findall(r'Current WebView package[^\n]*',sh('dumpsys webviewupdate'))[:1])
adb('root'); time.sleep(4); adb('wait-for-device')
def ready(t=60):
    a=time.time()
    while time.time()-a<t:
        try:
            if web("!document.querySelector('#boot')&&document.querySelectorAll('#nl .nr').length>0",8): break
        except Exception: pass
        time.sleep(1)
    say('첫 화면까지',round(time.time()-a,1),'초')
    try: web("document.querySelector('.hello #h2')?.click()")   # 처음 켜면 소개가 덮고 있다
    except Exception as e: say('소개를 못 닫음',repr(e)[:100])
    time.sleep(6)
def base():
    # 1) 휴대폰 브라우저로 공개 주소를 열어 내려받기
    if 'site' in sys.argv:
        sh("echo 'chrome --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line; am set-debug-app --persistent com.android.chrome")
        sh('am start -a android.intent.action.VIEW -d https://omycom-dev.github.io/geungeoji/ com.android.chrome'); time.sleep(20); shot('site'); say([s for s,_ in tree()][:40]);
        [tap(x) for x in ('No thanks','No, thanks') if any(x==s for s,_ in tree())]; time.sleep(2); shot('site-1')
        if tap('내려받기') or tap('다운로드') or tap('받기'): time.sleep(6); shot('site-down'); say([s for s,_ in tree()][:30]); [tap(x) for x in ('Download anyway','Continue','Allow') if any(x in s for s,_ in tree())]; time.sleep(15); shot('site-down2'); say(sh('ls -la /sdcard/Download; sha256sum /sdcard/Download/*.apk'))
        sh('am start -a android.intent.action.VIEW -d https://omycom-dev.github.io/geungeoji/app/ com.android.chrome'); time.sleep(22); shot('webapp'); time.sleep(20); shot('webapp2')
        try:
            import websocket; adb('forward tcp:9223 localabstract:chrome_devtools_remote'); L=json.load(urllib.request.urlopen('http://127.0.0.1:9223/json',timeout=10)); u=[x for x in L if x['type']=='page' and '/app/' in x['url']][0]['webSocketDebuggerUrl']; w=websocket.create_connection(u,timeout=30,suppress_origin=True)
            w.send(json.dumps({'id':1,'method':'Runtime.evaluate','params':{'returnByValue':True,'expression':"(()=>{const c=document.querySelector('#stage'),R=window.__relief;if(!R)return {no:1,hidden:c.hidden};const g=R.gl,x=g.getExtension('WEBGL_debug_renderer_info'),t=document.createElement('canvas');t.width=t.height=8;const k=t.getContext('2d');R.draw();k.drawImage(c,0,0,8,8);const d=k.getImageData(0,0,8,8).data;let s=[0,0,0];for(let i=0;i<256;i+=4)for(let j=0;j<3;j++)s[j]+=d[i+j]/64;return {on:c.className,tick:R.tick,lost:!!R.lost,still:!!R.still,q:R.ql,size:[c.width,c.height],err:g.getError(),gpu:x&&g.getParameter(x.UNMASKED_RENDERER_WEBGL),avg:s.map(Math.round),now:Math.round(performance.now())}})()"}}))
            while True:
                m=json.loads(w.recv())
                if m.get('id')==1: say('브라우저의 도시',json.dumps(m['result'],ensure_ascii=False)[:600]); break
            w.close()
        except Exception as e: say('브라우저에 못 물어봄',repr(e)[:200])
        sh('am force-stop com.android.chrome')
    # 2) 설치하고 첫 화면
    say('설치 파일',sp.run('sha256sum site/geungeoji.apk; ls -l site/geungeoji.apk',shell=True,capture_output=True,text=True).stdout.strip()); say('설치',adb('install -r site/geungeoji.apk',200)); sh('logcat -c'); start(); time.sleep(3); shot('3s')
    ready(); shot('first'); ask(S,'첫 화면')
    alive(); W,H=map(int,re.findall(r'(\d+)x(\d+)',sh('wm size'))[-1])
    sh(f'input swipe {W*4//5} {H*17//100} {W//6} {H*17//100} 400'); time.sleep(6); shot('next-home'); ask(S,'다음 집')
    sh(f'input swipe {W//2} {H*72//100} {W//2} {H*22//100} 420'); time.sleep(2); shot('scroll'); sh(f'pidof {PK}') or why('밀고 나서'); sh(f'input swipe {W//2} {H*30//100} {W//2} {H*92//100} 300'); time.sleep(2)
    ask("document.querySelectorAll('#nl .nr')[1].click()",'급매 한 줄 열기'); time.sleep(3); shot('item'); sh(f'input swipe {W//2} {H*78//100} {W//2} {H*20//100} 420'); time.sleep(2); shot('item2'); sh('input keyevent 4'); time.sleep(2); ask('location.hash','뒤로')
    for k,nm in (('지도','map'),('찾기','find'),('내 집','mine'),('도구함','tools')):
        if not tap(k,True,True): ask(f"[...document.querySelectorAll('#dock button')].find(b=>b.innerText.includes('{k}')).click()",'눌러 줌 '+k)
        time.sleep(7 if nm=='map' else 3); shot(nm)
    # 3) 단지 화면(거래 파일을 그때 받는다), 알림 화면
    ask("[...document.querySelectorAll('#dock button')][0].click()",'급매로'); time.sleep(2); ask("location.hash='alerts'",'알림 화면'); time.sleep(3); shot('alarm'); sh('input keyevent 4'); time.sleep(1)
    # 4) 스스로 새로 받기와 알림
    say('자료 폴더',sh(f'ls -la /data/data/{PK}/files/gg /data/data/{PK}/files 2>&1 | head -30')); sh(f'pm grant {PK} android.permission.POST_NOTIFICATIONS')
    sh('input keyevent 3'); time.sleep(3)  # 자료 받는 일은 앱을 나갈 때 걸린다
    J=sh(f'dumpsys jobscheduler {PK} | grep -E "JOB #|Run on|Minimum latency|PERIODIC|Periodic" | head -12'); say('예약된 일',J); ids=set(re.findall(r'JOB #u0a\d+/(\d+)',J)) or {'7'}
    for i in ids: say('일 시키기',i,sh(f'cmd jobscheduler run -f {PK} {i}'))
    time.sleep(25); say('새로 받은 뒤',sh(f'ls -la /data/data/{PK}/files/gg 2>&1 | head -30')); say('알림',sh(f'dumpsys notification --noredact | grep -A3 -E "pkg={PK}" | grep -E "tickerText|title|text" | head; dumpsys notification --noredact | grep -E "android.title|android.text" | head -12'))
    # 5) 비행기 모드로 켜기
    sh('cmd connectivity airplane-mode enable'); sh(f'am force-stop {PK}'); time.sleep(2); start(); ready(); shot('offline'); ask(S,'비행기 모드'); sh('cmd connectivity airplane-mode disable'); time.sleep(8)
    # 6) 작은 화면, 큰 글자
    sh('wm size 720x1600; wm density 320; settings put system font_scale 1.3'); sh(f'am force-stop {PK}'); time.sleep(3); start(); ready(); shot('small'); ask(S,'작은 화면 큰 글자'); sh('settings put system font_scale 1.0; wm size reset; wm density reset')
    # 7) 바탕화면 위젯: 시험용으로 직접 붙인다
    say('위젯',sh(f'dumpsys appwidget | grep -A6 -i geungeoji | head -14'))
    say('오류',adb('logcat -d -v brief',60) and '\n'.join([l for l in adb('logcat -d -v brief',60).splitlines() if re.search(r'geungeoji|CONSOLE|FATAL|AndroidRuntime|Render process|ANR in',l) and not re.search(r'ActivityTaskManager|PackageManager|dex2oat|ActivityManager: Start|nativeloader|InputDispatcher',l)][-60:]))
    sh(f'dumpsys meminfo {PK} > /sdcard/m.txt'); say('메모리',sh('grep -E "TOTAL PSS|TOTAL RSS" /sdcard/m.txt')); 

def drawer(W,H):
    sh('input keyevent 3'); time.sleep(3); sh(f'input swipe {W//2} {H*88//100} {W//2} {H*25//100} 300'); time.sleep(4); shot('drawer'); say('앱 아이콘 자리',[b for x,b in tree() if x=='근거지'][:3])

def more():
    say('설치',adb('install -r site/geungeoji.apk',200)); adb('install -r -g .github/host.apk',100); sh('logcat -c'); start(); ready(); ask(S,'첫 화면')
    sz=sh('wm size'); W,H=map(int,re.findall(r'(\d+)x(\d+)',sz)[-1])
    # 알림 켜기: 앱 안 단추 → 시스템 물음 → 허용
    ask("location.hash='alerts'",'알림 화면'); time.sleep(4); shot('alerts'); ask("[...document.querySelectorAll('.page:last-child .tog')].map(e=>e.innerText.slice(0,20)+'|'+(e.getAttribute('aria-checked')||e.getAttribute('aria-pressed')||e.querySelector('[aria-checked]')?.getAttribute('aria-checked')))",'단추들')
    if not tap('휴대폰 알림 받기'): ask("[...document.querySelectorAll('.page:last-child .tog')].find(e=>e.innerText.includes('휴대폰')).click()",'켜기')
    time.sleep(4); shot('ask-permission'); say([x for x,_ in tree()][:12]); tap('Allow',True) or tap('허용',True); time.sleep(3); shot('allowed'); ask('GG.canNotify()','알림 허용'); sh('input keyevent 4'); time.sleep(1)
    # 지난번에 못 본 집이 있는 것처럼 기억을 고쳐 두고 새로고침 일을 시킨다
    sh('input keyevent 3'); time.sleep(3); D=f'/data/data/{PK}/shared_prefs/fresh.xml'; x=sh('cat '+D); say('기억 파일',len(x),x[:200].replace('\n',' '))
    import html,xml.etree.ElementTree as E
    try:
        t=E.fromstring(x); m={e.get('name'):e for e in t}; J=json.loads(m['memo'].text); cfg=json.loads(m['cfg'].text) if 'cfg' in m else {}; say('조건',json.dumps(cfg,ensure_ascii=False)[:300]); import zipfile; F=sh(f'cat /data/data/{PK}/files/gg/$(cat /data/data/{PK}/files/gg/cur)/now.json 2>/dev/null'); now=json.loads(F if F.startswith('{') else zipfile.ZipFile('site/geungeoji.apk').read('assets/www/data/now.json')); big=[o for o in now['top'] if o['a']>=40 and 1-o['p']/o['b']>=.2]
        for o in big[:5]: J['ids'].pop(o['i'],None)
        for o in big[5:7]: J['ids'][o['i']]=int(o['p']*1.25)
        m['memo'].text=json.dumps(J); open('/tmp/f.xml','wb').write(E.tostring(t,encoding='utf-8',xml_declaration=True)); sh(f'kill -9 $(pidof {PK})'); time.sleep(2); own=sh('stat -c %u:%g '+D); adb('push /tmp/f.xml /data/local/tmp/f.xml'); say('고침',sh(f'cat /data/local/tmp/f.xml > {D}; chown {own} {D}; pidof {PK}'))
    except Exception as e: say('기억을 못 고침',repr(e)[:300])
    sh('logcat -c'); say('일 시키기',sh(f'cmd jobscheduler run -f {PK} 72')); t0=time.time(); got=''
    while time.time()-t0<100 and not got: time.sleep(4); got=sh('dumpsys notification --noredact | grep -A60 "pkg='+PK+'" | grep -E "android.title|android.text|bigText" | head -8')
    say('알림',round(time.time()-t0),'초',got); pid=sh('pidof '+PK); say('다시 뜬 앱',pid); say(sh(f"logcat -d --pid={pid.split()[0] if pid else 0} | tail -25")[:2500]); say(sh('logcat -d | grep -E "NotificationService|JobScheduler.*geungeoji|geungeoji.*(job|Job)" | tail -8')[:1500])
    try: t=E.fromstring(sh('cat '+D)); J2=json.loads([e for e in t if e.get('name')=='memo'][0].text); say('기억에 다시 들어온 것',sum(1 for o in big[:5] if o['i'] in J2['ids']),'/ 5')
    except Exception as e: say('기억 확인 실패',repr(e)[:200])
    say('주소 풀이',sh('ping -c 1 -W 3 omycom-dev.github.io; ping6 -c 1 -W 3 omycom-dev.github.io')[:400]); sh('cmd statusbar expand-notifications'); time.sleep(4); shot('notification')
    tap('새로 나온 급매'); time.sleep(3); shot('notification-tap')
    if any('새로 나온 급매' in x for x,_ in tree()): tap('새로 나온 급매'); time.sleep(2)
    ready(70); ask('location.hash','알림으로 연 곳'); shot('from-notification')
    sh('cmd statusbar collapse')
    if 'note' in sys.argv: drawer(W,H); return
    # 문자로 받은 매물 글을 앱으로 보내기
    sh("am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '과천 래미안슈르 전용 84 중층 21억 5천 급매 남향' -n "+PK+"/.MainActivity"); time.sleep(7); shot('share-text'); ask("document.querySelector('.page:last-child')?.innerText.slice(0,300)",'보낸 글'); 
    # 위젯
    sh('cmd uimode night yes'); say('위젯 허락',sh('appwidget grantbind --package kr.test.host --user 0')); sh('am start -W -n kr.test.host/.A'); time.sleep(9); shot('widget'); sh('cmd uimode night no'); time.sleep(5); shot('widget-day'); sh('cmd uimode night yes'); say('위젯',sh('logcat -d -s HOST | tail -5'))
    drawer(W,H)
    # 가로로 눕히기
    sh('settings put system accelerometer_rotation 0; settings put system user_rotation 1'); start(); time.sleep(8); shot('landscape'); ask(S,'가로'); sh('settings put system user_rotation 0'); time.sleep(3)
    # 밝은 화면
    sh('cmd uimode night no'); time.sleep(3); shot('home-day'); sh('am force-stop '+PK); start(); ready(); ask("(async()=>{const s=await import('./js/store.js'),n=await import('./js/nav.js');s.S.look='dark';s.save();n.nav.theme();return document.documentElement.dataset.look})()",'어둡게'); time.sleep(2); shot('dark'); ask("location.hash='prefs'"); time.sleep(3); shot('dark-prefs')
    say('오류','\n'.join([l for l in adb('logcat -d -v brief',60).splitlines() if re.search(r'FATAL|AndroidRuntime.*(Exception|Error)|ANR in|Render process|chromium.*(ERROR:CONSOLE|Uncaught)',l)][-30:]))

def glt():
    # 이 휴대폰 브라우저가 3D 그림을 화면에 보여 줄 수 있는지: 한 가지 초록으로만 칠한 작은 그림들을 띄워 본다
    import websocket; sp.run('pip install -q pillow',shell=True)
    sh("echo 'chrome --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line; am set-debug-app --persistent com.android.chrome"); sh('am start -a android.intent.action.VIEW -d https://omycom-dev.github.io/geungeoji/app/ com.android.chrome'); time.sleep(25); [tap(x) for x in ('No thanks','No, thanks') if any(x==s for s,_ in tree())]
    try:
        adb('forward tcp:9223 localabstract:chrome_devtools_remote'); L=json.load(urllib.request.urlopen('http://127.0.0.1:9223/json',timeout=10)); w=websocket.create_connection([x for x in L if x['type']=='page' and '/app/' in x['url']][0]['webSocketDebuggerUrl'],timeout=40,suppress_origin=True)
        def ev(i,js):
            w.send(json.dumps({'id':i,'method':'Runtime.evaluate','params':{'returnByValue':True,'awaitPromise':True,'expression':js}}))
            while True:
                m=json.loads(w.recv())
                if m.get('id')==i: return m['result'].get('result',{}).get('value',m['result'])
        r=ev(1,"""(()=>{const b=document.createElement('div');b.id='glt';b.style.cssText='position:fixed;inset:0;z-index:99999;background:#fff';document.body.append(b);const T=[['2d'],['webgl2',{antialias:true,alpha:false}],['webgl2',{antialias:false,alpha:false}],['webgl2',{antialias:true,alpha:true}],['webgl2',{antialias:false,alpha:true,preserveDrawingBuffer:true}],['webgl',{}],['webgl2',{antialias:false,alpha:false,desynchronized:true}]];return T.map(([k,o],i)=>{const c=document.createElement('canvas');c.width=240;c.height=140;c.style.cssText=`position:absolute;left:${20+(i%3)*125}px;top:${60+Math.floor(i/3)*100}px;width:110px;height:70px`;b.append(c);const g=c.getContext(k,o);if(!g)return k+' 없음';const f=()=>{if(k=='2d'){g.fillStyle='#00c040';g.fillRect(0,0,240,140);}else{g.clearColor(0,.75,.25,1);g.clear(16384);}if(document.querySelector('#glt'))requestAnimationFrame(f);};f();const q=c.getBoundingClientRect(),t=document.createElement('canvas');t.width=t.height=1;const x=t.getContext('2d');x.drawImage(c,0,0,1,1);return {k,o:JSON.stringify(o||{}),x:(q.x+q.width/2)*devicePixelRatio,y:(q.y+q.height/2)*devicePixelRatio,read:[...x.getImageData(0,0,1,1).data].slice(0,3)};});})()"""); time.sleep(6); shot('gltest')
        from PIL import Image; im=Image.open(sorted(__import__('glob').glob(O+'/*-gltest.png'))[-1]).convert('RGB'); H=im.size[1]; top=ev(2,"(outerHeight-innerHeight)*devicePixelRatio")
        say('브라우저 줄 높이',top,im.size)
        for c in r if isinstance(r,list) else [r]:
            if isinstance(c,dict) and 'x' in c: say('3D 시험',c['k'],c['o'],'읽은 색',c['read'],'화면 색',[im.getpixel((int(c['x']),min(H-1,int(c['y']+d)))) for d in (60,140,220,300)])
            else: say('3D 시험',c)
        w.close()
    except Exception as e: say('3D 시험 못 함',repr(e)[:300])
    sh('am force-stop com.android.chrome')

# 5.0: 실제 동네 지도가 설치한 앱에서 제대로 오는지, 새 화면들이 뜨는지
M="""(async()=>{const R=window.__relief;if(!R)return 'R 없음';const n=m=>[...m.values()].filter(t=>t.ok).length;let c='';try{c=(await (await caches.open('gg-land-1')).keys()).length}catch(e){c='보관함 '+e}return {shown:R.shown,off:!!R.off,hB:!!R.hB,A:n(R.TA),B:n(R.TB),S:n(R.TS),bad:[...R.TA.values(),...R.TB.values(),...R.TS.values()].filter(t=>t.bad).length,busy:R.busy,jobs:R.jobs.length,q:R.q.length,worker:!!R.wk,cache:c,w:R.w,h:R.h,d:Math.round(R.cam.d),ql:R.ql||1,lod:+R.lod.toFixed(2),low:!!R.low,still:!!R.still,gt:Math.round(R.gt||0),gn:R.gn||0,nh:R.nh||0,view:document.body.dataset.view,hash:location.hash}})()"""
def settle(t=60):
    a=time.time(); ok=False
    while time.time()-a<t:
        try:
            if web("(()=>{const R=window.__relief;return !!R&&!!R.shown&&!R.arr&&!R.fly&&!R.busy&&!R.jobs.length&&!R.q.length})()",10): ok=True; break
        except Exception: pass
        time.sleep(.7)
    say('다 그려짐' if ok else '덜 그려짐',round(time.time()-a,1),'초'); time.sleep(1.2)
def v5():
    say('설치 파일',sp.run('sha256sum site/geungeoji.apk; ls -l site/geungeoji.apk',shell=True,capture_output=True,text=True).stdout.strip()); say('설치',adb('install -r site/geungeoji.apk',200)); say('판',sh(f'dumpsys package {PK} | grep -E "versionName|versionCode" | head -2')); sh('logcat -c'); start(); time.sleep(2); shot('splash'); ready(); settle(70); shot('home'); ask(S,'첫 화면'); ask(M,'지도')
    W,H=map(int,re.findall(r'(\d+)x(\d+)',sh('wm size'))[-1])
    # 움직이는 동안 몇 장이나 그리나(가상 휴대폰은 그림 장치가 없어 느리다)
    ask("(async()=>{const R=window.__relief;R.to({yaw:R.cam.yaw+.5},2500);let n=0,t=performance.now();await new Promise(r=>{const f=()=>{n++;performance.now()-t<2600?requestAnimationFrame(f):r()};f()});return n+'장/2.6초'})()",'움직임'); settle(40)
    def pg(h,nm,t=60,after=''):
        ask(f"location.hash='{h}'",nm); time.sleep(2.5); settle(t)
        if after: ask(after); time.sleep(2)
        shot(nm); ask(M,'지도')
    ask("document.querySelectorAll('#nl .nr')[1].click()",'급매 한 줄'); time.sleep(3); settle(60); shot('item'); ids=ask("[...document.querySelectorAll('.page:last-child [data-to]')].map(e=>e.dataset.to).filter(x=>/^(sun|look|walk)-/.test(x))",'새 단추')
    I={x.split('-')[0]:x for x in ids} if isinstance(ids,list) else {}
    for k in ('sun','look','walk'):
        if k in I: pg(I[k],k,70); ask('window.onBack()','뒤로'); time.sleep(1.5)
    ask('window.onBack()','뒤로'); time.sleep(2)
    if not tap('지도',True,True): ask("document.querySelector('#dock [data-to=map]').click()",'지도로')
    time.sleep(3); settle(60); shot('map'); ask(M,'지도')
    sh(f'input swipe {W//2} {H//3} {W//4} {H//2} 300'); time.sleep(2); settle(40)
    ask("document.querySelector('#mm [data-k=price]').click()",'집값'); time.sleep(2); ask("(async()=>{const m=await import('./js/screens/mapview.js'),{DB}=await import('./js/data.js');const R=m.eng(),c=DB.C.find(c=>c.n.includes('래미안슈르'));R.to({x:R.pos[c.i*2]-10,y:R.pos[c.i*2+1]+6,d:300,pitch:1.1,yaw:-.5,oy:.12},900);return c.n})()",'가까이'); time.sleep(2.5); settle(70); shot('map-near'); ask(M,'지도')
    pg('recap','recap',70); ask('window.onBack()','뒤로'); time.sleep(1.5)
    pg('deck','deck',10,"[...document.querySelectorAll('.page button')].find(b=>b.textContent.trim()==='카드 넘기기')?.click()"); time.sleep(14); shot('deck-photo'); ask("[...document.querySelectorAll('.dc .ph')].length",'카드 사진'); ask('window.onBack()','뒤로'); time.sleep(1.5)
    ask("(async()=>{const s=await import('./js/store.js'),n=await import('./js/nav.js'),d=await import('./js/data.js');const c=d.DB.C.find(c=>c.n.includes('래미안슈르'));s.S.homes=[{k:s.keyOf(c),a:84,f:12,buy:120000,cost:0,year:2019,live:3,loan:20000,who:'나'}];s.save();n.nav.refresh('all');return c.n})()",'내 집 넣기'); time.sleep(2); ask("document.querySelector('#dock [data-to=mine]').click()",'내 집'); time.sleep(16); shot('mine'); ask("document.querySelectorAll('#t-mine .ph').length",'내 집 사진')
    ask("document.querySelector('#dock [data-to=tools]').click()",'도구함'); time.sleep(2); shot('tools')
    # 비행기 모드: 가 본 동네는 그대로, 처음 가는 곳은 안내
    ask("document.querySelector('#dock [data-to=today]').click()",'급매'); time.sleep(3); settle(40)
    sh('cmd connectivity airplane-mode enable'); sh(f'am force-stop {PK}'); time.sleep(3); start(); ready(); settle(40); shot('offline-home'); ask(M,'지도'); ask("document.querySelectorAll('#nl .nr')[1].click()",'가 본 집'); time.sleep(3); settle(30); shot('offline-seen'); ask(M,'지도'); ask('window.onBack()','뒤로'); time.sleep(1.5)
    ask("document.querySelectorAll('#nl .nr')[7].click()",'안 가 본 집'); time.sleep(8); shot('offline-new'); ask(M,'지도'); sh('cmd connectivity airplane-mode disable'); time.sleep(14); settle(60); shot('online-again'); ask(M,'지도')
    # 밤 하늘, 어두운 화면
    ask("(async()=>{const s=await import('./js/store.js'),n=await import('./js/nav.js');s.S.look='dark';s.save();n.nav.theme();return 1})()",'어두운 화면'); ask('window.onBack()','뒤로'); time.sleep(2); ask("document.querySelector('#dock [data-to=today]').click()"); time.sleep(4); settle(40); shot('dark')
    say('오류','\n'.join([l for l in adb('logcat -d -v brief',60).splitlines() if re.search(r'FATAL|AndroidRuntime.*(Exception|Error)|ANR in|Render process|chromium.*(CONSOLE|Uncaught)',l)][-40:]))
    sh(f'dumpsys meminfo {PK} > /sdcard/m.txt'); say('메모리',sh('grep -E "TOTAL PSS|TOTAL RSS|Graphics|GL mtrack" /sdcard/m.txt')); say('화면 쪽 메모리',sh('for p in $(pidof '+PK+') $(ps -A | grep -i "webview.*sandboxed\\|sandboxed_process" | awk \'{print $2}\'); do dumpsys meminfo $p | grep -E "TOTAL PSS|pid" ; done')[:600]); say('보관함 크기',sh(f'du -sk /data/data/{PK} /data/data/{PK}/app_webview 2>/dev/null'))
    drawer(W,H)
    # 위젯
    adb('install -r -g .github/host.apk',100); sh('cmd uimode night yes'); say('위젯 허락',sh('appwidget grantbind --package kr.test.host --user 0')); sh('am start -W -n kr.test.host/.A'); time.sleep(9); shot('widget'); sh('cmd uimode night no'); time.sleep(5); shot('widget-day')
    if 'ANR in' in adb('logcat -d -v brief',60): why('v5 끝')


# 5.1 집 보러: 첫 소개부터 예시, 공유로 받은 매물 글, 해와 방향, 카메라, 소리, 걷는 시간, 사진, 한 장 공유, 껐다 켜기까지 사람이 하듯 해 본다
RES=[]
def ok(name,c,d=''): RES.append((bool(c),name)); say('됨' if c else '안 됨 !!',name,'' if d=='' else '→ '+str(d)[:420]); return bool(c)
def J(js,t=25):   # 앱에 물어본다. 오류를 답으로 잘못 읽지 않게 싸서 받는다
    r=web('(async()=>{try{return {v:await ('+js+')}}catch(e){return {e:String(e&&e.stack||e).slice(0,300)}}})()',t)
    if not isinstance(r,dict) or 'e' in r: raise RuntimeError('화면 오류 '+str(r)[:300])
    return r.get('v')
def until(js,t=15,gap=.6):
    a=time.time(); r=None
    while time.time()-a<t:
        try:
            r=J(js)
            if r: return r
        except Exception as e: r='?'+repr(e)[:140]
        time.sleep(gap)
    say('기다려도 안 됨:',js[:120],'→',r); return None
def press(sel,txt='',done='',t=9):   # 앱 안 단추를 손가락으로: 자리를 물어 그곳을 누른다. 먹지 않으면 적어 두고 대신 누른다. 움직이는 틀만 굴린다(scrollIntoView는 고정된 화면까지 밀어 그림이 어긋난다)
    F="(()=>{const t=%s,L=[...document.querySelectorAll(%s)].filter(e=>e.getClientRects().length&&(!t||e.innerText.includes(t)));return L[L.length-1]})()"%(json.dumps(txt,ensure_ascii=False),json.dumps(sel))
    q=until("(async()=>{const e="+F+";if(!e)return 0;let p=e.parentElement;while(p&&!(/auto|scroll/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight+2))p=p.parentElement;if(p){const r=e.getBoundingClientRect(),q=p.getBoundingClientRect();if(r.top<q.top+70||r.bottom>q.bottom-96)p.scrollTo({top:p.scrollTop+r.top+r.height/2-q.top-q.height/2,behavior:'instant'})}await new Promise(r=>setTimeout(r,300));const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,h=document.elementFromPoint(x,y);return {x,y,k:devicePixelRatio,n:(e.innerText||e.getAttribute('aria-label')||'').replace(/\\s+/g,' ').slice(0,26),on:!!h&&(e.contains(h)||h.contains(e))}})()",6)
    if not q: say('없음:',sel,txt); return None
    sh(f"input tap {round(q['x']*q['k'])} {round(q['y']*q['k'])}"); say('누름:',q['n'] or sel,'' if q['on'] else '(다른 것에 가려 있다)')
    if not done: time.sleep(1.4); return True
    r=until(done,t)
    if r: return r
    say('손가락이 먹지 않아 대신 누른다:',sel,txt); J(F+'.click(),1'); return until(done,t)
def nodes():   # 앱 밖의 창(권한, 공유, 설정)은 이름표(resource-id)로 찾는다. 글자는 안드로이드 판마다 다르다
    for _ in range(4):
        r=sh('uiautomator dump /sdcard/u.xml >/dev/null 2>&1; cat /sdcard/u.xml',60)
        if '<node' in r: break
        time.sleep(1)
    out=[]
    for m in re.finditer(r'<node [^>]*>',r):
        g=lambda k: (re.search(' '+k+r'="([^"]*)"',m.group(0)) or ['',''])[1]; out.append((g('resource-id').split('/')[-1],g('text') or g('content-desc'),[int(x) for x in re.findall(r'-?\d+',g('bounds'))]))
    return out
YES=('permission_allow_foreground_only_button','permission_allow_button'); NO=('permission_deny_button','permission_deny_and_dont_ask_again_button')
def choose(ids,name,t=16):   # 권한 창이 뜨면 찍고 고른다
    a=time.time()
    while time.time()-a<t:
        L=nodes(); b=[x for x in L if x[0] in ids]
        if b: shot(name); say('권한 창',[x for _,x,_ in L if x][:5]); y=b[0][2]; sh(f'input tap {(y[0]+y[2])//2} {(y[1]+y[3])//2}'); say('고름:',b[0][1]); time.sleep(2.5); return True
        time.sleep(1)
    say('권한 창이 뜨지 않았다:',name); shot(name+'-none'); return False
def mic(): return [l.strip()[:120] for l in sh('dumpsys audio',60).splitlines() if '-- source client=' in l and PK in l]   # 지금 마이크를 쓰고 있나
def lit(): return any('KEEP_SCREEN_ON' in l for l in sh('dumpsys window windows',60).splitlines())   # 화면을 켜 두고 있나
def topa(): return (re.findall(r'topResumedActivity[^\n]*',sh('dumpsys activity activities',60)) or [''])[0]
def turn(az,up=0):   # 가상 휴대폰을 돌린다. 뒷면이 나침반 az도를 보고 up도 위를 향하게(자기장은 수평 30, 아래로 41)
    import math; a,u=math.radians(az),math.radians(up); f=lambda *v: ':'.join(f'{x:.3f}' for x in v); r=(math.cos(a),-math.sin(a),0); z=(-math.sin(a)*math.cos(u),-math.cos(a)*math.cos(u),-math.sin(u)); y=(-math.sin(a)*math.sin(u),-math.cos(a)*math.sin(u),math.cos(u)); B=(0,30,-41); d=lambda p,q: sum(i*j for i,j in zip(p,q))
    say('휴대폰을 돌림',az,'도',adb('emu sensor set acceleration '+f(9.81*r[2],9.81*y[2],9.81*z[2]),20),adb('emu sensor set magnetic-field '+f(d(r,B),d(y,B),d(z,B)),20))
def home(): sh('input keyevent 3'); time.sleep(3.5)
def back_in(): sh(f'am start -n {PK}/.MainActivity',60); time.sleep(3)
def rise(t=60): a=time.time(); until("!document.querySelector('#boot')&&!!document.querySelector('.tab:not([hidden])>*')",t); say('화면까지',round(time.time()-a,1),'초'); time.sleep(3.5)   # 집 보러 화면으로 되살아나면 급매 목록은 아직 그리지 않는다
P='#pages>.page:last-child '; Q="document.querySelector('.page:last-child %s')"; TXT=lambda s: "("+Q%s+"?.innerText||'').replace(/\\s+/g,' ').trim()"
def trip():
    ID=['']; rec=lambda e: J("import('./js/store.js').then(({S})=>{const v=S.vis.find(q=>q.id==='"+ID[0]+"');return v?("+e+"):null})")
    def part(f):
        say('——',f.__doc__)
        try: f()
        except Exception as e: ok(f.__doc__+': 중간에 멈췄다',False,repr(e)[:300]); shot('stopped')
    say('지움',adb(f'uninstall {PK}',120)); say('설치 파일',sp.run('sha256sum site/geungeoji.apk; ls -l site/geungeoji.apk',shell=True,capture_output=True,text=True).stdout.strip()); ok('설치','Success' in adb('install -r site/geungeoji.apk',200)); say('판',sh(f'dumpsys package {PK} | grep -E "versionName|versionCode" | head -2').replace('\n',' '))
    # 가상 휴대폰의 카메라는 번호가 0부터가 아니라 웹뷰가 찾지 못한다. 크롬에 든 가짜 카메라를 쓰게 하면 권한 창부터 영상까지 앱의 길은 그대로다
    sh("echo '_ --use-fake-device-for-media-stream' > /data/local/tmp/webview-command-line; chmod 644 /data/local/tmp/webview-command-line"); say('가짜 마이크',sh('getprop ro.boot.audio.tinyalsa.simulate_input') or '없음(phone.yml)'); turn(180); sh('logcat -c'); start(); rise()
    def first():
        '첫 화면과 예시'
        shot('trip-hello'); ok('처음 켜면 소개가 뜬다',J("!!document.querySelector('.hello.on')"),J("(document.querySelector('.hello')?.innerText||'').replace(/\\s+/g,' ').slice(0,60)")); press('.hello #h2','',"!document.querySelector('.hello')"); press('#dock [data-to=trip]','',"!!document.querySelector('#t-trip [data-act=vdemo]')"); time.sleep(1); shot('trip-tab'); ok('집 보러 자리',J("!document.querySelector('#t-trip').hidden"))
        v=press('#t-trip [data-act=vdemo]','',"location.hash.startsWith('#v-')&&location.hash.slice(3)",20); ID[0]=v or ''; time.sleep(1.5); shot('trip-demo'); ok('예시가 열린다',v and rec('v.demo&&!!v.d'),J(TXT('.top h1'))+' / '+J(TXT('#ld'))[:120]); press(P+'[data-seg=st][data-v=pre]'); shot('trip-demo-pre'); press(P+'[data-seg=st][data-v=at]'); shot('trip-demo-at')
    def share():
        '공유로 받은 매물 글'
        sh(f"am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '래미안 옥수 리버젠 84㎡ 12/20층 매매 24억 5천 급매 남향 도보 7분' -n {PK}/.MainActivity",60)
        f=until("(()=>{const e=document.querySelector('.page:last-child'),q=s=>e?.querySelector(s);return q('#fm')&&{n:q('#chg .t').innerText,a:q('[data-a][aria-pressed=true]')?.dataset.a,p:q('#p').value,f:q('#f').value,d:q('[data-d][aria-pressed=true]')?.dataset.d,w:q('#wk').value}})()",20); time.sleep(1); shot('trip-form'); ok('공유한 글이 폼에 들어왔다',f and f['p']=='24.5' and f['f']=='12' and f['d']=='180' and f['w']=='7',f)
        press(P+'#ok'); ok('첫 집을 넣으면 알림을 묻는다',choose(YES,'trip-ask-note') and J('GG.canNotify()')); v=until("location.hash.startsWith('#v-')&&!!"+Q%'#ld .vdc'+"&&location.hash.slice(3)",25); ID[0]=v or ID[0]; time.sleep(1); shot('trip-pre'); ok('값을 따졌다',v and rec('!v.demo&&!!v.d&&v.d.rec.length>0'),J(TXT('#ld'))); press(P+'#nx','그 집에 도착했어요',"!!"+Q%'[data-to^=vsnd-]'); time.sleep(1); shot('trip-at')
    def sun():
        '해와 방향'
        J(f"(location.hash='v-{ID[0]}',1)"); time.sleep(1); press(P+'[data-seg=st][data-v=at]'); press(P+'[data-to^=vsun-]','',"location.hash.startsWith('#vsun-')"); settle(80); until("!!"+Q%'#go'+"||!!"+Q%'#rs',25); shot('trip-sun-pick')
        if J("!!"+Q%'#go'): press(P+'#go','',"!!"+Q%'#rs h2',30)
        settle(60); shot('trip-sun'); ask(M,'지도'); ok('동지에 해가 얼마나 드는지 셈했다',J("!!"+Q%'#rs h2'),J(TXT('#rs')))
    V="(()=>{const v="+Q%'video'+";if(!v||!v.videoWidth||!v.currentTime)return 0;window.__tr=v.srcObject.getVideoTracks()[0];return {w:v.videoWidth,h:v.videoHeight,t:v.currentTime}})()"
    def eye():
        '카메라'
        press(P+'#cm','',"location.hash.startsWith('#vcam-')") or J(f"(location.hash='vcam-{ID[0]}',1)"); time.sleep(1.5); shot('trip-cam0'); say('렌즈 각도',J('GG.fov()'))
        press(P+'#on'); ok('카메라 권한 창이 뜬다',choose(NO,'trip-cam-ask')); ok('거절하면 까닭과 설정으로 가는 길을 알려 준다',until("!!"+Q%'#gset',12),J(TXT('#intro'))); shot('trip-cam-deny')
        press(P+'#on'); ok('다시 누르면 다시 묻는다',choose(YES,'trip-cam-ask2')); a=until(V,25); time.sleep(2); b=J(V); shot('trip-cam'); ok('허락하면 영상이 돈다',a and b and b['t']>a['t'],[a,b])
        n=J("new Promise(r=>{let n=0;const f=e=>{if(e.absolute&&e.alpha!=null)n++};addEventListener('deviceorientationabsolute',f);setTimeout(()=>{removeEventListener('deviceorientationabsolute',f);r(n)},2000)})"); h=J(TXT('#hs')); d=re.search(r'(\d+)도',h); ok('방향 값이 권한 없이 온다',n>2,f'2초에 {n}번'); ok('남쪽을 비추면 남쪽이라고 한다(171도 안팎)',d and abs(int(d[1])-171)<=6,h); turn(270,20); time.sleep(16); h=J(TXT('#hs')); d=re.search(r'(\d+)도',h); shot('trip-cam-west'); ok('돌리면 따라온다(261도 안팎)',d and abs(int(d[1])-261)<=9,h)
        press(P+'#sh','',"import('./js/store.js').then(({S})=>(S.vis.find(q=>q.id==='"+ID[0]+"').r.ph||[]).length)",12); time.sleep(2.6); L=sh(f'ls -l /data/data/{PK}/files/photo'); ok('창밖 사진이 파일로 남는다','.jpg' in L,L.replace('\n',' ')); ok('카메라를 쓰는 동안 화면을 켜 둔다',lit())
        home(); ok('앱을 나가면 카메라를 끈다',J("window.__tr.readyState")=='ended'); back_in(); a=until(V,20); time.sleep(2); b=J(V); ok('돌아오면 다시 켠다',a and b and b['t']>a['t'],[a,b]); shot('trip-cam-back'); sh('input keyevent 4'); a=time.time(); r=['']
        while time.time()-a<12:
            r=[J('location.hash'),J("window.__tr.readyState"),lit()]
            if r[1]=='ended' and not r[2]: break
            time.sleep(.5)
        ok('뒤로 가면 카메라와 켜 두기를 놓는다',r[1]=='ended' and not r[2],r+[round(time.time()-a,1)])
    def ear():
        '소리 20초'
        J(f"(location.hash='vsnd-{ID[0]}',1)"); time.sleep(2); shot('trip-snd'); J("(()=>{let f=null,g=null;const L=window.__db=[],W=window.__no=[];Object.defineProperty(window,'onDb',{configurable:true,get:()=>f&&((a,b)=>{L.push([performance.now(),a]);f(a,b)}),set:v=>{f=v}});Object.defineProperty(window,'onMicNo',{configurable:true,get:()=>g&&(w=>{W.push(w);g(w)}),set:v=>{g=v}});return 1})()")
        press(P+'[data-k=cl]'); ok('마이크 권한 창이 뜬다',choose(NO,'trip-mic-ask')); ok('거절하면 까닭을 알려 준다',until("window.__no.includes('denied')",10),J(TXT('#ds'))); time.sleep(.6); shot('trip-mic-deny'); press(P+'[data-k=cl]'); choose(YES,'trip-mic-ask2'); until('window.__db.length>30||window.__no.length>1',16); q=J("(()=>{const L=window.__db,a=L.map(x=>x[1]);return {n:L.length,lo:a.length?Math.min(...a):0,hi:a.length?Math.max(...a):0,per:L.length>1?+((L.length-1)/(L[L.length-1][0]-L[0][0])*1000).toFixed(1):0,no:window.__no.slice(1)}})()")
        if q['n']>8: shot('trip-mic'); ok('허락하면 값이 1초에 여덟 번 온다',6<q['per']<13,q); ok('재는 동안 마이크와 화면을 켜 둔다',mic() and lit()); (ok('가상 휴대폰의 300Hz 소리를 102dB로 잰다',abs(q['hi']-102.3)<1.5,q['hi']) if q['hi']>90 else say('들어온 소리',q))
        else:
            ok('소리가 안 들어오면 그렇다고 알려 준다','mute' in q['no'],[q,J(TXT('#ds'))]); shot('trip-mic-mute'); say('이 가상 휴대폰은 마이크에 소리가 없다. 여기부터는 가짜 값으로 화면만 본다'); J("(()=>{const g=window.GG,o={};for(const k in g)if(typeof g[k]==='function')o[k]=(...a)=>g[k](...a);let t=0;o.mic=on=>{clearInterval(t);if(on)t=setInterval(()=>window.onDb&&window.onDb(41+Math.random()*3,44),125)};window.GG=o;return 1})()"); press(P+'[data-k=cl]')
        until("import('./js/store.js').then(({S})=>S.vis.find(q=>q.id==='"+ID[0]+"').r.snd?.cl?.at>Date.now()-9e4)",45); time.sleep(1.5); shot('trip-mic-done'); ok('20초를 재면 저장한다',rec('v.r.snd&&v.r.snd.cl&&v.r.snd.cl.at>Date.now()-9e4'),rec('v.r.snd')); ok('다 재면 마이크와 켜 두기를 놓는다',not mic() and not lit())
        k=rec('v.r.snd.op&&v.r.snd.op.at||0'); press(P+'[data-k=op]'); time.sleep(6); say('재는 중',J(TXT('#ds')),'마이크',len(mic())); home(); ok('재다가 나가면 바로 마이크를 놓는다',not mic()); back_in(); shot('trip-mic-back'); ok('재다 만 값은 저장하지 않는다',rec('v.r.snd.op&&v.r.snd.op.at||0')==k,J(TXT('#ds')))
    def walk():
        '역에서 현관까지'
        J(f"(location.hash='vwalk-{ID[0]}',1)"); time.sleep(2.5); shot('trip-walk0'); press(P+'#go','',"!!"+Q%'#ck'); t0=time.time(); time.sleep(3); shot('trip-walk'); C="("+Q%'#ck'+"?.textContent||'').split(':').reduce((a,b)=>a*60+ +b,0)"
        home(); sh(f'am kill {PK}'); time.sleep(2); ok('뒤에 있는 앱을 휴대폰이 껐다',not sh(f'pidof {PK}')); start(); rise(); g=until(C,15); shot('trip-walk-back'); ok('다시 열면 걷던 화면으로 돌아온다',J('location.hash')==f'#vwalk-{ID[0]}' and g and abs(g-(time.time()-t0))<6,[J('location.hash'),g,round(time.time()-t0)])
        sh(f'am force-stop {PK}'); time.sleep(2); start(); rise(); ok('강제로 끄면 첫 화면이고 재는 중이라는 점이 있다',J("!!document.querySelector('#dock [data-to=trip].new')&&!document.querySelector('.page')")); press('#dock [data-to=trip]','',"!!document.querySelector('#t-trip .vcd')"); time.sleep(1); shot('trip-list'); J(f"(location.hash='vwalk-{ID[0]}',1)"); g=until(C,8); ok('강제로 꺼도 시간이 이어진다',g and abs(g-(time.time()-t0))<6,[g,round(time.time()-t0)]); press(P+'#fin','현관 앞에 도착했어요',"import('./js/store.js').then(({S})=>!S.vis.find(q=>q.id==='"+ID[0]+"').r.wk0)"); time.sleep(1.5); shot('trip-walk-done'); ok('걸은 시간을 남겼다',rec('v.r.wk&&v.r.wk.s>=20&&!v.r.wk0'),rec('v.r.wk'))
    def pic():
        '사진과 한 장 공유'
        see="new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth+'x'+i.naturalHeight);i.onerror=()=>r('');i.src='photo/%s.jpg?'+Math.random()})"; q=J("(async()=>{const c=document.createElement('canvas');c.width=1080;c.height=1920;const g=c.getContext('2d');for(let i=0;i<9000;i++){g.fillStyle='hsl('+Math.random()*360+' 60% '+(20+Math.random()*60)+'%)';g.fillRect(Math.random()*1080,Math.random()*1920,30,30)}const u=c.toDataURL('image/jpeg',.84).slice(23),t=performance.now(),a=GG.putPhoto('ptest1',u),ms=Math.round(performance.now()-t);return {kb:Math.round(u.length/1366),ms,a,bad:[GG.putPhoto('../x',u),GG.putPhoto('px','aGVsbG8=')]}})()"); w=J(see%'ptest1'); J("(GG.delPhoto('ptest1'),1)"); ok('사진을 넣고 꺼내고 지운다',q['a'] and w=='1080x1920' and J(see%'ptest1')=='' and q['bad']==[False,False],[q,w]); ok('사진을 저장하는 동안 화면이 거의 멈추지 않는다',q['ms']<250,f"{q['kb']}KB에 {q['ms']}ms")
        J(f"(location.hash='v-{ID[0]}',1)"); time.sleep(1); press(P+'[data-seg=st][data-v=at]','',"!!"+Q%'#pc'); k=rec('(v.r.ph||[]).length'); ok('찍은 사진이 기록에 보인다',until("[...document.querySelectorAll('.page:last-child .phs img')].some(i=>i.naturalWidth>100)",8),k); shot('trip-photo'); O="(document.querySelector('.snp video')?.videoWidth||0)>0&&!!(window.__tr=document.querySelector('.snp video').srcObject.getVideoTracks()[0])"
        press(P+'#pc'); (choose(YES,'trip-snap-ask') if any(i in YES for i,_,_ in nodes()) else None); until(O,20); time.sleep(1.5); shot('trip-snap'); home(); ok('사진 창을 띄운 채 나가도 카메라를 끈다',J("window.__tr.readyState")=='ended'); back_in(); press(P+'#pc','',O,20); time.sleep(1.5); press('.sheet #sh','찍기'); time.sleep(2.5); ok('찍으면 한 장 늘어난다',rec('v.r.ph.length')==k+1,rec('v.r.ph.map(p=>p.t)')); x=rec('v.r.ph[v.r.ph.length-1].id'); press(P+f'[data-ph={x}]','',"!!document.querySelector('.sheet #rm')"); time.sleep(1); shot('trip-photo-big'); press('.sheet #rm'); time.sleep(1.5); ok('지우면 파일도 사라진다',rec('v.r.ph.length')==k and x not in sh(f'ls /data/data/{PK}/files/photo'))
        press(P+'[data-seg=st][data-v=after]','',"!!"+Q%'#rp'); time.sleep(1); shot('trip-after'); press(P+'#rp','가족에게'); a=time.time()
        while time.time()-a<20 and PK+'/.MainActivity' in topa(): time.sleep(1)
        time.sleep(2); t=topa(); shot('trip-share'); ok('한 장으로 보내면 공유 창이 뜬다',re.search(r'chooser|resolver',t,re.I),t.strip()[:160]); sh('input keyevent 4'); time.sleep(2); press(P+'#lt','',"!!document.querySelector('.sheet #ws')"); time.sleep(1); shot('trip-letter'); ok('글 창에 복사하기와 바로 보내기가 있다',J("['#wc','#ws'].map(s=>document.querySelector('.sheet '+s)?.innerText).join()")=='복사하기,바로 보내기'); press('.sheet #ws','바로 보내기'); time.sleep(4); t=topa(); shot('trip-letter-share'); ok('바로 보내기도 공유 창이 뜬다',re.search(r'chooser|resolver',t,re.I),t.strip()[:160]); sh('input keyevent 4'); time.sleep(2)
    def dead():
        '웹 화면이 죽을 때'
        J(f"(location.hash='vsnd-{ID[0]}',1)"); time.sleep(2); press(P+'[data-k=op]'); time.sleep(5); a=sh(f'pidof {PK}'); r=[l.split()[0] for l in sh('ps -A -o PID,NAME',60).splitlines() if 'webview' in l and 'sandboxed_process' in l]; say('재는 중 마이크',len(mic()),'앱',a,'일꾼',r); sh('kill -9 '+' '.join(r)); time.sleep(6); rise(90); ok('웹 화면이 죽어도 앱은 살아 보던 자리로 돌아온다',sh(f'pidof {PK}')==a and J('location.hash')==f'#vsnd-{ID[0]}',J('location.hash')); ok('그때 마이크와 켜 두기를 놓는다',not mic() and not lit()); shot('trip-reborn')
    def keep():
        '껐다 켜기'
        w=rec('JSON.stringify(v.r)'); n=J("import('./js/store.js').then(({S})=>S.vis.length)"); sh(f'am force-stop {PK}'); time.sleep(2); start(); rise(); ok('껐다 켜도 기록이 그대로다',w and rec('JSON.stringify(v.r)')==w and J("import('./js/store.js').then(({S})=>S.vis.length)")==n,[n,(w or '')[:160]]); press('#dock [data-to=trip]','',"!!document.querySelector('#t-trip .vcd')"); time.sleep(1); shot('trip-kept'); say('카드',J("[...document.querySelectorAll('#t-trip .vcd')].map(e=>e.innerText.replace(/\\s+/g,' ')).join(' // ')"))
        sh(f'am force-stop {PK}'); time.sleep(2); sh(f"am start -W -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '과천 래미안슈르 전용 84 15층 22억 5천 동향 도보 3분' -n {PK}/.MainActivity",60); f=until("(()=>{const e=document.querySelector('.page:last-child');return !document.querySelector('#boot')&&e?.querySelector('#fm')&&[e.querySelector('#chg .t').innerText,e.querySelector('#p').value,e.querySelector('#f').value]})()",70); time.sleep(1); shot('trip-cold'); ok('앱이 꺼져 있어도 공유한 글이 들어온다',f and f[1]=='22.5' and f[2]=='15',f)
    for f in (first,share,sun,eye,ear,walk,pic,dead,keep): part(f)
    sh(f'dumpsys meminfo {PK} > /sdcard/m.txt'); say('메모리',sh('grep -E "TOTAL PSS|TOTAL RSS|Graphics" /sdcard/m.txt')); say('보관함 크기',sh(f'du -sk /data/data/{PK} /data/data/{PK}/files /data/data/{PK}/app_webview 2>/dev/null').replace('\n',' ')); L=adb('logcat -d -v brief',60).splitlines(); say('화면 오류','\n'.join([l for l in L if re.search(r'chromium.*(CONSOLE|Uncaught)',l)][-25:]) or '없음'); e=[l.strip()[:200] for l in sh(f'dumpsys activity exit-info {PK}',60).splitlines() if re.search(r'reason=\d+',l)]; say('꺼진 까닭',e[:14]); ok('앱이 스스로 죽거나 멈춘 적이 없다',not [x for x in e if re.search(r'CRASH|ANR',x)],[l for l in L if 'FATAL EXCEPTION' in l][:3]); [anr() for x in e[:60] if 'ANR' in x][:1]
    sh('rm -f /data/local/tmp/webview-command-line'); bad=[x for c,x in RES if not c]; say('집 보러 시험: 됨',len(RES)-len(bad),'안 됨',len(bad),bad or '')

def anr():   # 멈춤 기록: 까닭과 멈춘 순간 주 작업 줄이 하던 일
    e=sh(f'dumpsys activity exit-info {PK}',60); say('멈춘 까닭',[l.strip()[:300] for l in e.splitlines() if re.search(r'description=|reason=6',l)][:12]); f=sh('ls -t /data/anr 2>/dev/null | head -4').split(); say('멈춤 기록 파일',f)
    for x in f[:1]:
        t=sh(f'cat /data/anr/{x}',90); say('제목',[l[:300] for l in t.splitlines() if re.search(r'Subject|Cmd line|Reason',l)][:6]); open(f'{O}/anr-{n[0]:02d}.txt','w').write(t[:400000])
        for nm in ('main','RenderThread','Chrome_InProcGp','CrGpuMain'): m=re.search(r'"'+nm+r'.*?(?=\n\n)',t,re.S); say('줄',nm,(m[0][:1800] if m else '없음'))
def cold():
    '지우고 처음부터 여러 번 켜며, 뜨는 동안 계속 눌러 멈추는지 본다. 뒤의 세 번은 소개를 본 뒤에 다시 켜기'
    say('지움',adb(f'uninstall {PK}',120)); say('설치',adb('install -r site/geungeoji.apk',200)); T=[]
    for k in range(8):
        new=k<5; sh(f'am force-stop {PK}; rm -f /data/anr/*'); new and sh(f'pm clear {PK}'); time.sleep(3); sh('logcat -c'); t0=sh('date +%s.%N'); a=time.time(); start(); p0=sh(f'pidof {PK}'); up=0; slow=0; Y=1330 if new else 1000
        while time.time()-a<34:
            b=time.time(); sh(f'input tap 540 {Y}'); slow=max(slow,time.time()-b)
            if not up:
                try: up=web("!!document.querySelector('.hello.on')" if new else "!document.querySelector('#boot')&&!!document.querySelector('#stage.on')",3) and round(time.time()-a,1)
                except Exception: pass
            time.sleep(.4)
        p1=sh(f'pidof {PK}'); L=[l for l in adb('logcat -d -v epoch',60).splitlines() if re.match(r'\s*\d+\.\d+',l)]; f=lambda r: [(round(float(l.split()[0])-float(t0),1),int(re.search(r,l)[1])) for l in L if re.search(r,l)]; bad=any('ANR in '+PK in l for l in L) or p0!=p1; T.append(bad)
        say(f'{k+1}번째','처음' if new else '다시',': 화면까지',up,'초, 누르는 데 가장 길게',round(slow,1),'초','멈춤 !!' if bad else '괜찮음'); say('   건너뛴 그림(초, 장)',sorted(sorted(f(r'Skipped (\d+) frames'),key=lambda x:-x[1])[:6])); say('   긴 그림(초, ms)',sorted(sorted(f(r'Davey! duration=(\d+)ms'),key=lambda x:-x[1])[:6]))
        if k in (0,5) or bad: shot('cold'+str(k+1))
        if bad: anr()
        if k==4:
            try: web("document.querySelector('.hello #h2')?.click()"); time.sleep(8); shot('cold-after')
            except Exception as e: say('못 닫음',repr(e)[:100])
    say('처음 켜기 시험: 멈춤',sum(T),'/',len(T))

if 'cold' in sys.argv: cold()
if 'gl' in sys.argv: glt()
if 'v5' in sys.argv: v5()
if 'trip' in sys.argv: trip()
if set(sys.argv)&{'more','note','site','base'}: (more if {'more','note'}&set(sys.argv) else base)()
log.close()

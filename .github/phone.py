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
    say('첫 화면까지',round(time.time()-a,1),'초'); time.sleep(6)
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


if 'gl' in sys.argv: glt()
if 'v5' in sys.argv: v5()
if set(sys.argv)&{'more','note','site','base'}: (more if {'more','note'}&set(sys.argv) else base)()
log.close()

"""예약 차례가 왔을 때 밀린 일이 있는지 본다. 깃허브는 예약을 몇 시간씩 늦게 보내거나 빠뜨리는 때가 있어서,
어느 예약이 언제 왔는지가 아니라 '이번 때의 일을 했는지'로 정한다. 그래서 늦게 온 차례도 빠진 일을 대신 한다.
  때(한국 시각): 아침 6시부터 실거래까지, 낮 1시부터와 저녁 6시 반부터는 지금 나온 값. 실거래가 밀려 있으면 그것까지.
  국토부나 법원 사이트가 열리지 않아 못 받은 것이 있으면 같은 때에 다시 받는다. 한 때에 네 번까지만 하고,
  법원 사이트가 '차단'이라고 답한 때에는 그 때가 지날 때까지 다시 묻지 않는다.
  python3 due.py         할 일을 한 낱말로 적는다: full(실거래까지) · now(지금 나온 값만) · skip(이미 했다)
  python3 due.py again   방금 끝난 차례가 이번 때의 첫 실패였을 때만 할 일을 적고, 아니면 skip"""
import datetime as D,json,os,sys,time,urllib.request
SLOT=((6,0),(13,0),(18,30)); TRY=4   # 한 때에 네 번 해서 안 되면 다음 때까지 쉰다
MAIN={'17 21 * * *':'full','11 4 * * *':'now','37 9 * * *':'now'}
SITE='https://omycom-dev.github.io/geungeoji/app/data/ver.json'
def mark(t,slots=SLOT):
    """t 바로 앞의 때"""
    return max(x for d in (t.date(),t.date()-D.timedelta(1)) for h,m in slots if (x:=D.datetime(d.year,d.month,d.day,h,m))<=t)
def when(s):
    try: return D.datetime.strptime(s,'%Y-%m-%d %H:%M')
    except (TypeError,ValueError): return D.datetime(2000,1,1)
def tried(t,v,failed=0):
    """이번 때에 해 본 횟수와, 법원 사이트가 거절했는지. ver.json 의 slot=[때, 자료를 올린 횟수, 거절, 그중 실패로 표시한 횟수]"""
    k=(v or {}).get('slot'); same=isinstance(k,list) and len(k)==4 and when(k[0])==mark(t)
    return (int(k[1])+max(0,failed-int(k[3])) if same else failed),bool(same and k[2])
def due(t,v,failed=0,cron=''):
    if v is None: return MAIN.get(cron,'skip')          # 표를 못 읽으면 본 차례만 하던 대로 한다
    n,no=tried(t,v,failed); s=mark(t)
    if n>=TRY: return 'skip'
    if when(v.get('full'))<mark(t,SLOT[:1]) : return 'full'
    if when(v.get('at'))<s or (when(v.get('ct'))<s and not no): return 'now'
    return 'skip'
def again(t,v,failed=0):
    """첫 실패는 예약을 기다리지 않고 다른 컴퓨터에서 바로 다시 해 본다. 그다음부터는 한 시간마다 오는 차례에 맡긴다"""
    return 'skip' if v is None or tried(t,v,failed)[0]>1 else due(t,v,failed)
def get(u,h={}): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=h),timeout=20))
def table():
    for i in range(3):
        try:
            v=get(f'{SITE}?t={int(time.time())}')
            if isinstance(v,dict) and v.get('at'): return v
        except Exception as e: print('표를 읽지 못했다',i+1,repr(e)[:120],file=sys.stderr); time.sleep(5*i)
    return None
def failed(t):
    """이번 때에 실패로 끝난 횟수. 자료를 올리지도 못하고 멈춘 차례는 ver.json 에 남지 않아 이렇게 센다"""
    try: return get(f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/actions/workflows/daily.yml/runs?status=failure&per_page=1&created=%3E%3D{mark(t)-D.timedelta(hours=9):%Y-%m-%dT%H:%M:%SZ}",{'Authorization':'Bearer '+os.environ['GH_TOKEN'],'Accept':'application/vnd.github+json'})['total_count']
    except Exception as e: print('실패 횟수를 읽지 못했다',repr(e)[:120],file=sys.stderr); return 0
if __name__=='__main__':
    t=D.datetime.now(D.timezone.utc).replace(tzinfo=None)+D.timedelta(hours=9); v=table(); n=failed(t); m=again(t,v,n) if sys.argv[1:]==['again'] else due(t,v,n,os.environ.get('WHEN',''))
    print(f'{t:%m-%d %H:%M} 이번 때 {mark(t):%m-%d %H:%M}, 마지막으로 한 때 {(v or {}).get("at")}, 실거래까지 한 때 {(v or {}).get("full")}, 법원 목록 {(v or {}).get("ct")}, 해 본 횟수 {tried(t,v,n)[0]} → {m}',file=sys.stderr); print(m)

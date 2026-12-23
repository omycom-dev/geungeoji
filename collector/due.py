"""예약 차례가 왔을 때 밀린 일이 있는지 본다. 깃허브는 예약을 몇 시간씩 늦게 보내거나 빠뜨리는 때가 있어서,
어느 예약이 언제 왔는지가 아니라 '이번 때의 일을 했는지'로 정한다. 그래서 늦게 온 차례도 빠진 일을 대신 한다.
  때(한국 시각): 아침 6시부터 실거래까지, 낮 1시부터와 저녁 6시 반부터는 지금 나온 값. 실거래가 밀려 있으면 그것까지.
  python3 due.py   할 일을 한 낱말로 적는다: full(실거래까지) · now(지금 나온 값만) · skip(이미 했다)"""
import datetime as D,json,os,sys,time,urllib.request
SLOT=((6,0),(13,0),(18,30)); TRY=2   # 한 때에 두 번 실패하면 다음 때까지 쉰다
MAIN={'17 21 * * *':'full','11 4 * * *':'now','37 9 * * *':'now'}
SITE='https://omycom-dev.github.io/geungeoji/app/data/ver.json'
def mark(t,slots=SLOT):
    """t 바로 앞의 때"""
    return max(x for d in (t.date(),t.date()-D.timedelta(1)) for h,m in slots if (x:=D.datetime(d.year,d.month,d.day,h,m))<=t)
def when(s):
    try: return D.datetime.strptime(s,'%Y-%m-%d %H:%M')
    except (TypeError,ValueError): return D.datetime(2000,1,1)
def due(t,v,failed=0,cron=''):
    if v is None: return MAIN.get(cron,'skip')          # 표를 못 읽으면 본 차례만 하던 대로 한다
    if when(v.get('at'))>=mark(t) or failed>=TRY: return 'skip'
    return 'full' if when(v.get('full'))<mark(t,SLOT[:1]) else 'now'
def get(u,h={}): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=h),timeout=20))
def table():
    for i in range(3):
        try:
            v=get(f'{SITE}?t={int(time.time())}')
            if isinstance(v,dict) and v.get('at'): return v
        except Exception as e: print('표를 읽지 못했다',i+1,repr(e)[:120],file=sys.stderr); time.sleep(5*i)
    return None
def failed(t):
    """이번 때에 실패로 끝난 횟수"""
    try: return get(f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/actions/workflows/daily.yml/runs?status=failure&per_page=1&created=%3E%3D{mark(t)-D.timedelta(hours=9):%Y-%m-%dT%H:%M:%SZ}",{'Authorization':'Bearer '+os.environ['GH_TOKEN'],'Accept':'application/vnd.github+json'})['total_count']
    except Exception as e: print('실패 횟수를 읽지 못했다',repr(e)[:120],file=sys.stderr); return 0
if __name__=='__main__':
    t=D.datetime.now(D.timezone.utc).replace(tzinfo=None)+D.timedelta(hours=9); v=table(); n=failed(t); m=due(t,v,n,os.environ.get('WHEN',''))
    print(f'{t:%m-%d %H:%M} 이번 때 {mark(t):%m-%d %H:%M}, 마지막으로 한 때 {(v or {}).get("at")}, 실거래까지 한 때 {(v or {}).get("full")}, 실패 {n}번 → {m}',file=sys.stderr); print(m)

"""K-apt 자료실(누구나 받는 공개 엑셀)의 관리비정보와 면적정보로 단지마다 ㎡당 한 달 관리비를 만든다. 한 달에 한 번이면 충분하다.
peek: 내려받는 주소가 어떻게 생겼는지 살펴보기만 한다"""
import re,os,sys,json,lzma,time,zipfile,urllib.request as R,urllib.parse as P,http.cookiejar
B='https://www.k-apt.go.kr'; UA='Mozilla/5.0 (compatible; GeungeojiBot/1.0; +https://github.com/omycom-dev/geungeoji)'
op=R.build_opener(R.HTTPCookieProcessor(http.cookiejar.CookieJar())); op.addheaders=[('User-Agent',UA),('Accept-Language','ko')]
def get(u,data=None,ref=None,t=60):
    q=R.Request(u if u.startswith('http') else B+u,data=P.urlencode(data).encode() if data else None,headers={'Referer':ref or B+'/'}); time.sleep(2)
    with op.open(q,timeout=t) as r: return r.read(),dict(r.headers),r.geturl()
def peek():
    for u in ('/robots.txt','/web/board/webReference/boardList.do?boardType=03&scodeT=03','/web/board/webReference/boardView.do?seq=21&boardSecret=0&boardType=03&pageNo=1&scodeT=03'):
        try: b,h,g=get(u)
        except Exception as e: print('못 열었다',u,repr(e)[:300]); continue
        t=b.decode('utf8','replace'); print('==',u,len(b),h.get('Content-Type'),g)
        if len(b)<1500: print(t[:1500])
        for m in re.finditer(r'function\s+(\w*[dD]own\w*)\s*\([^)]*\)\s*\{',t): print(t[m.start():m.start()+900]); print('--')
        for m in list(re.finditer(r"fileDown\([^)]*\)",t))[:14]: s=re.sub(r'<[^>]+>|\s+',' ',t[max(0,m.start()-700):m.start()])[-130:]; print(m.group(0),'|',s)
        for s in re.findall(r'<script[^>]+src="([^"]+)"',t)[:30]:
            if 'k-apt' in s or s.startswith('/'):
                try: j=get(s)[0].decode('utf8','replace')
                except Exception as e: print('js',s,repr(e)[:80]); continue
                for m in re.finditer(r'(function\s+fileDown|fileDown\s*[:=]\s*function)[^{]*\{',j): print('js',s,j[m.start():m.start()+900])
if __name__=='__main__':
    if 'peek' in sys.argv: peek()

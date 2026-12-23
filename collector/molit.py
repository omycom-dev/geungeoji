# 국토교통부 실거래가 공개시스템 → 조건별 자료제공(CSV). 하루 100건 제한 안에서 몇 건만 받는다.
import subprocess,json,sys,time,os,datetime as d,urllib.parse as U
UA="GeungeojiBot/1.0 (+https://omycom-dev.github.io/geungeoji/; daily, low volume)"
B="https://rt.molit.go.kr"; CK="/tmp/molit.ck"
SIDO={"11":("11000","서울특별시"),"41":("41000","경기도"),"28":("28000","인천광역시")}
def curl(*a,t=60):
    return subprocess.run(["curl","-s","-m",str(t),"-b",CK,"-c",CK,"-A",UA,*a],capture_output=True)
def start():
    for k in range(6):
        r=curl("-o","/dev/null","-w","%{http_code}",B+"/pt/xls/xls.do?mobileAt=")
        if r.stdout==b"200": return True
        time.sleep(4+3*k)
    return False
def form(sd,kind,a,b):
    c,n=SIDO[sd]
    return U.urlencode(dict(srhThingNo="A",srhDelngSecd=kind,srhAddrGbn="1",srhLfstsSecd="1",sidoNm=n,sggNm="전체",emdNm="전체",loadNm="전체",areaNm="전체",hsmpNm="전체",mobileAt="",srhFromDt=a,srhToDt=b,srhNewRonSecd="",srhSidoCd=c,srhSggCd="",srhEmdCd="",srhRoadNm="",srhLoadCd="",srhHsmpCd="",srhArea="",srhFromAmount="",srhToAmount="",srhLrArea=""))
def get(sd,kind,a,b,out,tries=5):
    """kind 1=매매 2=전월세, 기간은 1년 이내. 성공하면 행 수."""
    q=form(sd,kind,a,b)
    for k in range(tries):
        r=curl("-o",out+".tmp","-w","%{http_code} %{content_type} %{size_download} %{exitcode}","-H",f"Referer: {B}/pt/xls/xls.do","-d",q,B+"/pt/xls/ptXlsCSVDown.do",t=600).stdout.decode()
        if r.startswith("200") and r.endswith(" 0") and os.path.exists(out+".tmp"):   # 끝까지 받은 것만
            h=open(out+".tmp","rb").read(400)
            if "실거래가".encode("cp949") in h or "실거래가".encode() in h or b'"' in h[:200] and b'<html' not in h.lower():
                os.replace(out+".tmp",out); return r
        print("  다시",sd,kind,a,b,r,flush=True); time.sleep(6+6*k); start()
    return None
if __name__=="__main__":
    print(start()); sd,k,a,b=sys.argv[1:5]; print(get(sd,k,a,b,f"{sd}_{k}_{a}_{b}.csv"))

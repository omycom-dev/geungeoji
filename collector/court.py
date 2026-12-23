"""법원경매정보: 목록(서울·경기·인천 아파트·주상복합, 앞으로 2주 매각기일)과 지난 7일 매각결과.
하루 몇 번, 몇 초에 한 번씩만 묻고 사이트가 거절하면 바로 멈춘다. 물건 상세(임차인 정보)는 읽지 않는다."""
import json,subprocess,sys,time,datetime as d,os
UA="GeungeojiBot/1.0 (+https://omycom-dev.github.io/geungeoji/; daily, low volume)"
BASE="https://www.courtauction.go.kr"
CK="/tmp/court.ck"; STOP=False
def call(path,body,tries=4,wait=4):
    global STOP
    if STOP: return None
    for k in range(tries):
        r=subprocess.run(["curl","-s","-m","90","-b",CK,"-c",CK,"-A",UA,"-H","Content-Type: application/json;charset=UTF-8","-H","Accept: application/json","-H",f"Referer: {BASE}/pgj/index.on","-w","\n%{http_code}","-d",json.dumps(body),BASE+path],capture_output=True,text=True).stdout
        t,_,s=r.rpartition("\n")
        if "차단" in t[:4000] and "dlt_srchResult" not in t: STOP=True; print("사이트가 거절했다. 이번에는 더 묻지 않는다",flush=True); return None
        if s=="200":
            try: return json.loads(t)
            except Exception: pass
        time.sleep(wait*(k+1)*2)
    return None
def start(): 
    for k in range(4):
        s=subprocess.run(["curl","-s","-m","40","-c",CK,"-A",UA,"-o","/dev/null","-w","%{http_code}",BASE+"/pgj/index.on"],capture_output=True,text=True).stdout
        if s=="200": return True
        time.sleep(6)
    return False
S0={k:"" for k in "rletDspslSpcCondCd rprsAdongSggCd rprsAdongEmdCd rdnmSdCd rdnmSggCd rdnmNo mvprpDspslPlcAdongSdCd mvprpDspslPlcAdongSggCd mvprpDspslPlcAdongEmdCd rdDspslPlcAdongSdCd rdDspslPlcAdongSggCd rdDspslPlcAdongEmdCd jdbnCd execrOfcDvsCd cortAuctnMbrsId aeeEvlAmtMin aeeEvlAmtMax lwsDspslPrcRateMin lwsDspslPrcRateMax flbdNcntMin flbdNcntMax objctArDtsMin objctArDtsMax mvprpArtclKndCd mvprpArtclNm mvprpAtchmPlcTypCd lafjOrderBy csNo dspslDxdyYmd fstDspslHm scndDspslHm thrdDspslHm fothDspslHm dspslPlcNm lwsDspslPrcMin lwsDspslPrcMax grbxTypCd gdsVendNm fuelKndCd carMdyrMax carMdyrMin carMdlNm sideDvsCd".split()}
def page(sd,usg,no,b,e,size=40):
    q=dict(S0,bidDvsCd="000331",mvprpRletDvsCd="00031R",cortAuctnSrchCondCd="0004601",rprsAdongSdCd=sd,cortOfcCd="B000210",lclDspslGdsLstUsgCd="20000",mclDspslGdsLstUsgCd="20100",sclDspslGdsLstUsgCd=usg,notifyLoc="on",pgmId="PGJ151F01",cortStDvs="2",statNum=1,bidBgngYmd=b,bidEndYmd=e)
    return call("/pgj/pgjsearch/searchControllerMain.on",{"dma_pageInfo":{"pageNo":no,"pageSize":size,"bfPageNo":"","startRowNo":"","totalCnt":"","totalYn":"Y","groupTotalCount":""},"dma_srchGdsDtlSrchInfo":q})
def listing(usgs=("20104","20111")):
    t=d.datetime.now(d.timezone(d.timedelta(hours=9))); b=t.strftime("%Y%m%d"); e=(t+d.timedelta(days=14)).strftime("%Y%m%d")
    out=[];ok=True
    for sd in ("11","41","28"):
        for u in usgs:
            no=1
            while True:
                j=page(sd,u,no,b,e); time.sleep(3)
                if not j or not j.get("data"): ok=False; print("실패",sd,u,no); break
                r=j["data"]["dlt_srchResult"]; tot=int(j["data"]["dma_pageInfo"]["totalCnt"] or 0)
                out+=r; print(sd,u,no,len(r),tot,flush=True)
                if len(r)<40 or no*40>=tot: break
                no+=1
    return out,ok
def results(usgs=("20104","20111")):
    """지난 7일 매각결과(낙찰·유찰). 하루 한 번이면 빠짐없이 모인다."""
    out=[];ok=True
    for sd in ("11","41","28"):
        for u in usgs:
            no=1
            while True:
                q={k:"" for k in "jdbnCd csNo rprsAdongSggCd rprsAdongEmdCd rdnmSdCd rdnmSggCd rdnmNo auctnGdsStatCd dspslAmtMin dspslAmtMax aeeEvlAmtMin aeeEvlAmtMax flbdNcntMin flbdNcntMax lafjOrderBy".split()}
                q.update(statNum="3",pgmId="PGJ158M01",cortStDvs="2",cortOfcCd="B000210",rprsAdongSdCd=sd,lclDspslGdsLstUsgCd="20000",mclDspslGdsLstUsgCd="20100",sclDspslGdsLstUsgCd=u)
                j=call("/pgj/pgjsearch/selectDspslSchdRsltSrch.on",{"dma_pageInfo":{"pageNo":no,"pageSize":40,"bfPageNo":"","startRowNo":"","totalCnt":"","totalYn":"Y","groupTotalCount":""},"dma_srchGdsDtlSrchInfo":q}); time.sleep(3)
                if not j or not j.get("data"): ok=False; print("실패",sd,u,no); break
                r=j["data"].get("dlt_srchResult") or []; tot=int(j["data"]["dma_pageInfo"]["totalCnt"] or 0); out+=r; print("결과",sd,u,no,len(r),tot,flush=True)
                if len(r)<40 or no*40>=tot: break
                no+=1
    return out,ok
def load(p,d):
    try: return json.load(open(p))
    except Exception: return d
def save(p,o):
    json.dump(o,open(p+".tmp","w"),ensure_ascii=False); os.replace(p+".tmp",p)
if __name__=="__main__":
    c,st=sys.argv[1],sys.argv[2]; print("시작",start(),flush=True)
    if c=="list": L,ok=listing(); (ok or len(L)>200) and save(st+"/court_list.json",dict(at=time.strftime("%Y-%m-%d %H:%M",time.gmtime(time.time()+32400)),ok=ok,L=L)); print(len(L),ok)
    if c=="results": L,ok=results(); L and save(st+"/court_result.json",dict(at=time.strftime("%Y-%m-%d %H:%M",time.gmtime(time.time()+32400)),ok=ok,L=L)); print(len(L),ok)

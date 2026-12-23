"""마지막 새로고침 결과를 STATUS.md 로 적는다. 하루 한 번 이 파일이 바뀌어 예약 작업이 쉬지 않는다."""
import json,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); D=R+'/out/data/'; c=json.load(open(D+'core.json')); j=json.load(open(D+'now.json')); v=json.load(open(D+'ver.json')); n=open(D+'cx.txt',encoding='utf8').read().count('\n')+1; b=c['bt']; k=j['cnt']
print(f"""# 마지막 새로고침

| 항목 | 값 |
|---|---|
| 새로고침 | {v['at']} |
| 실거래 기준일 | {c['v']} (마지막 계약일 {c['last']}) |
| 읽은 거래 | {c['rows']:,}건 |
| 단지 | {n:,}곳 |
| 시세 오차 | 절반은 {b['med']}% 안, 열에 여덟은 {b['p80']}% 안 (지난달까지 자료로 이달 거래 {b['n']:,}건을 맞혀 본 값) |
| 경매 목록 | {k['all']}건 확인, 실거래와 견준 것 {k['pair']}건, 실거래·시세보다 낮은 것 {k['cheap']}건 |
| 법원 자료 확인 | {j['court'].get('at','')} |
| 청약홈 자료 확인 | {j['apply'].get('at','')} |
| 쌓인 매각결과 | {k['res']}건 (낙찰 {k['won']}건) |""")

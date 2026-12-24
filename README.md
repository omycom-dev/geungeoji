# 근거지

지금 얼마짜리 급매가 있고 최근 실거래보다 얼마나 싼지 보여 주는 앱입니다. 서울, 경기, 인천 아파트를 다룹니다.

- 받기: https://omycom-dev.github.io/geungeoji/
- 설치 없이 보기: https://omycom-dev.github.io/geungeoji/app/

## 새로고침

`.github/workflows/daily.yml` 이 하루 세 번 자료를 새로 받습니다.

| 때 | 하는 일 |
|---|---|
| 아침 6시 17분 무렵 | 국토교통부 실거래(매매, 전월세)를 새로 받아 시세까지 다시 계산하고, 지금 나온 값도 확인 |
| 낮 1시 11분, 저녁 6시 37분 무렵 | 지금 나온 값(법원 경매, 청약홈 잔여세대)만 다시 확인. 아침 차례가 빠졌거나 실패한 날에는 실거래까지 대신 받음 |
| 매시 47분 무렵 | 위의 차례가 늦거나 빠졌는지 보고(`collector/due.py`), 밀린 일이 있을 때만 대신 함 |

GitHub가 예약을 몇 시간 늦게 보내거나 건너뛰는 때가 있어 매시 47분에 한 번씩 더 봅니다. 국토부나 법원 사이트가 열리지 않아 못 받은 것이 있으면 7분 뒤 한 번 더 받고, 그래도 안 되면 다음 47분 차례에 다시 받습니다(아침·낮·저녁마다 네 번까지). 법원 사이트가 요청을 거절한 때에는 다음 때까지 다시 묻지 않습니다. 결과는 [STATUS.md](STATUS.md)에 남습니다. 한 곳이라도 받지 못하면 지난 자료를 그대로 두고, 앱에는 마지막으로 확인한 때가 나옵니다.

## 폴더

| 폴더 | 내용 |
|---|---|
| `app/` | 앱 화면 (웹판과 안드로이드판이 같은 것을 씀) |
| `site/` | 내려받는 페이지, 설치 파일, 개인정보 안내 |
| `collector/` | 자료를 받고 시세를 계산하는 프로그램. `daily.py full` 또는 `daily.py now` |
| `geo/` | 동 경계, 역과 생활시설, 단지 정보 (자주 바뀌지 않는 자료) |
| [`land` 가지](https://github.com/omycom-dev/geungeoji/tree/land) | 낮 지도 조각(위성사진, 땅 높이, 건물, 길)을 나눠 담은 묶음. 누리집을 묶을 때 `collector/land.py`가 `land/` 로 풀어 놓음 |

## 고쳐서 올리기

1. `app/`, `site/`, `collector/`, `geo/` 를 한 묶음(`in-00`, `in-01` …)으로 만들어 맨 위 폴더에 올리면 `올린 묶음 풀기` 작업이 풀어 놓습니다.
2. `날마다 새로고침` 작업을 `site` 로 돌리면 화면이 바로 바뀝니다.
3. `휴대폰에서 열어 보기` 작업은 가상 안드로이드 휴대폰에 설치 파일을 깔고 눌러 보며 화면을 찍어 `phone-…` 가지에 올립니다. (`site`: 내려받기까지, `more`: 알림·위젯·공유, `v5`: 낮 지도와 새 화면)
4. 지도 조각은 거의 바뀌지 않습니다. 새로 만들면 다른 폴더 이름으로 올려야 합니다. 앱이 한 번 받은 조각을 휴대폰에 두고 다시 쓰기 때문입니다.

설치 파일을 만드는 원본과 서명 열쇠는 여기에 없습니다.

## 자료를 받는 예의

- 이름을 밝히고(`GeungeojiBot`), 몇 초에 한 번씩만, 하루 몇십 번 안에서 묻습니다.
- 사이트가 거절하면 그 자리에서 멈추고 다시 묻지 않습니다.
- 법원 경매 목록의 비고 원문, 사람 이름, 호수는 저장하거나 싣지 않습니다. 위험 신호의 종류만 남깁니다.
- 중개 매물 사이트의 목록은 가져오지 않습니다.

## 출처

- 실거래가: 국토교통부 실거래가 공개시스템
- 경매: 대한민국 법원 법원경매정보
- 잔여세대 공고: 한국부동산원 청약홈
- 단지 정보: K-apt 공동주택관리정보시스템
- 동 경계: 국가공간정보포털, 공공데이터포털
- 역, 학교, 공원 위치(`geo/ov.json.xz`): © OpenStreetMap 기여자, Overture Maps Foundation. [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)을 따릅니다.
- 지도의 건물, 길, 물, 공원: © OpenStreetMap 기여자, Overture Maps Foundation, 동아시아 건물 자료(Shi 외 2023, [doi:10.5281/zenodo.8174931](https://doi.org/10.5281/zenodo.8174931), CC BY 4.0). `land` 가지의 모양 자료는 ODbL 1.0으로 쓸 수 있습니다.
- 지도의 위성사진: Contains modified Copernicus Sentinel data 2026.
- 지도의 땅 높이: Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- 글꼴: Wanted Sans (SIL OFL 1.1, `app/OFL.txt`)

앱의 코드와 그림에 대한 권리는 만든 이에게 있습니다. 시세는 어림값이고 투자 권유가 아닙니다. 위 기관들과 관계없는 개인이 만든 앱입니다.

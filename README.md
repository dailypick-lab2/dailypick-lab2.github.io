# 🧮 데일리픽 계산기 (dailypick-calc)

검색 유입과 구글 애드센스 승인·수익화를 위한 **정적 HTML/CSS/JS 웹사이트**입니다.
빌드 도구나 백엔드 없이 그대로 GitHub Pages / Cloudflare Pages에 올리면 바로 동작합니다.

- 운영자: **데일리픽 연구소**
- 문의: **dailypick_lab1@naver.com**
- 배포 URL: <https://dailypick-lab2.github.io/>
- 기준일: **2026-12-20** (제도 변경 시 본문·계산 로직·`sitemap.xml`의 lastmod를 함께 갱신하세요)

## 폴더 구조

```
websites/dailypick-calc/
├── index.html            # 홈 (계산기 8종 카드, 주요 변경 요약)
├── kpass.html            # ① 모두의카드(K-패스) 교통비 환급 계산기
├── ev-subsidy.html       # ② 2027 전기차·테슬라 보조금 & 실구매가 계산기
├── capital-gains.html    # ③ 부동산 양도소득세 간편 계산기
├── loan-interest.html    # ④ 대출 이자 & 원리금 계산기
├── card-deduction.html   # ⑤ 연말정산 카드 소득공제 시뮬레이터
├── stock-average.html    # ⑥ 주식 물타기(평단가) & 목표 수익률 계산기
├── overseas-stock-tax.html # ⑦ 해외주식 양도소득세 계산기
├── dividend-compound.html  # ⑧ 배당금·복리 투자 시뮬레이터
├── about.html            # 소개
├── privacy.html          # 개인정보처리방침 (쿠키·구글 애드센스 안내 포함)
├── contact.html          # 문의 (이메일)
├── 404.html              # GitHub Pages 404 페이지
├── robots.txt
├── sitemap.xml
├── assets/
│   ├── css/style.css
│   ├── favicon.svg
│   └── js/
│       ├── site.js       # 공용 UI(메뉴 토글, 숫자 포맷)
│       ├── calc-kpass.js
│       ├── calc-ev.js
│       ├── calc-capital.js
│       ├── calc-loan.js
│       ├── calc-card.js
│       ├── calc-stock-avg.js
│       ├── calc-overseas-tax.js
│       └── calc-dividend.js
├── tests/                # 로컬 검증용 (배포 대상 제외 — .gitignore 처리)
│   ├── run-tests.js
│   ├── run-tests-quickjs.py
│   └── run-browser-checks.py
├── .nojekyll
└── .gitignore
```

## 로컬에서 확인하기

```bash
cd websites/dailypick-calc
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/ 접속
```

계산 로직 테스트 (Node.js가 있으면 `node tests/run-tests.js`, 없으면 Python QuickJS 러너):

```bash
python3 tests/run-tests-quickjs.py
# ALL PASSED: 250 passed, 0 failed

# 브라우저 검증 (로컬 HTTP 서버 + Playwright, 캐시된 브라우저 라이브러리 사용)
PLAYWRIGHT_BROWSERS_PATH="$PWD/../../.cache/ms-playwright" \
LD_LIBRARY_PATH="$PWD/../../.cache/browserlibs/root/usr/lib/x86_64-linux-gnu:$PWD/../../.cache/browserlibs/root/lib/x86_64-linux-gnu" \
python3 tests/run-browser-checks.py
# ALL PASSED: 224 passed, 0 failed
```

## 배포 (GitHub Pages)

- 저장소: `https://github.com/dailypick-lab2/dailypick-lab2.github.io` (PUBLIC)
- 이 폴더의 내용을 저장소 **루트(`main` 브랜치)** 에 올립니다. `tests/`는 `.gitignore`로 제외됩니다.
- 저장소 Settings → Pages → Source: **Deploy from a branch / main / (root)**.
- 커밋 작성자: `데일리픽 연구소 <dailypick_lab1@naver.com>` (실명·본계정 노출 방지).
- 도메인을 바꾸면 `canonical`, `og:url`, JSON-LD, `sitemap.xml`, `robots.txt`의 `https://dailypick-lab2.github.io`를 새 도메인으로 한 번에 바꾸세요:

```bash
grep -rl "dailypick-lab2.github.io" . --exclude-dir=tests | xargs sed -i 's#https://dailypick-lab2.github.io#https://새도메인#g'
```

## 구글 애드센스 승인·수익화 체크리스트

1. 사이트가 HTTPS로 공개된 뒤 [Google AdSense](https://www.google.com/adsense/)에 `dailypick_lab1@naver.com`으로 사이트를 등록합니다.
2. 승인용 코드는 각 HTML 파일 `<head>` 안의 아래 주석을 풀고 `ca-pub-XXXXXXXXXXXXXXXX`를 발급받은 게시자 ID로 바꿉니다 (또는 AdSense가 안내하는 `ads.txt`·메타 코드 사용):
   ```html
   <!-- 애드센스 코드: 승인 후 아래 주석을 풀고 ca-pub-XXXXXXXXXXXXXXXX를 본인 게시자 ID로 바꾸세요.
   <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>
   -->
   ```
3. 광고 단위 코드는 각 페이지의 `<aside class="ad-slot">` 안에 붙여넣습니다. 비어 있으면 CSS(`.ad-slot:empty`)로 자리를 차지하지 않습니다.
4. 게시자 ID를 받은 뒤 루트에 `ads.txt`를 만듭니다:
   ```
   google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
   ```
5. 승인 전에는 계산기마다 1,000자 이상의 사용법·기준·절세 팁·FAQ가 본문에 있는지 확인하세요(모든 계산기 페이지에 작성되어 있음).

## 계산 로직 요약 (기준일 2026-12-20)

| 계산기 | 핵심 기준 |
| --- | --- |
| 모두의카드(K-패스) | 2026년 10월 이용분~ 현행: 일반·청소년 20%, 청년·어르신·2자녀·제대군인(서울, 2027.1.1~) 30%, 3자녀 이상 50%, 저소득 53.3%. 정액형 기준금액 4개 권역 × 3개 유형군. 기본형·일반형·플러스형 중 최대 자동 적용. 2027년 환급률·기준금액은 공고 전 |
| 전기차·테슬라 보조금 | 2026년 확정: 가격 5,300만 미만 100%·8,500만 미만 50%, 국비 중·대형 최대 580만, 개소세 300만·취득세 140만 한도. 2027년: 예산 2조 1,403억·43만 대 확정, 가격 기준 5,000만/8,000만(예고), 개소세 200만(통과), 취득세 70만(정부안, 미확정) |
| 양도소득세 | 1주택 12억 이하 비과세, 초과분 안분, 장특공제 표1(연 2%·최대 30%)/표2(보유·거주 각 연 4%·최대 80%), 기본세율 6~45%, 단기 70/60%, 다주택 중과(2026.5.10~, 조정대상지역 +20%p/+30%p), 2027년 10년 거주·30억 이하 1주택 기본공제 2,500만 |
| 대출 이자 | 원리금균등·원금균등·만기일시, 연 금리 ÷ 12 월 단리, 연차별 스케줄 |
| 카드 소득공제 | 총급여 25% 문턱, 신용 15%·체크/현금 30%·전통시장 40%·대중교통 40%(2026년 사용분까지)·문화체육 30%, 기본한도 300만/250만 + 자녀 가산, 추가한도 300만/200만(2026) → 200만/100만(2027), 2027년 대중교통 40% 폐지 |
| 주식 물타기 | 새 평단가 = (기존 평단가×수량 + 추가 매수금액) ÷ 총 보유수량, 추가 투자금÷단가로 수량 자동 계산, 본전 도달 상승률 = (새 평단가÷현재가−1)×100, 목표 매도가 수익금·수익률, 원화/달러 지원(수수료·세금 미반영) |
| 해외주식 양도소득세 | 양도가−취득가−필요경비(또는 총 매도차익), 다른 종목 손실 차감(손익통산), 기본공제 250만 원, 양도소득세 20% + 지방소득세 2% = 22%, 다음 해 5월 신고 |
| 배당금·복리 | 월 단위 복리(매월 초 적립), 연 배당률·성장률÷12, 배당소득세 15.4%(14%+1.4%) 반영 여부, 배당 재투자(복리)/현금 수령, 연차별 요약표, 기간 1~60년 |

## 주의

- 모든 계산 결과는 참고용 추정치입니다. 실제 신고·신청 전 각 기관의 최신 공고와 상담으로 확인하세요.
- 사이트에는 이용자 실명·본계정·개인정보를 넣지 않았습니다. 계산기 입력값은 서버로 전송되지 않습니다.

# Yonsei Research Snapshot: 최신 연구토픽서비스

연세대학교 도서관 학술정보서비스팀이 SciVal(Scopus) 데이터로 발행하는 **최신 연구토픽서비스(Top Topics)** 웹페이지입니다.
기존 LibGuides(예: `YRS-TOPTOPIC4`)와 같은 구성(소개 · 전세계 연구현황 · 국내 연구현황 · 관련 데이터베이스)을 GitHub Pages로 제공합니다.

## 구성

```
index.html              발행 목록 (data/issues.json)
no.4/                   호별 페이지 (data/issue-04.json) — 예전 주소 issue.html?no=4 도 자동 이동
assets/                 style.css, app.js, 로고
data/                   호별 요약 데이터(JSON) — 원본 엑셀은 올리지 않음
tools/extract-scival.ps1  SciVal 엑셀 → JSON 추출
tools/serve.ps1           로컬 미리보기 서버
```

## 새 호 발행 절차

1. SciVal에서 해당 Topic Cluster 자료를 엑셀로 추출합니다 (호 #4 엑셀과 같은 export 구성).
2. JSON을 만듭니다 (PC에서 PowerShell):

   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\extract-scival.ps1 -Xlsx "C:\...\Scival 자료 추출(TC.xxx).xlsx" -Issue 5 -Description "토픽 한 줄 설명" -YonseiDocTypes "Article & Review=00;Conference paper=00;Books & book chapters=0"
   ```

   - `data/issue-05.json`이 생기고 `data/issues.json` 목록이 갱신됩니다.
   - 표는 시트 이름이 아니라 SciVal의 **Data set 이름**으로 찾습니다. 빠진 자료가 있으면 마지막에 "확인 필요"로 표시됩니다.
3. 미리보기: `powershell -ExecutionPolicy Bypass -File tools\serve.ps1` 실행 후 http://localhost:8765/
   - (선택) 학문분야별 논문 목록: SciVal Topic Cluster의 Publications 목록을 CSV로 내려받아 실행 → `data/issue-05-papers.json` (분야별 FWCI 상위 50편, Scopus 링크). 이 파일이 있으면 전세계 > 학문분야별 표의 논문 수를 눌러 목록을 볼 수 있습니다.

     ```powershell
     powershell -ExecutionPolicy Bypass -File tools\extract-papers.ps1 -Csv "C:\...\Publications_in_..._TC.xxx_....csv" -Issue 5
     ```
   - (선택) 국내·연세대학교 논문 목록: SciVal에서 대한민국 / 연세대학교 × 해당 Topic Cluster 논문을 각각 CSV로 내려받아 실행 → `data/issue-05-korea-papers.json`, `data/issue-05-yonsei-papers.json` (전체 논문, FWCI·인용·최신순 정렬, Scopus 링크). 국내 연구현황의 각 Summary 논문 수를 누르면 열립니다.

     ```powershell
     powershell -ExecutionPolicy Bypass -File tools\extract-yonsei-papers.ps1 -Csv "C:\...\TC.xxx_SOUTH_KOREA_....csv" -Issue 5 -Key korea
     powershell -ExecutionPolicy Bypass -File tools\extract-yonsei-papers.ps1 -Csv "C:\...\TC.xxx_연세대학교_....csv" -Issue 5
     ```
   - Scopus Sources 저널 링크 중 Scopus 출처 페이지가 없는 것(예: ACM International Conference Proceeding Series)은 JSON의 `id`를 비워 링크를 뺍니다.
4. GitHub 저장소에 `data/issue-05.json`, `data/issue-05-papers.json`, `data/issues.json`, 그리고 스크립트가 만든 `no.5/index.html`(저장소의 `no.5` 폴더)을 업로드하면 몇 분 뒤 `…/yrs-toptopics/no.5/` 주소로 열립니다.

### 홍보 포스터 이미지 (800×1455 PNG)

`poster.html?no=5`가 같은 JSON으로 포스터를 그립니다. 미리보기 서버를 켠 상태에서:

```powershell
powershell -ExecutionPolicy Bypass -File tools\render-poster.ps1 -Issue 5
```

→ `posters/YRS_TopTopics_05.png` (Chrome 헤드리스로 렌더링). 직접 만든 포스터를 쓸 때는 그 PNG를 같은 이름으로 저장하면 됩니다. 이 파일을 저장소 `posters/` 폴더에 올리면 호별 페이지의 **분석 대상과 방법** 맨 끝에 자동으로 표시됩니다.

### 엑셀에 필요한 SciVal export

| 페이지 항목 | SciVal Data set |
|---|---|
| Summary (논문수, FWCI, 인용수, 국제협력, PP) | Summary metrics |
| 전세계·국내·연세대 비교 (상위10% 논문, 상위25% 저널 등) | Scholarly Output vs Field-Weighted Citation Impact vs … |
| 연도별 논문수·FWCI | Multiple Metrics |
| 학문분야별 발행현황 | Publications by Subject Area |
| 학술지 등급(Q1–Q4) | Publications by CiteScore quartile |
| Scopus Sources | Top 100 Scopus sources, by Scholarly Output |
| 국가별 연구성과 | Top 100 countries & regions, by Scholarly Output |
| Topics in this Topic Cluster | Topics within Topic Cluster |
| 주요 연구 키워드 | Keyphrase analysis |
| 국내 상위 TOPIC / 연세대 Topics | All Topics by Scholarly Output (국가·기관 엔티티) |

연세대 논문 유형 구성(Article & Review 등)은 엑셀에 없어서 `-YonseiDocTypes`로 직접 넣습니다.

## 데이터 출처

SciVal (Scopus), © Elsevier B.V. 원본 export 파일은 저장소에 포함하지 않으며, 페이지에는 요약 수치만 게시합니다.

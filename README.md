# AQMA 연구실 홈페이지 운영

이 사본은 연구실이 소유한 GitHub 조직에서 운영할 수 있습니다. 방문자가 보는 화면은 `public/`에 들어 있습니다. 한글·영어, 3D 소재 지도와 반응 시뮬레이션, 논문 검색, 연도별 동향, JIF·mrnIF가 브라우저에서 작동합니다. OpenAI 계정이나 API 키를 사용하지 않습니다.

## 처음 게시할 때

비공개 저장소로 검토하는 동안에는 GitHub Pages 배포와 주간 논문 갱신 작업이 대기합니다. GitHub Free에서 게시할 공개 저장소로 전환하고 Pages를 설정하면 아래의 배포 절차를 진행할 수 있습니다.

1. 교수님과 연구실 운영 담당자를 GitHub 조직의 소유자로 지정합니다. 둘은 각자 계정으로 로그인합니다. 처음 배포하고 주간 일정을 활성화할 때에는 졸업 후에도 연구실을 운영할 담당자가 진행하는 편이 좋습니다.
2. GitHub Free로 게시할 때는 이 저장소를 공개로 전환합니다. 홈페이지 파일은 이미 저장소에 있으며, `.github/workflows/pages.yml`, `maintenance/`, `public/`이 나란히 있습니다. 엑셀 원본은 연구실 드라이브에 보관합니다.
3. 저장소의 **Settings → Pages → Build and deployment → Source**에서 **GitHub Actions**를 선택합니다. **Actions → AQMA website → Run workflow**로 기본 브랜치를 한 번 배포합니다. 만약 예약 작업에 쓰기 권한이 제한되어 있다면 조직 관리자에게 이 저장소의 워크플로가 공개 논문 데이터 파일의 변경분을 커밋할 수 있게 해달라고 요청합니다.
4. 실행 결과에 나온 홈페이지 주소에서 한영 전환, 논문 한 편의 JIF와 3D 시뮬레이션을 확인합니다. 원하는 학교 주소의 사용 가능 여부를 정보인프라팀에서 확인한 뒤, GitHub 저장소의 **Settings → Pages → Custom domain**에 그 주소를 입력합니다. 학교의 한양인 포털 **신청 → 정보인프라 → 도메인 신청**에서 CNAME의 대상을 조직의 `조직이름.github.io`로 신청합니다. 경로명은 넣지 않습니다. 담당 교수 또는 부서 책임자가 결재하고 학교에서 DNS를 등록한 후, Pages에서 인증서 발급 상태와 **Enforce HTTPS**를 확인합니다.
5. 새 주소와 논문 갱신이 정상인 것을 확인한 뒤 이전 ChatGPT Sites의 주간 갱신 작업을 종료하고 필요에 따라 기존 배포를 내립니다. 그래야 기존 계정에 연결된 운영도 정리됩니다.

## 논문 엑셀 다운로드

논문 아카이브의 **엑셀 다운로드**를 누르면 현재 검색 결과 전체를 연도별 시트로 받습니다. 전체 목록을 받으려면 **초기화**를 먼저 누릅니다. 한·영 화면에 맞춰 열 이름이 바뀌며, 논문 번호와 연도는 홈페이지를 따릅니다. 저자 수를 앞에 표시하고 첫 저자만 굵게 표시합니다.

- 발표월은 해당 연도의 인쇄판, 온라인판, 그 밖의 발행일 순으로 확인합니다. 월이 불분명하면 연도만 표시합니다.
- 저널 색인은 [2026년 저널 목록](https://www.niic.nsc.ru/phocadownload/publications/2025/JCR_JournalImpactFactor_2026.pdf)의 ISSN을 대조한 값입니다. 색인을 누르면 근거 페이지로 이동합니다. 게재 당시 등재 여부가 필요한 경우 별도 확인해야 합니다. 새 저널은 근거가 확인되면 `public/data/publication-details.js`의 `indexes`에 색인과 쪽 번호를 추가합니다.
- 지원기관명은 Crossref와 OpenAlex의 공개 등록 정보에서 추렸습니다. 과제번호와 개인명은 제외합니다. 기관이 확인되지 않은 경우 원문 사사를 확인하세요. 미등록 IF·mrnIF는 빈칸입니다. 중복 DOI나 게재 철회 표기가 있는 자료는 실적 제출 전에 확인하세요.
- 주간 업데이트는 2026년부터의 논문과 엑셀용 서지정보를 `public/data/publication-updates.js`에 저장합니다. 연도별 파일은 내려받을 때 브라우저에서 작성됩니다. 확인된 기존 자료는 `public/data/publication-details.js`에 있습니다.
- 내보내기 코드를 고치면 저장소 루트의 개발 환경에서 `npm install --no-save --package-lock=false fflate@0.8.2 esbuild@0.25.12` 후 `npx esbuild maintenance/publication-export.mjs --bundle --format=iife --global-name=AQMA_EXPORT --target=es2022 --minify --legal-comments=inline --outfile=public/publication-export.js`로 다시 빌드합니다.

## 새 논문은 매주, 지표는 매년

**논문**은 매주 월요일 오전 9시(한국시간)로 예약했습니다. GitHub 사정에 따라 실제 실행이 지연될 수 있습니다. OpenAlex에서 김기현 교수의 논문을 조회하고 기존 번호·DOI·제목을 대조한 뒤 한국어·영어 화면의 공통 데이터를 갱신합니다. 저널에 등록된 지표는 자동으로 붙습니다. 조회에 실패하면 이전 배포를 계속 사용합니다. 무료 OpenAlex 키가 있는 경우 저장소의 **Secrets and variables → Actions**에 `OPENALEX_API_KEY`로 추가할 수 있습니다. 유료 OpenAlex 상품을 설정할 필요는 없습니다.

공개 저장소에 60일간 활동이 없으면 GitHub가 예약 실행을 중지할 수 있습니다. 홈페이지는 계속 열립니다. 담당자는 **Actions → AQMA website → Enable workflow**로 재개할 수 있으며, **Run workflow**에서 논문 갱신을 선택하면 즉시 조회합니다.

**저널 지표**를 고칠 때는 연구실 드라이브의 기존 엑셀에서 ‘저널 IF’ 시트의 JIF·JCR 분야·순위·저널 수를 수정하고 B2에 적용할 연도를 기재합니다. ZIP을 풀어 둔 컴퓨터에서 `maintenance/metrics.html`을 열어 저장한 엑셀을 선택합니다. **공개용 지표 파일 저장**을 눌러 받은 `journal-metrics.js`로 저장소의 `public/data/journal-metrics.js`를 교체하고 커밋합니다. 배포 후 관련 논문에 수치가 적용됩니다. 변환은 컴퓨터 안에서 이루어지며, 실제 게시 권한은 연구실 저장소에서 관리합니다.

## 한 번만 올리는 경우

정기 갱신이 필요 없는 사본은 `public/` 안의 파일만 일반 정적 웹 호스팅에 올리면 됩니다. 서버의 첫 파일은 `index.html`입니다. 이 방법에서는 올린 시점의 논문과 지표가 표시됩니다. 오프라인 미리보기도 `public/index.html`을 열면 됩니다.

## 졸업 인수인계

- 연구실 조직의 소유자 두 명, 학교 도메인 책임자와 실무 담당자를 기록해 두고 인원이 바뀔 때 갱신합니다. 학교 도메인의 기본 사용 기간은 3년이며 한양인 포털에서 연장합니다.
- 후임자가 자신의 계정으로 주간 갱신 결과를 확인하고 지표 파일을 반영할 수 있는지 확인합니다. 개인 계정의 접근 권한은 인수인계 후 연구실에서 관리합니다.
- GitHub Free 공개 저장소의 Pages와 표준 GitHub Actions 실행 환경을 사용하는 구성입니다. 학교 주소 연결, 방문 및 자동 갱신에 OpenAI 크레딧이 사용되지 않습니다. GitHub Pages에는 서비스 이용 한도가 있습니다.

[GitHub Pages 이용 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [GitHub Actions 요금](https://docs.github.com/en/billing/concepts/product-billing/github-actions) · [예약 작업 재개 방법](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows) · [OpenAlex 이용 안내](https://help.openalex.org/api/) · [한양대 외부 도메인 연결](https://site.hanyang.ac.kr/web/it/cert4) · [한양대 도메인 관리 내규](https://portal.hanyang.ac.kr/weblinks/huas/infr/hydomain_bylaws.pdf)

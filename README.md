# (주)동성건설 웹사이트 운영 안내

[GitHub Pages에서 열기](https://eumditravel-oss.github.io/sample_site2/) · [검색 정보 확인](https://eumditravel-oss.github.io/sample_site2/?seo=1) · [사이트맵](https://eumditravel-oss.github.io/sample_site2/sitemap.xml) · [RSS](https://eumditravel-oss.github.io/sample_site2/rss.xml)

토목·건축·외부시설의 사업 범위와 프로젝트 발주 전 검토 자료를 안내하는 Vite와 React 기반 정적 사이트입니다. 배포 대상은 `dist/public`입니다. 현재 상호와 사진은 확인용이며 업체 실적, 수신처, 정책 문안의 승인이 필요합니다.

## 설치와 검수

배포 환경은 Node.js 22와 pnpm 11.19.0입니다. 저장소 루트에서 `pnpm install` 후 `pnpm dev`로 개발 서버를 시작합니다. 아래 명령은 PowerShell에서 GitHub Pages의 하위 경로까지 포함해 확인합니다.

```powershell
pnpm check
pnpm test
$env:GITHUB_ACTIONS = "true"
pnpm build
pnpm seo:audit
pnpm test:browser
```

- 브라우저 검사는 빌드 폴더에 임시 로컬 서버를 띄웁니다. `CHROME_BIN`으로 설치된 Chrome 또는 Chromium 경로를 지정할 수 있습니다. 빠른 검사는 `node scripts/verify-site.mjs --quick`으로 실행합니다. Playwright에 맞는 엔진이 설치돼 있으면 `BROWSER_ENGINE`을 `webkit` 또는 `firefox`로 바꿀 수 있습니다.
- `pnpm seo:audit`는 HTML·내부 링크·앵커·이미지·메타데이터·JSON-LD·피드·404와 gzip 기준 용량을 검사합니다. 브라우저 검사는 메뉴, 화면 회전, 키보드 초점, 스크립트 비활성화, 초안 복사와 오류 복구를 확인합니다. 실제 기기의 키보드·안전 영역·확대·접힘 확인은 별도로 진행합니다.
- `main`에 반영하면 GitHub Actions가 잠금 파일 기반 설치, 타입, 기본 소스 검사, 빌드, 정적 감사와 Chrome 브라우저 검사를 통과한 빌드만 Pages에 게시합니다. 전체 화면 크기 검사는 반영 전에 로컬에서 수행합니다. 문제가 생기면 이전의 정상 커밋을 기준으로 수정 후 재배포하고, 주소 및 CSS·JS 응답을 재확인합니다.

## 정식 운영 전

1. `client/src/config/company.ts`에서 승인된 법인명과 대표 연락처, 상담 시간, 지역, 개인정보 담당 부서와 보관 안내를 반영합니다. 공개할 수 있는 값만 넣습니다. 업체 식별 자료를 대조한 후 `identityVerified`를 설정합니다. 상호 변경 시 코드, 원본 로고, 공유 이미지와 기본 HTML의 표기도 함께 검색합니다.
2. 시공 범위와 문의 예시, 사진 및 로고 권리를 확인한 뒤 `contentApproved`, `mediaApproved`를 설정합니다. 실적을 추가할 때는 업체의 수행 범위와 게시 권한을 확인하고 날짜와 수치의 근거를 보관합니다.
3. `client/src/pages`의 `Privacy.tsx`, `Terms.tsx`, `EmailPolicy.tsx`에 실제 승인 문안을 적용합니다. 시행일과 보관 안내를 대조하고 `policyEffectiveDate`, `policiesApproved`를 설정합니다. 현재 표시되는 `PolicyPreview.tsx`는 이용 방식과 검토 상태를 설명합니다.
4. 문의 화면은 브라우저 메모리에서 초안을 정리합니다. 복사하거나 기기 메일 앱으로 옮긴 뒤 작성자가 직접 발송합니다. 수신 이메일이 미정이면 받는 사람 칸이 비어 있습니다. 새로고침으로 초안이 사라질 수 있습니다. 자동 접수 기능이 필요하면 승인된 수신 시스템과 접근 권한, 스팸 방지, 오류 처리, 보존·삭제 절차를 먼저 설계하고 CSP와 고지를 함께 갱신합니다.
5. `pnpm launch:check`는 정식 운영에 필요한 설정을 별도로 확인합니다. 미확정 항목이 있으면 종료 코드 1을 반환합니다. 통과 후 실제 수신처와 합의한 테스트, 약관 검토, 전화와 지도 연결 확인을 마칩니다.

## 방문자가 입력한 내용과 오류 복구

- 작성한 내용은 열린 탭에서만 유지됩니다. 개인정보 안내를 확인하고 돌아오면 입력과 선택이 유지됩니다. 파일 저장과 삭제는 각각 확인 절차를 거칩니다. 저장한 텍스트 파일과 클립보드는 양식에서 지워도 기기에 남습니다.
- 실행 파일을 불러오지 못하면 정적 HTML과 메뉴, 다시 불러오기 버튼을 제공합니다. 복구 스크립트와 해당 스크립트의 CSP 해시는 빌드 시 함께 생성합니다. 빌드가 끝난 HTML은 별도로 편집하지 않습니다.
- 브라우저 검사는 일부 요청을 의도적으로 차단합니다. 모바일 이미지 대체, 검색 진단 도구 실패, 키보드 메뉴와 초안 복귀, 파일 저장 및 삭제, 공유 링크를 확인합니다. 실제 문의는 발송하지 않습니다.

## 검색과 콘텐츠

- `client/src/config/seo.ts`에서 제목, 설명, 대표 주소, 색인 설정, 공유 이미지, Google·네이버·Bing의 공개용 소유 확인 메타 값을 관리합니다. 비밀 키나 계정 정보는 저장하지 않습니다. `?seo=1`로 진단 도구를 열고 닫기 또는 `?seo=0`으로 해제합니다.
- `client/src/data/guides.ts`에서 프로젝트 가이드 3개의 질문, 준비 자료와 예시를 수정합니다. 새 경로는 `App.tsx`와 SEO 설정, 내부 링크와 브라우저 테스트에도 추가합니다. 사업 부문, 소식과 프로젝트는 `client/src/data/areas.ts`, `news.ts`, `projects.ts`에서 관리합니다.
- `scripts/prerender.mjs`가 27개 경로의 HTML 및 본문, 404, RSS, 사이트맵(13개 대표 주소)을 생성합니다. 별칭 주소는 대표 URL을 가리키고 정책과 404는 색인에서 제외합니다. 구조화 데이터는 WebSite와 WebPage, 하위 페이지의 BreadcrumbList와 개별 안내 글의 Article을 포함합니다. 업체 식별 승인 후 Organization 또는 주소가 있는 경우 GeneralContractor가 추가됩니다.
- 게시글은 고유한 `slug`와 확인 목록을 지정하고 App.tsx에 같은 경로를 추가합니다. 기존 id는 게시판 바로가기와 RSS 식별자에 사용하므로 유지합니다. 공개일은 확인된 경우에만 입력합니다.
- 도메인 이전 시 GitHub Pages의 도메인·DNS·HTTPS를 확인하고 저장소 Actions 변수 `VITE_SITE_URL`에 전체 HTTPS 주소와 경로를 넣어 다시 빌드합니다. 로컬에서도 빌드 프로세스 환경 변수로 지정합니다. 이전 주소의 이동 규칙과 새 대표 주소, 사이트맵 및 자산 경로를 확인합니다. 프로젝트 하위 경로의 `robots.txt`는 [호스트 루트의 규칙](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec)을 대신하지 않습니다.
- 최종 도메인 소유권을 확인한 뒤 [Google Search Console](https://search.google.com/search-console/)과 [네이버 서치어드바이저](https://searchadvisor.naver.com/)에서 사이트맵과 대표 URL 수집 상태를 확인합니다. 게시나 검사 통과로 노출 또는 AI 답변 인용이 보장되지는 않습니다. [Google 검색의 AI 기능 안내](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)를 참고해 검증된 업체 고유 자료를 본문에 유지합니다.

## 이미지와 글꼴

첫 화면용 AVIF와 WebP 대체 이미지, 자체 호스팅 WOFF2, 이미지 크기 목록을 저장소에 포함합니다. 일상적인 빌드에는 별도 이미지 변환기가 필요 없습니다. 원본 사진이나 한글 문구를 바꿀 경우 아래 명령으로 해당 파일을 다시 생성하고 변경된 결과물을 함께 반영합니다. Python 의존성은 별도 가상 환경을 권장합니다.

```powershell
Set-Location scripts/media
npm install --workspaces=false --no-package-lock
npm run encode
python -m pip install "fonttools[woff]==4.69.1"
python fonts.py
Set-Location ../..
```

새 사진은 `client/public/field-숫자.jpg` 형식으로 준비하고 도구의 출력 크기를 확인합니다. 세로 화면 자르기와 대체 텍스트도 확인합니다. 글꼴 라이선스는 `client/public/fonts`에 동봉합니다. 변환 후 위의 검수 명령을 다시 실행합니다.

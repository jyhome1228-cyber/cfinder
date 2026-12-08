# C-Finder 관리자 서버

공개 GitHub Pages의 문의는 메일 초안 방식입니다. 별도로 실행하는 관리자 서버에서 조직 계정 로그인, 사이트 설정 저장, 문의 CSV 내보내기, 로그아웃을 사용할 수 있습니다. 운영 인증 서비스, 실제 문의 접수, 통계 수집은 아직 연결 전입니다.

## 비공개 서버 실행

1. Node.js 22 이상과 전용 PostgreSQL 데이터베이스를 준비합니다. 저장소 루트에서 `npm ci`로 의존성을 설치합니다.
2. 새 데이터베이스에서 마이그레이션 소유자 계정으로 `backend/schema.sql`, `002-consultation-analytics.sql`, `003-events-content.sql`, `004-operations.sql`, `005-initialize-settings.sql`, `006-auth.sql`을 순서대로 적용합니다. 기존 DB에서는 적용 기록을 확인해 누락분만 실행합니다.
3. 전용 그룹 `cfinder_admin_runtime`과 비소유 애플리케이션 로그인 역할을 준비합니다. 그룹 생성·멤버십 예시는 `backend/007-runtime-access.sql`에 있습니다. 소유자 계정으로 해당 SQL을 적용한 후 서버에는 애플리케이션 역할의 DB 연결 문자열을 설정합니다.
4. 조직 OIDC 제공자에 기밀 클라이언트를 등록합니다. 인증 방식은 Authorization Code, PKCE S256, `client_secret_basic`을 사용합니다. 콜백은 관리자 도메인의 `/api/auth/callback`입니다. 조직에서 MFA를 요구하는 정책을 적용하고 ID 토큰이 발급하는 해당 정책의 `acr`와 관리자의 `sub`를 확인합니다.
5. 서버 환경에 아래 값을 설정한 후 `npm run start:admin`을 실행합니다. 운영 HTTPS 프록시에서 전용 관리자 호스트를 이 서비스로 연결합니다. 관리자 화면과 API는 같은 출처를 사용합니다. 서버는 기본적으로 `127.0.0.1:8080`에서 대기합니다.

| 환경 변수 | 설정값 |
| --- | --- |
| `ADMIN_ORIGIN` | 관리자 HTTPS 출처. 경로와 끝 슬래시를 제외한 값 |
| `DATABASE_URL` | 전용 애플리케이션 역할의 PostgreSQL 연결 문자열. 원격 DB에 맞는 인증서 검증 옵션 포함 |
| `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | 조직 인증 서비스에 등록한 발급자·클라이언트 정보. 시크릿은 서버에만 설정 |
| `OIDC_ADMIN_SUBJECTS`, `OIDC_MFA_ACRS` | 해당 발급자에서 승인한 관리자 식별자와 MFA 확인값. 복수 값은 쉼표로 구분 |
| `APPROVED_LINK_HOSTS` | 검사·구매에 허용하는 정확한 HTTPS 호스트. 비표준 포트 포함. 공란이면 URL을 비운 상태로만 저장 가능 |
| `HOST`, `PORT` | 프록시 뒤에서 사용할 수신 주소와 포트 |
| `PUBLISH_SETTINGS` | `true`일 때만 `GET /api/settings`에서 공개용 필드 4개 제공. 홍보페이지에서 사용하려면 같은 출처 프록시와 `publicSettingsEndpoint` 설정도 필요 |

관리자 화면은 `/admin/`입니다. 이 서버가 응답하는 `/admin/config.js`는 조직 로그인과 세 개의 운영 메뉴를 연결합니다. 조직 인증을 마치면 사이트 설정이 열립니다. 설정과 CSV 실행 기록은 작업자와 함께 DB에 남습니다. 기본 내보내기에서 이메일과 연락처는 제외됩니다. 문의 본문과 상담 메모는 항상 제외됩니다.

로그인 요청은 5분, 관리자 세션은 8시간 후 만료됩니다. 프록시에는 로그인 시도 제한을 적용하고 인증 콜백 쿼리, 쿠키, 토큰, 문의 데이터를 접근 로그에서 제외합니다. 운영 계정과 호스팅을 연결한 뒤 해당 계정으로 조직 MFA, 로그아웃, 설정 저장을 확인합니다. 로컬 자동 검증은 `npm test`, 브라우저 통합 검증은 Playwright Chromium이 설치된 환경에서 `node scripts/qa-private-admin.mjs`로 실행합니다.

## API 계약

- `POST /api/auth/login` starts login from the same-origin admin form. The server redirects the browser to the identity provider.
- `GET /api/auth/callback` verifies the response and returns the browser to the admin page.
- `GET /api/auth/session` returns the administrator session and CSRF token, or 401.
- `POST /api/auth/logout` revokes the session. Authenticated writes and exports require the matching Origin and X-CSRF-Token headers.

## A03–A04 inquiry/customer storage and read API (reference, not deployed)
See backend/schema.sql for a PostgreSQL reference schema. It is not a live database. Do not enable collection until the operator approves retention, access, consent wording and processing. The current public inquiry remains mailto-only. No submission is reported as stored.
- GET admin/inquiries?limit=30&q=&role=&status=&cursor= : authenticated admin only; return {items:[{id,createdAt,role,name,school,status}],nextCursor:null|string}. Filter and paginate on server, using parameterized queries.
- GET admin/inquiries/:id : authorized detail {id,createdAt,role,name,school,email,phone,grade,count,message,status}.
- GET admin/customers?limit=30&q=&role=&cursor= : authenticated admin only; return {items:[{id,role,name,school,email,inquiryCount}],nextCursor:null|string}.
- GET admin/customers/:id : authorized detail {id,role,name,school,email,phone,inquiryCount,lastInquiryAt}.
- Future public POST inquiries: validate fields server-side, explicit approved consent, rate limit and abuse protection, transactionally create/link a customer and inquiry. Do not merge unrelated people automatically based solely on email. Return a receipt only after commit. No browser direct database access. Do not log personal data in analytics or query logs; search requests should be redacted from logs. Apply no-store headers and authorization to all responses.
- Status mutations and audit history are planned for A05. Data deletion and retention rules must be approved before activation.

## A05–A06 consultation and analytics contract (not deployed)
- GET admin/inquiries/:id now includes updatedAt (opaque server version) and history [{status,note,createdAt}].
- POST admin/inquiries/:id/consultation requires authenticated admin, valid CSRF, {status,note,expectedUpdatedAt}. Compare version and reject stale writes with 409. Update inquiry and append actor-attributed history in one transaction; respond with committed detail including new version and history. Notes must not contain unrelated student personal data. Use server time and do not trust actor supplied by clients.
- GET admin/analytics?period=day|week|month returns {visits:number|null,pageviews:number|null,uniqueVisitors:number|null,daily:[{date,visits,pageviews}],sources:[{label,visits}]}. Use Asia/Seoul days. Unique visitors for a multi-day range cannot be obtained by summing daily unique visitors; use null when unavailable. Session and pageview definitions must be approved and documented before activation. No raw IP, identifiable referrers or customer information in analytics. No collection code is enabled. Aggregated schema in backend/002-consultation-analytics.sql.

## A07–A08 behavior and content (not deployed)
- GET admin/events?period=day|week|month returns {items:[{event,count}]}, only allowed event names from assets/config/measurement.js. Counts reflect actions, not unique visitors, successful downloads or delivered inquiries. Missing entries are unknown. No actual collection enabled: configuration is false, endpoint blank and consent integration intentionally absent. Future collector must whitelist event/page, rate limit and aggregate by Korean date; no personal identifiers, form values, URLs or raw referrers. Require approved consent and retention before enabling.
- GET admin/content returns {items:[{key,draft,version,updatedAt}]}. PUT admin/content/:key/draft requires authorized administrator, CSRF, {draft,expectedVersion}; validate whitelist and length, use optimistic concurrency, record actor and return committed row. Treat text as plain text, never HTML. Drafts cannot change official assessment content, prices, scoring or type definitions. No public publishing endpoint or client rendering is enabled; publication is a separately approved workflow. See backend/003-events-content.sql for reference tables.

## A09–A12 settings, export and security
- GET admin/settings and PUT admin/settings (CSRF, expectedVersion, approved admin role, atomic version check) return {maintenanceEnabled,middleUrl,highUrl,purchaseUrl,version}. HTTPS only, server-approved destination domains required. Public GET settings should expose only these four public fields; configure publicSettingsEndpoint in assets/config/site-settings.js after approval. Maintenance fallback remains enabled. Inspection/purchase links remain unpublished until operator approval; no automatic public link insertion in this release.
- POST admin/export/inquiries requires admin role and CSRF, approved retention/access, date range up to 366 days, max 10,000 records, audited contact-data inclusion. Return {items,truncated:false} only for complete results. Export excludes message and consultation notes; default excludes email/phone. UTF-8 BOM CSV compatible with Excel; neutralize spreadsheet formulas, not native XLSX.

## 온라인 문의 선택 활성화

GitHub Pages 기본값은 이메일 방식입니다. 전용 HTTPS 사이트에서 홍보페이지와 /api/inquiries를 같은 출처로 제공하고 ADMIN_ORIGIN을 해당 출처로 설정합니다. 관리자 API와 관리자 화면도 같은 출처에서만 제공합니다. 프록시에서 문의 POST 요청 빈도를 제한하고 개인정보가 들어가는 검색 쿼리와 요청 본문을 로그에서 제외합니다.

기존 007 이후 008-inquiries.sql을 한 번 적용합니다. 수집 항목, 목적, 보유 기간, 동의 거부 안내를 포함한 승인 문구를 INQUIRY_NOTICE에 설정합니다. 보유 기간에 맞는 삭제 절차를 운영자가 설정해야 합니다. 서버 재시작 후 인증된 도입 문의 메뉴에서 검색과 상담 이력을 확인합니다. 전용 사이트의 about/index.html에서 data-intake를 enabled로 바꾸면 문의 확인 단계에 온라인 접수가 추가됩니다. 이메일 발송과 온라인 저장은 별개입니다. 비활성화하려면 양식 설정을 먼저 원복합니다.


## 홍보 문안 초안

009-drafts.sql 적용 후 ENABLE_DRAFTS=true로 서버를 재시작하면 인증된 관리자에게 콘텐츠 관리가 열립니다. 프로그램 공통 소개, 연구·협약 소개, 공지만 저장합니다. 공개 페이지 게시와 파일 저장은 연결되지 않았습니다. 공개 미리보기에서 편집한 학교별 문안은 별도로 내려받아 검토합니다.


## 추가 문구 게시

009 이후 010-publication.sql을 적용합니다. 전용 운영 환경에서 ENABLE_DRAFTS와 ENABLE_PUBLICATION을 true로 설정하고 같은 출처의 /api/content를 연결합니다. 홍보페이지 index.html의 cf-publication 값을 enabled로 설정합니다. 공개 페이지는 새로 열 때 게시된 문구만 읽습니다. 관리자는 초안 저장 후 게시할 내용을 확인하고 공개하거나 게시를 내릴 수 있습니다. 초안 변경은 재게시 전까지 노출되지 않습니다. 공지, 학교 협력, 프로그램 소개에 추가 문단을 표시하며 파일은 포함하지 않습니다.

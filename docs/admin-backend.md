# A01–A02 administrator foundation
The GitHub Pages site is static. No authentication backend or database is configured. The login is deliberately disabled and the dashboard is rendered only after an approved server returns an authenticated admin session. There is no client-side password or localStorage auth bypass. The public config must never contain secrets.
## Proposed API contract (not implemented)
All endpoints must enforce administrator role server-side, deny by default, use HTTPS and secure HttpOnly session cookies, and enforce CSRF protection for mutations. Same-origin or explicitly approved credentialed CORS only.
- POST auth/login: email/password; return authenticated, user {role: admin, email}, csrfToken.
- GET auth/session: same response for valid sessions, 401 otherwise.
- POST auth/logout: invalidate server session.
- GET admin/metrics: actual nonnegative integer counts or null. Do not invent counts.
## Before activation
Choose and provision a backend, approve data collection and retention, create an authorized admin account, configure origins and test unauthorized requests and revocation. No inquiries or analytics are currently stored by this admin.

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

## A09–A12 settings, export and security (not deployed)
- GET admin/settings and PUT admin/settings (CSRF, expectedVersion, approved admin role, atomic version check) return {maintenanceEnabled,middleUrl,highUrl,purchaseUrl,version}. HTTPS only, server-approved destination domains required. Public GET settings should expose only these four public fields; configure publicSettingsEndpoint in assets/config/site-settings.js after approval. Maintenance fallback remains enabled. Inspection/purchase links remain unpublished until operator approval; no automatic public link insertion in this release.
- POST admin/export/inquiries requires admin role and CSRF, approved retention/access, date range up to 366 days, max 10,000 records, audited contact-data inclusion. Return {items,truncated:false} only for complete results. Export excludes message and consultation notes; default excludes email/phone. UTF-8 BOM CSV compatible with Excel; neutralize spreadsheet formulas, not native XLSX.
- Authentication backend remains unconfigured. Require secure HttpOnly cookies, server-side role checks on every endpoint, CSRF, rate limits, MFA, expiration/revocation, no-store, exact CORS allowlist and audit logs before enabling. Account management and password reset remain in approved identity provider. No self-service role elevation.
- Public GitHub Pages is static; do not deploy actual customer data, credentials, database dumps or private documents to the repository. The SQL migrations are reference only. A12 automated tests cover local UI/validation and disabled login; real authenticated end-to-end and security penetration checks remain pending backend provisioning.

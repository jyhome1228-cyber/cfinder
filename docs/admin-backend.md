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

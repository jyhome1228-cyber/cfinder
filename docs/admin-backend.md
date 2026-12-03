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

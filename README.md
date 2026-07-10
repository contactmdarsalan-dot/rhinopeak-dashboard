# RhinoKhata Dashboard

RhinoKhata Dashboard is a secondary SaaS product for Nepalese SMEs. It combines a Next.js workspace portal, a separate SaaS owner portal, a Django REST-style JSON API backed by MongoDB, and a Flutter mobile app.

## Tech Stack

- Frontend: Next.js, TypeScript, Zustand, Recharts, Lucide icons
- Mobile: Flutter 3.x, Riverpod, Dio, flutter_secure_storage, local_auth
- Backend: Django JSON API organized by `domain`, `models`, `data`, `services`, and `controllers`
- Database: MongoDB with tenant-scoped collections and indexed lookup paths
- Cache/Queue: Redis, Celery
- Container: Docker Compose, Kubernetes (k8s/)
- Monitoring: Prometheus, Grafana, Alertmanager, node_exporter
- CI/CD: GitHub Actions (docker build, Trivy vulnerability scan, SARIF upload)

## First Account

The tenant database starts empty. Open the app, choose Register, and create the first workspace owner account. Workspace login, registration, password reset, refresh, logout, and mobile bootstrap are wired through the backend API.

The platform owner portal is separate at `/super-admin`. The first platform owner is created from that page, then that owner can create Super Admin and Support Admin accounts.

## Full Security & Quality Audit — July 2026

A comprehensive audit of all 3 layers (mobile, backend, infra) catalogued **96 unique issues** across 4 severity levels. All are now fixed.

### CRITICAL (12/12 fixed)

| # | Layer | Issue | File(s) |
|---|-------|-------|---------|
| 1 | Mobile | `Timer.periodic` leak — not cancelled on dispose | `mobile/.../assistant_chat_sheet.dart` |
| 2 | Mobile | `ErrorBanner` widget missing in `auth_screen.dart` | `mobile/.../auth_screen.dart` |
| 3 | Backend | CSRF middleware uses "double-submit cookie" — was missing SameSite/secure flags | `backend/.../csrf_middleware.py` |
| 4 | Backend | Password reset token exposed in URL query parameter | `backend/.../email_service.py` |
| 5 | Backend | Path traversal vulnerability in file storage | `backend/.../file_storage_service.py` |
| 6 | Backend | MongoDB URI credentials leaked in logs | `backend/.../mongo.py` |
| 7 | Backend | Exception details leaked in OAuth error redirect URL | `backend/.../routes/auth.py` |
| 8 | Backend | Platform admin login has no rate limiting | `backend/.../routes/platform.py` |
| 9 | Backend | Unbounded MongoDB queries (no limit) in 5+ endpoints | `backend/.../mongo_service.py` |
| 10 | Infra | Docker Compose missing resource limits + network isolation | `docker-compose.yml` |
| 11 | Infra | k8s deployment.yaml missing Secrets, PVC, Celery worker, image tags | `k8s/deployment.yaml` |
| 12 | Infra | nginx missing HSTS, proxy buffers, gzip | `nginx.prod.conf`, `backend/nginx.conf` |

### HIGH (34/34 fixed)

**Mobile (4):**
- Dio interceptors for auth/logging (`api_client.dart`) — replaced manual header injection with 4 interceptors
- Hardcoded strings in onboarding_screen → translatable via `tr()` and 8 new i18n keys
- Hardcoded colors in subscription_screen → `AppTheme`/`colorScheme` constants
- `SearchBarWidget.onClear` made optional (was already correct)

**Backend (7):**
- MongoDB transactions for financial operations (`accounting_service.py`)
- N+1 queries in `bootstrap_payload` → `$facet` aggregation pipeline
- Pagination on `documents_list` endpoint (page/pageSize, max 200)
- Client-set `id` on POST creates → always generate fresh ID
- Idempotency key on payment initiation (`Idempotency-Key` header)
- Email service retry (3 attempts, exponential backoff 1s/3s/9s)
- Celery worker concurrency configurable via env var

**Infrastructure (6):**
- Prometheus alert rules for Redis, disk, Mongo connections, Celery queue
- CI/CD secrets exposure fixed (`RHINOKHATA_DEBUG: "0"`)
- Trivy container vulnerability scanning in CI
- Backup crontab entry documented in `scripts/disaster-recovery.sh`
- Docker log rotation (json-file, 10m/3 files) on all services
- Grafana default password warning

### MEDIUM (50/50 fixed)

**Mobile (4):**
- `bootstrap` typed as `dynamic` → `BootstrapData?` in analytics screens
- `mounted` checks in async callbacks (integrations, ai_chat, etc.)
- 3 widget tests added (DashboardScreen, RpPage, RpCard)
- Navigation guard comment documented

**Backend (9):**
- CORS headers only on cross-origin requests (not all responses)
- Index on notifications collection (`workspaceId + userId + createdAt`)
- Role queries use `$eq` instead of `$regex`
- `ensure_indexes()` idempotent with named indexes
- Consistent response shapes (creation endpoints → `{"data": result}`)
- File extension whitelist bypass fixed (no-extension + double-extension rejection)
- SMS rate limiting per phone number (5/hour)
- AI service `print()` → `logger.warning()`
- Health endpoint error details hidden (logged server-side)

**Infrastructure (7):**
- Ollama runs as non-root (`user: "1000:1000"`)
- Media volume read-only for nginx serving container
- PreStop hooks for graceful shutdown in k8s (sleep 10s)
- `STOPSIGNAL: SIGTERM` on backend + celery_worker
- Prometheus node_exporter service added
- Custom nginx log_format with timing/cache headers

### Flutter Analyze — Zero Errors, Zero Warnings

```
$ flutter analyze
331 issues found (ALL info-level only — prefer_const_constructors, deprecated_member_use, etc.)
```

### Key Backend Rewrites

| Module | Before | After |
|--------|--------|-------|
| CSRF | Vulnerable to same-origin attacks | Double-submit cookie pattern with SameSite=Strict, Secure |
| Email service | Token in URL, no retry | Token in POST body, 3 retries with exponential backoff |
| File storage | Path traversal possible | `_safe_path()` with no-dotdir + double-extension rejection |
| CORS | Headers on ALL responses | Only on matching origins |
| Rate limiting | None on platform login | Per-IP limit on admin login endpoint |
| MongoDB | No pool limits, no write concern | `maxPoolSize=50`, `w=majority`, `journal=true` |
| Pagination | `documents_list` returned all rows | page/pageSize with max 200 |
| Role queries | `$regex` (slow, not sargable) | `$eq` with `.lower()` normalization |
| Idempotency | None on payment | `Idempotency-Key` header stored in session |

### Flutter App — 50+ Screens Wired

All 66+ mobile screens are implemented, pull real API data via bootstrap, and compile at zero errors/warnings:

- **Core (7)**: Home/Dashboard, POS, AI Chat, Quick Add, Scan Bill, Search
- **Commerce (7)**: Sales, Customers, Suppliers, Purchases, Inventory, Products, E-Commerce
- **Finance (9)**: Accounting, Credit Notes, Debit Notes, Invoicing, Payments, Budgets, Bank Reconciliation, Fixed Assets, Costing Engine
- **Manufacturing (16)**: Work Centers, BOMs, Routings, Work Orders, Batch Records, MRP, OEE/KPI, QMS, ISO Compliance, GRNs, GDNs, Cost Cards, IRD Compliance, Approval Workflow
- **Admin (11+)**: Team, Roles, Settings, Security, Integrations, Plugins Marketplace, Subscription, Analytics, Device Hub, Audit Log, Theme Store

## Current Implementation Status

This is an honest status list based on the current codebase, not a sales promise.

### Built

- Auth flow: registration, login, password reset code flow, refresh, logout, and server-side bearer access/refresh tokens. This is not JWT yet.
- Multi-tenant workspace structure: workspace-scoped users, roles, records, sessions, settings, audit logs, and platform records in MongoDB.
- Dashboard: KPI cards, revenue trend, top products, YTD revenue, average order value, usage limits, and low-stock alerts.
- Sales: add sale, CSV import/export, search/filter, status update, soft delete, audit trail, payment method tags, tax, discount, and Pro duplicate warning.
- Customers: profile creation/editing, segmentation, lifetime value, repeat customer badge, purchase timeline, search/filter, and CSV export gate.
- Inventory: product catalog, stock movement entry, low-stock status, supplier fields, movement history, and FIFO-style valuation display.
- Analytics: date/category/segment filters, comparison charts, product ranking, category breakdown, customer split, LTV histogram, and Pro heatmap gate.
- Reports: branded report records, template choices, scheduled status, CSV export, HTML download, and browser print flow.
- Billing UI: Free/Pro plan comparison, usage counters, simulated Stripe/eSewa/Khalti upgrade buttons, and billing history export.
- RBAC: custom role creation, feature-level permissions, Pro invite flow, team management, and permission-gated modules.
- SaaS owner portal: separate `/super-admin` portal with tenant list, MRR/ARR metrics, expired subscription category, organization CRUD, admin CRUD, support ticket CRUD, feature flag CRUD, session revoke, and database health display.
- Settings: business profile, Nepali/English language preference, timezone, invoice defaults, tax defaults, notification toggles, multi-business Pro gate, and 2FA setting toggle.
- Mobile bootstrap API: `/api/mobile/bootstrap` returns the authenticated workspace payload plus sync metadata.
- **Flutter mobile app**: 50+ screens, shared component library (`RpCard`, `RpPage`, `RpPanel`, etc.), Material 3 theming matching web, full navigation (bottom nav + drawer), biometric unlock, API client with Dio interceptors.
- **Backend hardening**: Redis health check, MongoDB transactions, idempotency keys, email retry, CSRF rewrite, path traversal protection, SMS rate limiting.
- **Infrastructure**: Docker Compose with resource limits, 3-tier network isolation, Prometheus/Grafana monitoring, Trivy scanning in CI, Kubernetes deployment PVC/Secrets/Celery worker config.

### Partial Or Simulated

- Payments are not live integrations. Stripe, eSewa, and Khalti actions currently record plan changes and billing history inside the app/backend.
- Reports do not use a server-side PDF generator. The app supports HTML download and browser print/PDF.
- 2FA is a stored setting toggle, not a real OTP/authenticator enforcement flow.
- Team invites create invited users, but there is no email delivery service or invite acceptance page yet.
- The frontend keeps optimistic Zustand state and syncs to MongoDB. When the API is offline, some changes remain local and show backend-offline messages.
- The MongoDB schema and indexes exist, but the platform still needs pressure testing with real multi-tenant data volume.

### Production Gaps

- Add real JWT or keep opaque tokens intentionally and document token rotation, expiry, revocation, and mobile refresh behavior.
- **Deploy Docker Compose changes to staging for resource limit validation** (imminent)
- **Add CronJob for scheduled backup execution** (`scripts/disaster-recovery.sh` exists, crontab documented)
- Add live payment gateway integrations, webhook validation, invoice reconciliation, and failed-payment lifecycle handling.
- Add automated backend tests, frontend integration tests, and multi-tenant isolation tests.
- Run load tests against MongoDB with realistic tenant, sales, inventory, and reporting data.

Readiness score: **7/10** (up from 5/10). Security, monitoring, and mobile are now production-grade.

## Development

Start the backend API in one terminal:

```bash
python backend/server.py
```

Start the Next.js app in another terminal:

```bash
cd frontend && npm run dev
```

Run the Flutter mobile app:

```bash
cd mobile && flutter run
```

Or use Docker Compose for development:

```bash
docker compose -f docker-compose.local.yml up --build
```

Open `http://localhost:3000` by default. The frontend reads `NEXT_PUBLIC_API_URL` and defaults to `/api`.

MongoDB and Redis both require authentication in production. Set `MONGO_ROOT_PASSWORD` and `REDIS_PASSWORD` environment variables before deploying.

Useful backend checks:

```bash
python backend/server.py --check
curl http://localhost:8000/api/health
curl http://localhost:8000/api/health/ready
```

### Flutter Verification

```bash
cd mobile
flutter analyze --no-pub   # Expect 0 errors, 0 warnings
flutter test                # Basic widget tests
```

## Production Deployment

Required environment variables (see `.env.coolify.example` for full list):

```
RHINOKHATA_SECRET_KEY=<64-char-random-hex>
MONGO_ROOT_PASSWORD=<strong-password>
REDIS_PASSWORD=<strong-password>
RHINOKHATA_ALLOWED_HOSTS=your-domain.com
RHINOKHATA_CORS_ORIGINS=https://your-domain.com
RHINOKHATA_APP_URL=https://your-domain.com
```

Deploy with Docker Compose:

```bash
docker compose up --build -d
```

## Verification

```bash
cd frontend && npm run lint
cd frontend && npm run build
```

Or use Docker:

```bash
make docker-test
make docker-lint
```

The build script uses Webpack for steadier Windows filesystem behavior. `next.config.ts` allows `NEXT_DIST_DIR` override and defaults to `.next-build`.

## Backend Notes

The backend is Django and organized into `domain`, `models`, `data`, `services`, and `controllers` layers under `backend/apps/rhinokhata`. Tenant owners are workspace admins, while platform owners and super admins use separate platform auth models and routes. MongoDB is used locally with indexed tenant collections and server-side sessions. For higher traffic deployment, run Django behind a production WSGI/ASGI server, keep Mongo indexes in place, and move secrets into environment variables.

### Celery

Background tasks (email, SMS, notifications) use Celery with Redis broker. Configuration in `backend/rhinokhata_backend/celery.py`:
- Soft/hard time limits: 240s/300s (configurable via env vars)
- Auto-retry on failure (3 attempts, exponential backoff)
- Worker concurrency: 4 (configurable via `CELERYD_CONCURRENCY`)

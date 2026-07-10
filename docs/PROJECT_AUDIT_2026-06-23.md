# RhinoKhata Business Dashboard - Project Audit
**Date:** 2026-06-23
**Scope:** `rhinokhata-dashboard/` (Next.js frontend + Django/MongoDB backend + Flutter mobile scaffold)
**Method:** Direct source inspection of the *current* committed tree (not the prior audit, which pre-dates several fixes).

> This audit re-verifies each finding against the **actual current code**. Many items from the earlier
> `rhinokhata-dashboard_COMPREHENSIVE_PRODUCTION_AUDIT_REPORT.md` and `MASTER_TASK_LIST.md` have since been
> remediated in the real source tree - those are marked **FIXED** below. Remaining gaps are marked **OPEN**.

---

## 1. Project Overview

| Aspect | Detail |
|---|---|
| Product | Multi-tenant SaaS business dashboard for Nepalese SMEs |
| Frontend | Next.js 16 (App Router), TypeScript, React 19, Zustand, Recharts, Tailwind v4, shadcn |
| Backend | Django 5.2 (JSON API) over MongoDB (`django-mongodb-backend`), Celery + Redis, PyJWT |
| Mobile | Flutter scaffold (`mobile/`) - largely not started |
| Infra | Docker Compose (mongo, redis, backend, celery worker, frontend, nginx), GitHub Actions CI/CD |
| Readiness (self-stated) | 5/10 |

Backend is layered: `domain` -> `data` -> `services` -> `controllers` (with a `controllers/routes/` split and a large legacy `controllers/api.py`). 37+ service modules (accounting, banking, OCR/bill-scan, AI assistant, manufacturing, MRP, QMS, IoT, tax compliance, etc.).

---

## 2. Repository Hygiene - OPEN (Medium)

This is the most immediately fixable cluster of problems and a real source of confusion/risk.

1. **Stray/junk files at repo root** - `nul`, `test_write_py.txt`, `test_write.txt`, `0`, and a `RhinoKhata_Dashboard_Audit_Report.md` that literally contains *This file exists - trying to write to a new path.* These should be deleted.
2. **Massive duplication via `scratch/`** - `scratch/rhinokhata-dashboard-zip-20260525/`, `scratch/rhinokhata-dashboard-zip2/`, `scratch/RhinoKhata-dashboard-zip2-20260525/extracted_changes/` each contain a **full second/third copy of the entire project**. They inflate search results, confuse tooling, and can hide the real source. `scratch/` is gitignored, but still lives on disk and pollutes codebase searches (seen throughout this audit).
3. **Stale vulnerable copies inside `mobile/.plyrium-forge/worktrees/`** - at least 6 worktree checkouts contain an **OLD** `settings.py` with `EXPOSE_RESET_TOKEN = os.environ.get(..., "1") != "0"` (defaults to **True**) and old `hash_password` returning `(hashed, hashed)`. These stale trees reintroduce the exact vulnerabilities fixed in the main tree. Prune them; if the forge tool needs them, exclude `backend/` from worktree materialization.
4. **`.plyrium-forge/` and `scratch/` tooling state** should not be part of the working tree that humans edit.

**Recommendation:** Delete junk files, archive `scratch/` off-disk, prune `.plyrium-forge/worktrees`, and add a CI guard that fails if duplicate `settings.py`/`requirements.txt` appear outside `backend/`.

---

## 3. Security Findings

### 3.1 EXPOSE_RESET_TOKEN - FIXED (with caveat)
`backend/RhinoKhata_backend/settings.py:114`:
```python
EXPOSE_RESET_TOKEN = os.environ.get("RhinoKhata_EXPOSE_RESET_TOKEN", "0") == "1"  # default FALSE
```
`docker-compose.yml` forces `RhinoKhata_EXPOSE_RESET_TOKEN: "0"` for both `backend` and `celery_worker`.
**Caveat (OPEN, Low):** the on-disk `backend/.env` (gitignored, but present) sets `RhinoKhata_EXPOSE_RESET_TOKEN=1` and `RhinoKhata_DEBUG=1`. Fine for local dev, but ensure this file is never copied into a deployed image. The Dockerfile must not `COPY backend/.env`.

### 3.2 Password hashing - FIXED
`backend/apps/rhinopeak/domain/security.py:21`:
```python
def hash_password(password: str) -> tuple[str, str]:
    hashed = make_password(password)
    return "", hashed  # empty salt; Django bakes salt into the hash
```
`verify_password` uses `check_password`. The old `(hashed, hashed)` bug is gone.

### 3.3 JWT algorithm - PARTIALLY FIXED
RS256 is now supported (`security.py:_get_signing_key`, RSA key file loading), but **defaults to HS256** (`settings.py:32` `JWT_ALGORITHM` default `HS256`). The silent fallback in `_get_signing_key` - *RS256 configured but RSA private key not found, falling back to HS256* - means a misconfigured deployment silently downgrades to symmetric signing with `SECRET_KEY`. **OPEN (Medium):** make RS256 failure hard-stop in production rather than warn-and-fallback, and ship a key-generation bootstrap.

### 3.4 CORS wildcard - FIXED
`settings.py:130-135` raises `RuntimeError` if `*` is in `RHINOKHATA_CORS_ORIGINS` while `not DEBUG`. Production docker-compose requires `RHINOKHATA_CORS_ORIGINS` to be set.

### 3.5 Generic exception handler / info disclosure - FIXED
`controllers/api.py` catch block logs via `logger.exception(...)` and returns a generic message; no `str(e)` to clients.

### 3.6 Rate limiting - FIXED (Redis-backed, with safe fallback)
`controllers/shared.py:check_rate_limit` uses a Redis sorted-set sliding window when available, falls back to in-memory only when Redis is unreachable. Production compose enables Redis and `REDIS_ENABLED=1`. Auth (10/60s), password-reset (3/3600s), and general (120/60s) limits all configured. **OPEN (Low):** consider per-user limits in addition to per-IP (behind a proxy, `X-Forwarded-For` can be spoofed if not trusted).

### 3.7 Token storage in localStorage - OPEN (Medium)
**Confirmed in current code.** `frontend/src/lib/store/index.ts:65-73` persists via `createJSONStorage(() => localStorage)` and the `partialize` includes `session: state.session` (which holds `accessToken` + `refreshToken`). `api.ts:persistedAccessToken()` also reads the token back out of `localStorage(rhinokhata-saas-state-v2)`.
**Impact:** XSS => token theft. **Recommendation:** move access/refresh tokens to `HttpOnly; Secure; SameSite=Strict` cookies set by the backend; keep only non-sensitive UI prefs in localStorage.

### 3.8 Committed secrets - REVIEW
- `.env.example` contains eSewa sandbox secret `8gBm/:&EnhH.1/q` (documented as a public test credential). Acceptable for a sandbox; ensure live keys are never checked in.
- `backend/.env` (gitignored) holds a real-looking `RHINOKHATA_SECRET_KEY=42eee519...`. Not committed (`.gitignore` covers `.env*`), but exists on disk - rotate if this machine is shared.
- `GOOGLE_CLIENT_ID` is hardcoded as a default in both `settings.py:192` and `auth_service.py:219`. Client IDs are public-ish, but prefer env-only.
- gitleaks runs in CI (`.github/workflows/ci-cd.yml:46`) - good.

### 3.9 2FA - OPEN (Low/Medium)
Stored as a setting toggle only; no real OTP/enforcement. Documented as partial in README. Acceptable pre-launch but must be real before handling billing/admin roles.

### 3.10 Startup hardening - GOOD
`settings.py` raises on missing/weak `SECRET_KEY`, missing `ALLOWED_HOSTS`, missing `MONGO_URI` in non-debug mode. Solid fail-closed behavior.

---

## 4. Backend Findings

### 4.1 Architecture
- Clean layering (`domain/data/services/controllers`). `controllers/routes/` is the newer, modular routing; `controllers/api.py` is a large legacy dispatcher still imported widely. **OPEN (Low):** continue migrating route handlers out of `api.py` into `routes/` and eventually delete the monolith.
- **Pagination:** `_query_int` exists and is used for some list endpoints; not universal. **OPEN (Medium):** paginate all list endpoints (sales, inventory, ledger, audit logs) - large tenants will time out otherwise.
- **API versioning:** `API_VERSION` setting + `X-API-Version` header exist (`settings.py:48-49`). Verify routes are actually mounted under `/api/v1/...` consistently.

### 4.2 Validation
Pydantic v2 is a dependency and `domain/validation.py` + `validated_payload(schema, body)` are wired through `shared.py`. Good. **OPEN (Low):** ensure every write endpoint goes through a schema (a few legacy paths in `api.py` may still read raw `body`).

### 4.3 Mongo / data integrity
- Tenant scoping via `workspaceId`. `test_tenant_isolation.py` exists - good.
- **OPEN (Medium):** compound indexes (`workspaceId+kind+created_at`, etc.) and a centralized soft-delete helper are still on the task list; verify they exist before scale testing.
- **OPEN (Medium):** connection pool tuning (`maxPoolSize`/`minPoolSize`) not visibly configured.

### 4.4 Observability
- Structured JSON logging configured (`settings.py:LOGGING`), Sentry DSN hook, `ENABLE_METRICS` + `/api/metrics`, audit logging flag. **GOOD**, better than the prior audit implied.
- **OPEN (Medium):** request-ID/correlation-ID middleware not confirmed present; add for traceability.

### 4.5 Background work
Celery + Redis broker configured (`celery.py`, `celery_worker` service in compose). OCR/LLM work can be offloaded. **GOOD.**

---

## 5. Frontend Findings

- Modern stack (Next 16, React 19, TS strict). `tsconfig.json`, `eslint.config.mjs`, `vitest`, `playwright`, `@axe-core/playwright` all present - strong test tooling.
- **OPEN (Medium):** build verification - `npm run lint` and `tsc --noEmit` exceeded the tool timeout in this environment (>=30s). A prior QA report (`docs/qa_report_2026-05-20.md`) records passing lint/build, but current state should be re-confirmed locally. Consider adding a `typecheck` step to CI if not already.
- **OPEN (Low):** optimistic Zustand state with large persisted slices (sales, parties, ledger, etc. all in `partialize`). For big tenants this bloats localStorage (5-10MB cap) and can cause hydration jank. Selectively persist only what is needed for offline UX.
- Components are page-based under `src/components/pages/` and `src/app/` route groups - consistent and readable.

---

## 6. Testing & CI

- Backend: 24 test files (`tests/`) covering auth, accounting, tenant isolation, payments, MRP, QMS, etc. **GOOD coverage for a project this size.**
- Frontend: vitest unit + playwright E2E + axe accessibility.
- CI (`.github/workflows/ci-cd.yml`): secret scan (gitleaks), frontend lint/build, backend tests with Postgres/Mongo services. **GOOD.**
- **OPEN (Medium):** no visible load/stress test job against MongoDB with realistic multi-tenant volume (called out in README production gaps).

---

## 7. Production Readiness Summary

| Area | Status |
|---|---|
| Secret management (env + startup guards) | GOOD |
| CORS hardening | FIXED |
| Password hashing | FIXED |
| Reset-token exposure | FIXED (prod) |
| Rate limiting (Redis) | FIXED |
| JWT (RS256) | Supported but defaults to HS256 + silent fallback |
| Token storage (frontend) | localStorage - OPEN |
| 2FA enforcement | Toggle only |
| Request validation (Pydantic) | Mostly wired |
| Structured logging / metrics / audit | Present |
| Pagination across all lists | Partial |
| DB backups / monitoring / alerting / WAF | Not in repo (infra concern) |
| Repo hygiene (scratch dupes, stale worktrees) | Needs cleanup |

**Readiness:** **6/10** - up from the project self-assessed 5/10. The security fundamentals that were critical in the prior audit are now fixed in the real source; remaining blockers are frontend token storage, JWT fallback policy, pagination, and production infra (backups/monitoring/WAF), plus the repo-hygiene mess that risks reverting fixes via stale copies.

---

## 8. Prioritized Recommendations

**Immediate (P0)**
1. Move access/refresh tokens to HttpOnly cookies; remove `session` from Zustand `partialize`.
2. Make RS256 JWT hard-fail (not warn-and-fallback) when `JWT_ALGORITHM=RS256` but keys missing; ship `manage.py genkeys`.
3. Delete `scratch/` zip copies and `mobile/.plyrium-forge/worktrees/` stale trees; remove junk files (`nul`, `0`, `test_write*`, placeholder audit md).

**High (P1)**
4. Add pagination to all list endpoints (sales, inventory, ledger, audit).
5. Add request-ID middleware; correlate logs + audit entries.
6. Configure MongoDB connection pool (`maxPoolSize`/`minPoolSize`) and add compound tenant indexes.
7. Confirm CI runs `tsc --noEmit` (typecheck) in addition to lint/build.

**Medium (P2)**
8. Finish migrating `controllers/api.py` handlers into `controllers/routes/`; delete the monolith.
9. Implement real 2FA (TOTP) for admin/billing roles.
10. Add a load-test CI job (k6/locust) against a seeded multi-tenant Mongo.
11. Set up automated Mongo backups + restore drills + monitoring/alerting (infra).

**Low (P3)**
12. Rotate the on-disk `backend/.env` `SECRET_KEY`; ensure Dockerfile never `COPY`s `.env`.
13. Move `GOOGLE_CLIENT_ID` to env-only (remove hardcoded default).
14. Slim the Zustand persisted slices to UI prefs + offline-critical data only.

---

*Audit performed by direct source inspection. Build/lint commands (`npm run lint`, `tsc --noEmit`) exceeded the 30s tool timeout in this environment and should be re-run locally to confirm the green build.*

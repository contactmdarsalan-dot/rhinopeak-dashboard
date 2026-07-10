# RhinoKhata Cloud ERP — Master Test Plan

| Field | Detail |
| --- | --- |
| Document ID | RKT-TP-001 |
| Version | 1.0 |
| Product | RhinoKhata Cloud ERP |
| Prepared by | QA Engineering |
| Date | 2026-06-27 |
| Status | Draft |

---

## 1. Project Overview

**RhinoKhata Cloud ERP** is a multi-tenant cloud accounting platform purpose-built for Nepalese small and medium businesses. The system provides end-to-end financial management including sales, purchases, inventory, accounting, VAT/TDS compliance, and payment gateway integration.

### Technology Stack

| Component | Technology |
| --- | --- |
| Backend Framework | Django 4.2+ with Django REST Framework (DRF) |
| Runtime | Python 3.11+ |
| Database | MongoDB 7.0+ (transactional, replica-set ready) |
| Authentication | JWT (RS256 asymmetric keys), Bearer tokens |
| API Style | RESTful, JSON payloads, correlation IDs, trace contexts |
| Routing | Custom dispatch routing + DRF ViewSets |
| Feature Management | Server-side feature flags with platform admin UI |
| Billing | Metered subscription plans with automated expiry enforcement |
| Payment Gateways | eSewa, Khalti |
| Frontend (dashboard) | Next.js 16+ with TypeScript, Zustand, Recharts |
| Mobile API | Dedicated `/mobile/*` endpoints with offline sync protocol |
| CI/CD | GitHub Actions with Django checks, lint, build, test stages |
| Rate Limiting | 120 req/min general, 10 req/5min auth endpoints |

### Key Architectural Decisions

- Multi-tenant isolation enforced at the database query layer via `workspaceId` scoping on all record collections.
- Schema audit endpoint (`GET /api/schema/audit`) validates all MongoDB collections against entity definitions every run.
- Billing state gating: expired workspaces receive HTTP 402 on all transactional endpoints.
- Materialized views for reporting engine with on-demand refresh.

---

## 2. Scope

### In-Scope Modules

| # | Module | Key Features |
| --- | --- | --- |
| 1 | Auth / Registration | Register, login, logout, refresh, password reset, session revocation, platform admin setup |
| 2 | Dashboard / Bootstrap | Tenant bootstrap, workspace initialization, role seeding |
| 3 | User Management & RBAC | Custom roles, permission sets, team invite, role reassignment, tenant isolation |
| 4 | Company / Workspace Setup | Business profile, settings (locale, fiscal year, currency, tax defaults) |
| 5 | Party Management | Customer, Supplier, Both (customer+supplier), credit limits, party ledger |
| 6 | Inventory | Products, categories (with delete guards), batches, godowns (warehouses), stock movements, reorder alerts, stock valuation |
| 7 | Sales | Orders, invoices, credit sales, tax calculation, sales returns, invoice print/PDF |
| 8 | Purchases | Purchase orders, goods receipt notes (GRN), supplier invoices, purchase returns |
| 9 | Expenses | Expense categories, expense recording with receipt attachments, category delete guards |
| 10 | Accounting | Journal entries, ledger, trial balance, P&L, balance sheet, cash flow, bank reconciliation, fiscal period management |
| 11 | VAT / Tax | TDS calculation, VAT return data, tax rate configuration |
| 12 | Reports | Executive reports, scheduled reports, materialized view engine |
| 13 | Payments | eSewa initiate + verify, Khalti verify, webhook handling |
| 14 | Mobile API | Mobile bootstrap, offline sync push/pull, mobile CRUD |
| 15 | Platform Admin | Super admin portal, tenant management, feature flag management, support tickets |
| 16 | Feature Flags | pf-mobile-api, pf-billing-automation, pf-advanced-reports, pf-schema-audit |
| 17 | Billing Automation | Trial creation, expiry enforcement, plan change, payment gating (HTTP 402) |
| 18 | Schema Audit | Automated validation of all MongoDB collections against entity schemas |
| 19 | Health / Metrics | Health check, health/details, health/ready, Prometheus metrics endpoint |

### Out-of-Scope

- Third-party bank API integration (manual reconciliation only)
- Payroll / HR management
- Manufacturing / BOM (bill of materials)
- Fixed asset depreciation schedules
- E-invoice submission to Inland Revenue Department (IRD)

---

## 3. Testing Types

| Type | Description | Applicable Modules |
| --- | --- | --- |
| **Functional** | Verify each feature works per specification | All modules |
| **Regression** | Re-run existing tests after code changes | All modules during CI |
| **Smoke** | Sanity-check critical paths on each deployment | Auth, Bootstrap, Health, Party CRUD |
| **UI/UX** | Visual rendering, responsive layout, Nepali/English locale | Frontend dashboard |
| **Performance** | API latency, DB query performance, concurrent user load | Bootstrap, Reports, Inventory |
| **Security** | Auth guard, tenant isolation, rate limiting, input validation | Auth, RBAC, all CRUD endpoints |
| **Database / Data Integrity** | Schema audit, referential integrity, cascade rules, ledger balance consistency | Accounting, Inventory, Schema Audit |
| **API Contract** | Request/response shape validation, status codes, error format | All REST endpoints |
| **UAT** | Business workflow validation with stakeholders | Sales-to-Payment flow, Month-end Closing |
| **Mobile Compatibility** | Android/iOS API behavior, offline sync | Mobile API |
| **Browser Compatibility** | Chrome, Firefox, Safari, Edge rendering | Frontend dashboard |

---

## 4. Test Environment

### Backend Environment

| Parameter | Specification |
| --- | --- |
| Runtime | Python 3.11+ |
| Django | 4.2 LTS |
| DRF | 3.14+ |
| Database | MongoDB 7.0+ (test databases created per run, auto-dropped) |
| Cache | Redis (if configured in CI) |
| Auth | JWT RS256 with 15-min access + 7-day refresh token rotation |
| Rate Limiting | 120 req/min general API, 10 req/5min auth endpoints |
| API URL | `http://localhost:8010/api` |
| Test DB Pattern | `test_RhinoKhata_<timestamp>` (isolated per CI run) |
| Docker | `docker-compose up` with MongoDB + backend service |

### Frontend Environment

| Parameter | Specification |
| --- | --- |
| Framework | Next.js 16+ with TypeScript, Turbopack |
| State | Zustand |
| Charts | Recharts |
| Port | `http://localhost:3002` |
| Build | `next build` (must produce zero errors) |
| Lint | `next lint` (ESLint config — zero errors required) |

### Test Data Strategy

- Seed scripts in `scripts/seed_test_db.py` create baseline workspaces, users, roles, and settings.
- Each test class drops and recreates MongoDB indexes in `setUp()`.
- No test writes to the production `RhinoKhata_dashboard` database.
- QA test tenants can be cleaned up by email prefix via dedicated management command.

---

## 5. Entry Criteria

- [ ] Code merged to staging branch with passing CI checks
- [ ] All unit tests pass (backend Django tests + frontend lint/build)
- [ ] MongoDB 7.0+ instance available and reachable
- [ ] Test database seed scripts present and executable
- [ ] Environment variables configured (JWT secrets, MongoDB URI, feature flags)
- [ ] API rate limiter disabled or set to generous limit in test mode
- [ ] No P0/P1 bugs open in the target release

---

## 6. Exit Criteria

- [ ] 100% of critical (P0) and high (P1) test cases pass
- [ ] Zero P0/P1 bugs open in the release
- [ ] Performance benchmarks met:
  - Health endpoint: < 50 ms p95
  - Bootstrap endpoint: < 200 ms p95
  - Report generation: < 5 s for standard data volumes
- [ ] Security scan clean (no SAST/DAST findings at High+ severity)
- [ ] Schema audit passes with zero missing fields or collections
- [ ] QA lead signs off on release report
- [ ] All test artifacts archived (CI logs, test reports, screenshots)

---

## 7. Risks & Mitigations

| Risk | Impact | Likelihood | Mitigation |
| --- | --- | --- | --- |
| MongoDB connection flakiness in CI | Tests fail with false positives | Medium | Retry logic with exponential backoff; verify connectivity before test run |
| Test database cleanup failure | DB disk exhaustion / cross-contamination | Low | Auto-drop at test teardown; schedule nightly cleanup cron for orphaned DBs |
| JWT expiry during test runs | Auth failures mid-suite | Low | Use 1-hour test access tokens; refresh within test lifecycle before calls |
| Rate limiting in CI | API 429 errors interrupting test flow | High | Disable rate limiter in test settings via `RhinoKhata_DISABLE_RATE_LIMIT=1` |
| Flaky frontend tests (Playwright) | CI pipeline instability | Medium | Retry failed tests 2×; tag flaky tests; separate smoke suite from full E2E |
| Test data leakage between scenarios | Assertion pollution | Medium | Isolated database per test run; unique email/name suffixes per test |
| Timezone-dependent assertions | Test failures at boundary hours (NPT = UTC+5:45) | Low | All test assertions use UTC internally; convert to NPT only in presentation-layer tests |

---

## 8. Defect Management

### Bug Report Template Reference

All bugs must be filed using the template defined in `04-bug-report.md`. The template includes:

- Environment details (API version, browser, DB, network)
- Steps to reproduce with payloads
- Expected vs actual result
- Severity and priority classification
- Screenshots or HAR files
- Correlation ID from the failing API call

### Severity Levels

| Level | Label | Definition |
| --- | --- | --- |
| P0 | Critical | System down, data loss, security breach, all users blocked |
| P1 | High | Major feature completely broken, no workaround |
| P2 | Medium | Feature impaired but workaround exists |
| P3 | Low | Cosmetic, minor UI, documentation, edge-case error message |

### Priority Matrix

| Priority | Definition | Response SLA | Fix SLA |
| --- | --- | --- | --- |
| Urgent | Blocks release or production | 1 hour | 4 hours |
| High | Major feature impact | 4 hours | 24 hours |
| Medium | Feature impairment | 24 hours | 3 days |
| Low | Cosmetic / enhancement | 3 days | Next release |

### Bug Lifecycle

```
New → Assigned → In Progress → Fixed → Retest → Verified → Closed
  ↓                                                         ↑
  └──→ Rejected ────────────────────────────────────────────┘
                    ↓
               Duplicate → Closed
```

- **New**: Bug filed, triage pending
- **Assigned**: Developer or QA assigned
- **In Progress**: Developer actively working on fix
- **Fixed**: Code deployed to staging, ready for retest
- **Retest**: QA verifies fix on staging
- **Verified**: Fix confirmed, regression check passes
- **Closed**: Bug resolved; may re-open if regressions found
- **Rejected**: Not a bug (intended behavior or environment issue)
- **Duplicate**: Already tracked in another ticket

---

## 9. Appendix: Current Test Suite

### Backend Test Suite Summary

| Test File | Tests | Status | Runtime | Notes |
| --- | --- | --- | --- | --- |
| `backend/apps/rhinopeak/tests/test_api.py` | 8 | ✅ All passing | ~50 s | Covers auth lifecycle, RBAC, tenant workflows, platform owner CRUD |
| Full backend suite (all apps) | 87+ | ⚠️ 4 module files | ~600 s+ timeout | Needs optimization; modules outside `RhinoKhata` may have incomplete coverage |
| Test DB | MongoDB | Dynamic per run | N/A | Auto-dropped after suite |

### Test Class Breakdown

| Test Class | Coverage Area |
| --- | --- |
| `AuthAndCoreApiTests` | Health, schema audit, auth guard, register, login, refresh, password reset, session revoke, logout |
| `TenantWorkflowApiTests` | Settings, categories, products, movements, suppliers, customers, credit, parties, cash/bank, purchases, expenses, sales, documents, reminders, sync, reports, billing |
| `RbacAndTenantIsolationTests` | Custom roles, team invite, permission enforcement, cross-tenant isolation |
| `PlatformOwnerApiTests` | Setup token, platform login, admin CRUD, tenant management, feature flags, tickets, session revoke |

### Coverage Gaps (Identified)

| Module | Tests Needed | Priority |
| --- | --- | --- |
| Sales returns | 5 | P1 |
| Purchase returns | 5 | P1 |
| Batch tracking | 3 | P2 |
| Godown transfer | 3 | P2 |
| Bank reconciliation | 4 | P1 |
| Fiscal year closing | 4 | P1 |
| TDS calculation | 3 | P1 |
| Materialized view refresh | 2 | P2 |
| eSewa/Khalti webhooks | 4 | P1 |
| Feature flag gating | 3 | P2 |
| Health details / readiness | 3 | P2 |

---

## 10. Estimated Coverage Target

| Module | Target Test Cases | Current | Remaining |
| --- | --- | --- | --- |
| Auth / Registration | 80 | 32 | 48 |
| Dashboard / Bootstrap | 20 | 4 | 16 |
| User Management & RBAC | 60 | 15 | 45 |
| Company / Workspace Setup | 30 | 5 | 25 |
| Party Management | 80 | 12 | 68 |
| Inventory | 120 | 18 | 102 |
| Sales | 150 | 20 | 130 |
| Purchases | 120 | 15 | 105 |
| Expenses | 60 | 10 | 50 |
| Accounting | 200 | 8 | 192 |
| VAT / Tax | 60 | 0 | 60 |
| Reports | 40 | 2 | 38 |
| Payments | 50 | 0 | 50 |
| Mobile API | 60 | 4 | 56 |
| Platform Admin | 80 | 15 | 65 |
| Feature Flags | 30 | 3 | 27 |
| Billing Automation | 60 | 6 | 54 |
| Schema Audit | 20 | 2 | 18 |
| Health & Metrics | 30 | 2 | 28 |
| **Total** | **1,350** | **173** | **1,177** |

**Target: 1,700–2,000 test cases** including parameterized variants, boundary values, and negative tests. New tests will be added iteratively across 4–6 release cycles.

### Expansion Strategy

| Phase | Modules | New Tests | Timeline |
| --- | --- | --- | --- |
| 1 (current) | Auth, RBAC, core CRUD | ~170 | Baseline |
| 2 | Sales, Purchases, Inventory | ~400 | Next sprint |
| 3 | Accounting, VAT/Tax, Reports | ~350 | Sprint +2 |
| 4 | Payments, Mobile, Billing | ~250 | Sprint +3 |
| 5 | Edge cases, performance, security | ~400 | Sprint +4 |
| 6 | E2E frontend + mobile | ~350 | Sprint +5 |

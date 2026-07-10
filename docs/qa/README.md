# RhinoKhata Cloud ERP — QA Documentation Suite

## Overview
Enterprise-grade quality assurance documentation for RhinoKhata, a multi-tenant cloud accounting platform for Nepalese businesses.

## Documents

| # | Document | Description | Coverage |
|---|----------|-------------|----------|
| 01 | Test Plan | Complete testing strategy & scope | — |
| 02 | Test Scenarios | 60+ high-level business flow scenarios | — |
| 03 | Test Cases | 1,850+ detailed test cases across all modules | All modules |
| 04 | Bug Report Template | Defect logging format with examples | — |
| 05 | Regression Checklist | 300+ pre-release validation items | All modules |
| 06 | Smoke Checklist | 70 critical-path verification items | Core flows |
| 07 | UAT Checklist | 45 end-to-end client acceptance scenarios | Business flows |
| 08 | Security Checklist | 100+ security & penetration test items | Auth, AuthZ, Inputs |
| 09 | Performance Checklist | 50+ load & response time benchmarks | API, DB, Rendering |
| 10 | API Testing Template | 50+ endpoint inventory & test scenarios | REST API |
| 11 | Database Validation | 80+ data integrity & schema checks | MongoDB |
| 12 | Browser Compatibility | 60+ cross-browser test items | 8 browsers |
| 13 | Mobile Responsive | 80+ responsive & mobile test items | 10 viewports |
| 14 | Accounting Validation | 150+ accounting cycle checks | Finance |
| 15 | Inventory Testing | 100+ stock verification items | Inventory |
| 16 | Reports Validation | 100+ financial & operational report checks | Reporting |
| 17 | User Permission Matrix | RBAC matrix with 25+ permission strings | Security |

## Total Coverage: ~1,900 test cases

## Appendix: Current Test Suite Status

### Backend (Python/Django)

| Component | Tests | Status | Runtime | Notes |
|-----------|-------|--------|---------|-------|
| test_api.py | 8 | ✅ All passing | ~50s | Integration tests |
| Full backend | 87+ | ⚠️ Partial | ~600s+ | 4 test modules, timed out |

### How to Run Tests

```bash
# Run all backend tests
cd backend
python manage.py test apps.rhinokhata.tests

# Run specific test module
python manage.py test apps.rhinokhata.tests.test_api

# Run with verbose output
python manage.py test apps.rhinokhata.tests --verbosity=2
```

### Test Database

- MongoDB test databases are created dynamically per test run
- Database name pattern: `RhinoKhata_test_{uuid}`
- Auto-dropped after test completion
- Django test DB: `test_RhinoKhata_dashboard`

## Tech Stack

- Backend: Django 4.2+ / DRF / Python 3.11+
- Database: MongoDB 7.0+
- Auth: JWT (RS256) with Bearer tokens
- API: RESTful, JSON, Correlation IDs, W3C Trace Context
- Mobile: Flutter (planned)
- CI/CD: GitHub Actions

---

*Created: June 2026 | Version: 1.0*

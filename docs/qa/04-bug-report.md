# RhinoKhata Cloud ERP — Bug Report Template & Guidelines

| Field | Detail |
| --- | --- |
| Document ID | RKT-BR-001 |
| Version | 1.0 |
| Product | RhinoKhata Cloud ERP |
| Prepared by | QA Engineering |
| Date | 2026-06-27 |
| Status | Draft |

---

## 1. Standard Bug Report Template

Use the following template for all bug reports. Fields marked with **\*** are required.

| Field | Description | Example |
| --- | --- | --- |
| **Bug ID**\* | Auto-generated or sequential ID | `BUG-0427` |
| **Title**\* | Concise description of the defect | "POST /parties returns 200 instead of 402 when workspace expired" |
| **Product**\* | Module or area | `Billing / Party Management` |
| **Severity**\* | Business impact level | `P1 - High` |
| **Priority**\* | Fix urgency | `Urgent` |
| **Environment**\* | Where the bug was found | `Staging v2.4.1` |
| **Build / Version**\* | Release tag or commit hash | `v2.4.1-rc3 (a1b2c3d)` |
| **Discovered**\* | Date and time (Asia/Kathmandu) | `2026-06-26 14:30 NPT` |
| **Reported By**\* | Name / email | `QA Engineer` |
| **Assigned To** | Developer name | `Backend Team` |
| **Status**\* | Current lifecycle stage | `New` |
| **Component** | API endpoint / frontend module | `Backend > API > /api/parties` |
| **Correlation ID** | Trace ID from the failing request | `RhinoKhata-abc123def456` |
| **Preconditions** | Necessary setup before reproduction | Workspace with expired trial, valid Bearer token |
| **Steps to Reproduce**\* | Numbered steps with exact payloads | See template below |
| **Expected Result**\* | What should happen | HTTP 402 with billing error body |
| **Actual Result**\* | What actually happens | HTTP 200 — party created despite expiry |
| **Screenshots / Video** | Evidence files | `bug-0427-402-missing.png` |
| **Logs / HAR** | Backend logs, browser console, HAR export | `backend-debug-0427.log` |
| **Workaround** | Temporary fix if available | Re-enable pf-billing-automation flag |
| **Related Bugs** | Linked issues | `BUG-0392` |
| **Regression** | Was this previously working? | Yes, broken by PR #1842 |
| **Tags** | Categorization labels | `billing`, `402-gating`, `regression` |

### Steps to Reproduce Template

```
1. Register a new workspace via POST /api/register (email: test@expired.com)
2. Manually set trialEndDate to a past date in MongoDB:
   db.workspaces.updateOne({email: "test@expired.com"}, {$set: {trialEndDate: ISODate("2026-01-01")}})
3. Login: POST /api/login (email: test@expired.com, password: ...) → capture token
4. Send POST /api/parties with valid payload and captured Bearer token
5. Observe HTTP status code and response body
```

---

## 2. Severity Definitions

| Level | Label | Definition | Examples |
| --- | --- | --- | --- |
| **P0** | **Critical** | System down, data loss, security breach, all users blocked, or core financial calculation wrong | MongoDB connection lost, JWT signing key exposed, journal entry debit/credit mismatch, all users receive 500 |
| **P1** | **High** | Major feature completely broken, no workaround exists, significant business workflow blocked | Party creation returns 500 for all users, sales invoice PDF not generating, login fails for valid credentials |
| **P2** | **Medium** | Feature impaired but workaround exists; non-critical feature broken; impacts subset of users | Inventory report missing column (but CSV export works), Nepali translation missing on settings page (but English works), rate limit too aggressive (wait 1 min) |
| **P3** | **Low** | Cosmetic, minor UI alignment, typo, tooltip improvement, edge case error not user-facing | Button misaligned on mobile (390px), misspelled label in reports, log message typo, non-critical console warning |

### Severity Assignment Guidelines

- **Does the bug cause incorrect financial figures?** → P0 (data integrity)
- **Can the user complete their workflow without the fix?** If no → P1. If yes with extra steps → P2. If trivially ignorable → P3.
- **Does the bug affect all tenants or just edge-case configurations?** All → bump one level.
- **Is there a security implication?** Any auth bypass, data leak, or privilege escalation → P0 or P1 regardless of perceived impact.

---

## 3. Priority Matrix

Priority defines the fix/resolution timeline and is set jointly by QA and Product.

| Priority | Response SLA | Fix SLA | When to Use |
| --- | --- | --- | --- |
| **Urgent** | 1 hour | 4 hours | Production outage, data corruption, security vulnerability, all users blocked |
| **High** | 4 hours | 24 hours | Major feature broken for most users, release-blocking regression |
| **Medium** | 24 hours | 3 days | Feature impairment with workaround, minor regression, non-critical path |
| **Low** | 3 days | Next release | Cosmetic, enhancement request, edge-case, documentation |

### Priority × Severity Matrix

| | P0 Critical | P1 High | P2 Medium | P3 Low |
| --- | --- | --- | --- | --- |
| **Urgent** | Fix immediately, hotfix required | Immediate triage, consider hotfix | Rare — only if blocking release | — |
| **High** | Treat as Urgent | Fix in current sprint | Fix in current sprint if capacity | — |
| **Medium** | Treat as Urgent | Move to High | Fix in current/next sprint | Next sprint if time permits |
| **Low** | — | — | Schedule in backlog | Backlog |

---

## 4. Bug Lifecycle

```
                ┌─────────────┐
                │    NEW      │
                └──────┬──────┘
                       │ Triage
                       ▼
                ┌─────────────┐              ┌─────────────┐
                │  ASSIGNED   │ ◄─────────── │  REJECTED   │
                └──────┬──────┘              └─────────────┘
                       │ Developer picks up
                       ▼
                ┌─────────────┐              ┌─────────────┐
                │ IN PROGRESS │ ───────────► │  DUPLICATE  │
                └──────┬──────┘              └─────────────┘
                       │ Code fix + PR
                       ▼
                ┌─────────────┐
                │    FIXED    │
                └──────┬──────┘
                       │ Deployed to staging
                       ▼
                ┌─────────────┐
                │   RETEST    │
                └──────┬──────┘
                       │ QA verifies
                       ├────────── Failed? → Re-open → IN PROGRESS
                       ▼
                ┌─────────────┐
                │  VERIFIED   │
                └──────┬──────┘
                       │ Confirmed +
                       │ regression check
                       ▼
                ┌─────────────┐
                │   CLOSED    │
                └─────────────┘
```

### Lifecycle Rules

| Transition | Who | Requirements |
| --- | --- | --- |
| **New → Assigned** | QA Lead / Triage | Bug verified as valid, severity/priority set |
| **New → Rejected** | QA Lead | Not a bug (intended behavior / environment issue), with comment |
| **New → Duplicate** | QA Lead | Linked to existing open bug ID |
| **Assigned → In Progress** | Developer | Developer confirms they can reproduce |
| **In Progress → Fixed** | Developer | PR merged to staging, fix commit hash logged |
| **Fixed → Retest** | QA | Automated or manual: deploy to staging |
| **Retest → Verified** | QA | Bug confirmed fixed, no regression in related area |
| **Retest → In Progress** | QA | Fix failed or incomplete; re-open with details |
| **Verified → Closed** | QA Lead | Signed off for release |
| **Closed → Re-open** | QA / Developer | Regression found in later build; create new bug or re-open |

---

## 5. Screenshot / Screen Recording Guidelines

### Screenshots

| Requirement | Detail |
| --- | --- |
| **Format** | PNG (preferred) or JPEG. No BMP. |
| **File size** | < 5 MB per screenshot |
| **Naming** | `BUG-XXXX-description-viewport.png`<br>Example: `BUG-0427-402-missing-chrome-1920.png` |
| **Annotations** | Red boxes/circles highlight the defect. Arrows for navigation flow. |
| **Full page** | Capture full-page when the defect involves layout, overflow, or scrolling. |
| **Console** | Include browser DevTools Console tab in screenshot for JS errors. |
| **Network** | Include Network tab showing the failing request/response for API bugs. |
| **Responsive** | For UI bugs, capture at: 1920×1080 (desktop), 430×932 (mobile), 768×1024 (tablet). |

### Screen Recordings

| Requirement | Detail |
| --- | --- |
| **Format** | MP4 (H.264) or WebM |
| **Duration** | Max 60 seconds. Trim to relevant portion. |
| **File size** | < 10 MB. Use compression if needed. |
| **Naming** | `BUG-XXXX-description-recording.mp4` |
| **Tool** | OBS Studio, DevTools Recorder, or built-in OS screen recorder |
| **Step indicators** | Slow cursor movement. Pause 1–2 seconds on each step. |
| **DevTools** | Show Network tab and Console during recording for API bugs. |
| **Credentials** | Blur or mask any passwords, tokens, or personal data. |

### HAR Files (API/Network Bugs)

- Export HAR from Chrome DevTools → Network tab → Export HAR.
- Include only the relevant request(s). Redact sensitive headers (Authorization, Cookie).
- Name: `BUG-XXXX-har-export.har`

---

## 6. Environment Template

Include the following environment details in every bug report.

| Field | Example Values |
| --- | --- |
| **Browser** | Chrome 125, Firefox 127, Safari 17.5, Edge 125 |
| **OS** | Windows 11, macOS 14.5, iOS 17.5, Android 14 |
| **Device** | Desktop (Custom PC), MacBook Pro M3, iPhone 15 Pro, Samsung Galaxy S24 |
| **Screen Resolution** | 1920×1080, 430×932, 768×1024 |
| **Backend API Version** | `v2.4.1-rc3` or commit `a1b2c3d` |
| **Frontend Version** | `v2.4.1-rc3` or commit `d4e5f6g` |
| **Django Version** | `4.2.16` |
| **Python Version** | `3.11.9` |
| **MongoDB Version** | `7.0.12` |
| **Database Name** | `RhinoKhata_dashboard` (production) or `test_RhinoKhata_*` (test) |
| **Network** | Local `localhost`, staging `staging.rhinokhata.com`, production `app.rhinokhata.com` |
| **Auth Method** | JWT Bearer token, Platform setup token |
| **Feature Flags Active** | `pf-mobile-api: true`, `pf-billing-automation: true`, `pf-advanced-reports: false` |

---

## 7. Example Filled Bug Report

```
╔═══════════════════════════════════════════════════════════════╗
║                   RHINOKHATA BUG REPORT                       ║
╠═══════════════════════════════════════════════════════════════╣
║ Bug ID:       BUG-0427                                        ║
║ Title:        POST /parties returns 200 instead of 402        ║
║               when workspace trial expired                     ║
║ Product:      Billing / Party Management                      ║
║ Severity:     P1 - High                                       ║
║ Priority:     Urgent                                          ║
║ Environment:  Staging v2.4.1-rc3                              ║
║ Build:        a1b2c3d                                          ║
║ Discovered:   2026-06-26 14:30 NPT                            ║
║ Reported By:  QA Engineer <qa@rhinokhata.com>                  ║
║ Assigned To:  [unassigned]                                    ║
║ Status:       New                                              ║
║ Component:    backend.api.parties                             ║
║ Correlation:  RhinoKhata-bug0427-trace-id                      ║
║ Regression:   Yes — introduced in PR #1842                    ║
║ Tags:         billing, 402-gating, party, regression          ║
╠═══════════════════════════════════════════════════════════════╣
║ PRECONDITIONS:                                                ║
║ • Workspace with expired trial subscription                   ║
║   (trialEndDate in the past)                                  ║
║ • Valid JWT Bearer token for that workspace                   ║
║ • pf-billing-automation feature flag = true                   ║
║ • No active paid subscription                                 ║
╠═══════════════════════════════════════════════════════════════╣
║ STEPS TO REPRODUCE:                                           ║
║                                                               ║
║ 1. Register:                                                   ║
║    POST /api/register                                          ║
║    {                                                           ║
║      "email": "bug0427@test.rhinokhata.com",                   ║
║      "password": "Test@1234",                                  ║
║      "businessName": "Bug 0427 Co",                           ║
║      "workspaceName": "bug0427-workspace"                     ║
║    }                                                           ║
║    → 200, capture token                                       ║
║                                                               ║
║ 2. Force trial expiry (MongoDB shell):                         ║
║    db.workspaces.updateOne(                                    ║
║      {email: "bug0427@test.rhinokhata.com"},                   ║
║      {$set: {trialEndDate: ISODate("2026-01-01T00:00:00Z")}}   ║
║    )                                                           ║
║                                                               ║
║ 3. Send party creation:                                        ║
║    POST /api/parties                                           ║
║    Authorization: Bearer <token>                               ║
║    {                                                           ║
║      "name": "Expired Customer",                               ║
║      "type": "customer",                                       ║
║      "email": "customer@test.com",                             ║
║      "phone": "9800000000"                                     ║
║    }                                                           ║
║                                                               ║
║ 4. Observe HTTP response                                       ║
║                                                               ║
║ (Alternative: Step 2 can be skipped if using a workspace       ║
║  that naturally expired.)                                      ║
╠═══════════════════════════════════════════════════════════════╣
║ EXPECTED RESULT:                                              ║
║ HTTP 402 Payment Required                                     ║
║ {                                                             ║
║   "error": "workspace_expired",                                ║
║   "detail": "Your workspace trial has expired. Please          ║
║              subscribe to continue using RhinoKhata.",         ║
║   "billing_url": "https://app.rhinokhata.com/billing",        ║
║   "correlation_id": "RhinoKhata-bug0427-trace-id"              ║
║ }                                                             ║
║                                                               ║
║ Party creation should be blocked for expired workspaces.      ║
║ Read endpoints (GET /api/health) should still work.           ║
╠═══════════════════════════════════════════════════════════════╣
║ ACTUAL RESULT:                                                ║
║ HTTP 200 OK                                                   ║
║ {                                                             ║
║   "_id": "507f1f77bcf86cd799439012",                          ║
║   "workspaceId": "abc123",                                    ║
║   "name": "Expired Customer",                                 ║
║   "type": "customer",                                         ║
║   "email": "customer@test.com",                               ║
║   "phone": "9800000000"                                       ║
║ }                                                             ║
║                                                               ║
║ Party was created successfully even though the workspace       ║
║ trial had expired. No 402 billing gate was triggered.         ║
║ The billing middleware appears to be skipping the check        ║
║ for POST /api/parties.                                        ║
╠═══════════════════════════════════════════════════════════════╣
║ SCREENSHOTS / LOGS:                                           ║
║ • bug-0427-network-tab.png (showing 200 for POST /parties)    ║
║ • bug-0427-mongo-state.png (showing expired trialEndDate)     ║
║ • bug-0427-backend-log.txt (Django debug logs)                ║
╠═══════════════════════════════════════════════════════════════╣
║ ENVIRONMENT:                                                  ║
║ Browser:     N/A (API test)                                   ║
║ Backend:     v2.4.1-rc3 (a1b2c3d)                            ║
║ Django:      4.2.16                                           ║
║ MongoDB:     7.0.12                                           ║
║ Database:    staging_RhinoKhata                                ║
║ Network:     staging.rhinokhata.com                           ║
║ Flags:       pf-billing-automation: true                      ║
╠═══════════════════════════════════════════════════════════════╣
║ WORKAROUND:                                                   ║
║ None for the tenant user. Platform admin can temporarily      ║
║ disable pf-billing-automation flag to bypass gating           ║
║ (not recommended — disables billing for all tenants).         ║
║ Extend trial manually via platform admin panel.               ║
╠═══════════════════════════════════════════════════════════════╣
║ ROOT CAUSE ANALYSIS (filled by developer):                    ║
║                                                               ║
║ [To be filled after assignment]                               ║
║ PR #1842 refactored the billing middleware and moved          ║
║ the gating check from the base ViewSet dispatch() to only     ║
║ specific ViewSets. Parties ViewSet was missed.                ║
║                                                               ║
║ Fix: Add BillingGateMixin to PartyViewSet or add              ║
║ billing check in parties ViewSet dispatch().                  ║
║ PR: #1903                                                    ║
╚═══════════════════════════════════════════════════════════════╝
```

---

## Appendix A: Quick Reference — Bug Report Checklist

Use this checklist before submitting a bug:

- [ ] Bug is not a duplicate of an existing open report (search by title + component)
- [ ] Steps to reproduce are complete, numbered, and include exact payloads
- [ ] Preconditions are clearly stated
- [ ] Expected vs actual result are clearly differentiated
- [ ] Severity and Priority are set according to definitions
- [ ] Environment fields are all populated
- [ ] Correlation ID from the failing request is included
- [ ] Screenshots/recordings attached and named per convention
- [ ] Har/network logs attached for API bugs
- [ ] Workaround documented if known
- [ ] Regression box checked with "Yes" + PR number if applicable
- [ ] Tags assigned (billing, auth, ui, mobile, regression, etc.)

## Appendix B: Common Rejection Reasons

Bugs may be rejected if:

| Reason | Explanation |
| --- | --- |
| **Not reproducible** | QA must provide precise steps. If developer cannot reproduce on clean environment, bug returns to QA. |
| **Environment issue** | Bug caused by local misconfiguration, stale cache, or missing env vars. |
| **Intended behavior** | Feature works as designed per spec. Verify with Product before filing. |
| **Missing information** | Steps, payloads, environment, or screenshots incomplete. |
| **Duplicate** | Same defect already tracked. Link to existing bug. |

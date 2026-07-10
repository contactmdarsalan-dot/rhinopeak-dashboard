# Module 1: Authentication & User Management

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M01 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | [Module 2 — Multi-Tenancy] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Authentication module handles user identity, registration, login, session management, password management, and OAuth integration. It serves both workspace users (tenant-scoped) and platform administrators (SaaS-level).

---

## 2. Functional Requirements

### FR-01: User Registration
Users register with email and password. Optionally via Google OAuth.

| Field | Type | Constraints |
|---|---|---|
| email | String | Unique, valid email format, max 255 chars |
| password | String | Min 8 chars, 1 uppercase, 1 number, hashed with bcrypt |
| fullName | String | Required, max 100 chars |
| phone | String | Optional, Nepali mobile format (+977-XXXXXXXXX) |
| workspaceName | String | Required for new workspace signup |

**Flow:**
1. User submits registration form
2. Validate email uniqueness across all workspaces
3. Hash password with bcrypt (cost factor 12)
4. Create workspace [Module 2]
5. Create user with `owner` role
6. Issue access + refresh tokens
7. Return workspace and user data

### FR-02: Email + Password Login
Authenticate with email and password.

| Input | Validation |
|---|---|
| email | Must exist and be active |
| password | Must match bcrypt hash |
| workspaceId | Required for multi-workspace users |
| deviceInfo | Optional — stored in session |

**Rate limiting:**
- 5 failed attempts → 15-minute lockout
- 10 failed attempts → 60-minute lockout + admin notification

### FR-03: Google OAuth Login
Users authenticate via Google OAuth 2.0.

**Flow:**
1. Frontend redirects to Google OAuth URL
2. Google returns authorization code
3. Backend exchanges code for tokens
4. Fetch user profile (email, name, avatar)
5. Match email to existing user or create new
6. Issue session tokens

### FR-04: Token Management

| Token Type | Storage | Expiry | Refreshable |
|---|---|---|---|
| **Access Token** | Client (memory/secure cookie) | 15 minutes | Via refresh token |
| **Refresh Token** | Client (secure cookie) | 30 days | Yes, rolling |
| **Session Record** | MongoDB `sessions` collection | 30 days | Extends on refresh |

### FR-05: Password Reset

**Flow:**
1. User requests password reset (email required)
2. System generates 6-digit code, stores in `password_reset_tokens`
3. Code expires in 15 minutes
4. User submits code + new password
5. Validate code, hash new password, update user record
6. Invalidate all existing sessions

### FR-06: Logout
Invalidate current session. Optionally invalidate all sessions.

### FR-07: Session Management
Users can view and revoke active sessions (web + mobile).

### FR-08: Account Deactivation
- User can deactivate their own account
- Owner can deactivate other workspace users
- Deactivated users cannot log in; data preserved for audit

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | One email cannot be registered to multiple active workspaces. To join a second workspace, use the invite flow. |
| BR-02 | Workspace owner cannot be deleted or have their role changed. Ownership transfer requires a 2-step verification flow. |
| BR-03 | Session tokens are opaque 64-byte random strings, stored as SHA-256 hash + unique salt in the database. |
| BR-04 | Inactive sessions (no activity for 90 days) are auto-revoked. |
| BR-05 | Password history of last 5 passwords is maintained; new password cannot match any of the last 5. |
| BR-06 | Registration requires email verification (click link or enter OTP) before first login. |
| BR-07 | Google OAuth users must set a password for the account to use email/password login. |

---

## 4. Data Model

### `users` Collection

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | Auto-generated |
| `workspaceId` | ObjectId | Parent workspace |
| `email` | String (indexed, unique per workspace) | Login identifier |
| `passwordHash` | String | bcrypt hash (null for OAuth-only users) |
| `fullName` | String | Display name |
| `phone` | String | Mobile number |
| `avatarUrl` | String | Profile photo URL |
| `roleId` | ObjectId | Reference to roles collection |
| `isActive` | Boolean | Account status |
| `isVerified` | Boolean | Email verified |
| `googleId` | String | Google OAuth ID (optional) |
| `lastLogin` | DateTime | Last successful login |
| `passwordHistory` | Array<String> | Last 5 password hashes |
| `passwordChangedAt` | DateTime | Last password change |
| `createdAt` | DateTime | Account creation |
| `updatedAt` | DateTime | Last update |

### `sessions` Collection

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | Auto-generated |
| `userId` | ObjectId (indexed) | Session owner |
| `workspaceId` | ObjectId | Scoped workspace |
| `tokenHash` | String | SHA-256 of access token |
| `tokenSalt` | String | Unique salt per token |
| `refreshTokenHash` | String | SHA-256 of refresh token |
| `deviceInfo` | String | Browser/device identification |
| `ipAddress` | String | Login IP |
| `lastActivity` | DateTime | Last request time |
| `expiresAt` | DateTime (TTL index) | Auto-delete on expiry |

### `password_reset_tokens` Collection

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | Auto-generated |
| `email` | String | User's email |
| `code` | String | 6-digit code (hashed) |
| `expiresAt` | DateTime (TTL index) | Expires in 15 minutes |
| `used` | Boolean | Whether code was consumed |

---

## 5. User Interface Requirements

### UI-01: Login Page
- Email + password fields
- "Remember me" checkbox
- Google OAuth button
- "Forgot password" link
- Link to registration
- Error display for invalid credentials, locked accounts

### UI-02: Registration Page
- Full name, email, phone (optional), password, confirm password
- Workspace name field
- Google OAuth button
- Terms of service checkbox
- Password strength indicator

### UI-03: Password Reset Flow
- Step 1: Enter email → submit
- Step 2: Enter OTP from email
- Step 3: Enter new password + confirm
- Step 4: Success confirmation with login button

### UI-04: Session Management Screen
- Table of active sessions (device, IP, last activity)
- "Revoke" button per session
- "Revoke all other sessions" button

---

## 6. Permissions & Roles

| Action | Owner | Admin | Member | Platform Admin |
|---|---|---|---|---|
| Register new user | ✅ | ✅ | ❌ | ✅ (any workspace) |
| Deactivate user | ✅ | ✅ (non-admin) | ❌ | ✅ |
| View user list | ✅ | ✅ | ✅ | ✅ |
| View user details | ✅ | ✅ | ✅ | ✅ |
| Change user role | ✅ | ❌ | ❌ | ✅ |
| Reset user password | ✅ | ✅ (self) | ✅ (self) | ✅ |
| View active sessions | ✅ | ✅ | ✅ (self) | ✅ |
| Revoke any session | ✅ | ✅ | ❌ | ✅ |

---

## 7. Integrations

| Integration | Purpose | Direction |
|---|---|---|
| [Module 2 — Multi-Tenancy] | Workspace-scoped user creation | Dependency |
| [Module 35 — Nepal Compliance] | PAN linking to user profile | Optional |
| Google OAuth 2.0 | Social login | External |

---

## 8. Error Handling

| Scenario | HTTP Code | Error Code | Message |
|---|---|---|---|
| Invalid email/password | 401 | AUTH_001 | "Invalid email or password" |
| Account locked | 423 | AUTH_002 | "Account temporarily locked. Try again in X minutes." |
| Email already registered | 409 | AUTH_003 | "Email already registered" |
| Invalid/expired reset code | 400 | AUTH_004 | "Invalid or expired reset code" |
| Session expired | 401 | AUTH_005 | "Session expired. Please login again." |
| Email not verified | 403 | AUTH_006 | "Please verify your email before logging in" |
| Weak password | 400 | AUTH_007 | "Password must be at least 8 characters with 1 uppercase letter and 1 number" |

---

## 9. Performance Requirements

| Metric | Target |
|---|---|
| Login response time (P95) | <500ms |
| Registration response time (P95) | <1s |
| Token refresh response time (P95) | <200ms |
| Concurrent login capacity | 100 req/s per instance |
| Password hash time (bcrypt cost 12) | ~250ms |

---

## 10. Acceptance Criteria

| AC-ID | Criterion |
|---|---|
| AC-01 | User can register with email + password and immediately log in after email verification |
| AC-02 | User can log in with Google OAuth in one click |
| AC-03 | Login with wrong password 5 times locks the account for 15 minutes |
| AC-04 | Access token is rejected after 15 minutes; refresh token works to get new access token |
| AC-05 | Password reset flow completes within 2 minutes with valid OTP |
| AC-06 | User can see and revoke active sessions |
| AC-07 | Owner can deactivate any workspace user; member can only deactivate self |
| AC-08 | 100 concurrent login requests complete with <5% error rate |

---

*End of Module 1 — Authentication & User Management*

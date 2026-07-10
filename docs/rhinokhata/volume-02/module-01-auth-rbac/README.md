# Module 01: Authentication & Role-Based Access Control (RBAC)

> **Volume 2:** Complete SRS  
> **Module:** 01 of 35  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** None (foundation module)

---

## 1. Description & Purpose

The Authentication & RBAC module provides the foundational security layer for the entire RhinoKhata platform. It manages user identity, authentication, session management, multi-factor authentication, and fine-grained permission control.

## 2. Functional Requirements

### 2.1 Registration

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUTH-001 | User must register with email and password | P0 |
| RK-REQ-AUTH-002 | Password must be minimum 8 characters, contain uppercase, lowercase, number | P0 |
| RK-REQ-AUTH-003 | Email verification via OTP sent to registered email | P0 |
| RK-REQ-AUTH-004 | Google OAuth (GSI) single sign-on | P1 |
| RK-REQ-AUTH-005 | Registration must create a new workspace for the user | P0 |
| RK-REQ-AUTH-006 | Registration must be protected by CAPTCHA after 3 failed attempts | P1 |
| RK-REQ-AUTH-007 | Rate limit: max 10 registration attempts per IP per 5 minutes | P0 |

### 2.2 Login & Session

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUTH-010 | User must login with email and password | P0 |
| RK-REQ-AUTH-011 | Successful login returns access token (15 min TTL) and refresh token (7 day TTL) | P0 |
| RK-REQ-AUTH-012 | Refresh token rotation — old token invalidated on each refresh | P0 |
| RK-REQ-AUTH-013 | Logout must invalidate current refresh token | P0 |
| RK-REQ-AUTH-014 | Rate limit: max 20 login attempts per IP per 5 minutes | P0 |
| RK-REQ-AUTH-015 | Concurrent session limit: max 5 sessions per user | P1 |
| RK-REQ-AUTH-016 | Session listing: user can view all active sessions | P1 |
| RK-REQ-AUTH-017 | Session revocation: user can terminate any other session | P1 |

### 2.3 Multi-Factor Authentication (MFA)

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUTH-020 | MFA setup via TOTP (Time-based One-Time Password) | P1 |
| RK-REQ-AUTH-021 | MFA verification on login when enabled | P1 |
| RK-REQ-AUTH-022 | Recovery codes (10 codes) provided on MFA setup | P1 |
| RK-REQ-AUTH-023 | MFA disable requires current password + TOTP verification | P2 |
| RK-REQ-AUTH-024 | MFA status visible in user settings | P1 |

### 2.4 Password Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUTH-030 | Password reset request via email OTP | P0 |
| RK-REQ-AUTH-031 | Password reset OTP expires after 15 minutes | P0 |
| RK-REQ-AUTH-032 | Password change requires current password verification | P0 |
| RK-REQ-AUTH-033 | Previous 5 passwords cannot be reused | P1 |
| RK-REQ-AUTH-034 | Password expiry: optional 90-day rotation policy | P2 |

### 2.5 API Key Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUTH-040 | Users can generate API keys for programmatic access | P1 |
| RK-REQ-AUTH-041 | API keys have configurable expiry (max 1 year) | P1 |
| RK-REQ-AUTH-042 | API keys can be revoked individually | P1 |
| RK-REQ-AUTH-043 | API key last-used timestamp tracked | P2 |

### 2.6 Role-Based Access Control

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUTH-050 | System provides 4 default roles: Owner, Admin, Staff, Viewer | P0 |
| RK-REQ-AUTH-051 | Custom roles can be created with any combination of permissions | P0 |
| RK-REQ-AUTH-052 | Permission matrix covers 16 areas: Dashboard, Sales, Parties, Customers, Purchases, Expenses, Inventory, Cash & Bank, Accounting, Documents, Reminders, Reports, Team, Billing, Settings, Manufacturing | P0 |
| RK-REQ-AUTH-053 | Each permission area has view, create, edit, delete granularity | P0 |
| RK-REQ-AUTH-054 | Owner role has immutable full access | P0 |
| RK-REQ-AUTH-055 | Role changes are logged in audit trail | P1 |
| RK-REQ-AUTH-056 | Max 10 custom roles per workspace (Pro plan limit) | P1 |

### 2.7 Team Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUTH-060 | Owner/Admin can invite users via email | P0 |
| RK-REQ-AUTH-061 | Invitation includes role assignment | P0 |
| RK-REQ-AUTH-062 | Invitation expires after 7 days | P1 |
| RK-REQ-AUTH-063 | Users can be removed from workspace | P0 |
| RK-REQ-AUTH-064 | User count enforced against plan limits | P0 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-AUTH-001 | Access tokens must be short-lived (15 min). Refresh tokens must be long-lived (7 days) with rotation |
| RK-BR-AUTH-002 | All API requests (except /auth/* and /health) require valid access token |
| RK-BR-AUTH-003 | Token must include workspaceId claim for multi-tenant isolation |
| RK-BR-AUTH-004 | Platform admin tokens must not include workspaceId |
| RK-BR-AUTH-005 | Password hash must use bcrypt with cost factor 12 |
| RK-BR-AUTH-006 | Audit log entries for auth events must include IP address, user agent, and timestamp |
| RK-BR-AUTH-007 | Account lockout after 10 consecutive failed login attempts (30 min cooldown) |

## 4. Data Requirements

### 4.1 Entities

**User**
| Field | Type | Rules |
|-------|------|-------|
| id | string (UUID) | PK, auto-generated |
| workspaceId | string | FK to workspace |
| email | string | Unique within workspace |
| passwordHash | string | bcrypt, never returned |
| name | string | Required, 2-100 chars |
| role | string | FK to role definition |
| status | enum | active, invited, suspended |
| mfaEnabled | boolean | Default false |
| mfaSecret | string | Encrypted, only on setup |
| lastLogin | datetime | Null until first login |
| createdAt | datetime | Auto |

**Session**
| Field | Type | Rules |
|-------|------|-------|
| id | string (UUID) | PK |
| userId | string | FK to user |
| refreshToken | string | Hashed, never stored plaintext |
| deviceInfo | string | User agent |
| ipAddress | string | From request |
| expiresAt | datetime | 7 days from creation |
| revoked | boolean | Default false |

**Role**
| Field | Type | Rules |
|-------|------|-------|
| id | string (UUID) | PK |
| workspaceId | string | FK |
| name | string | Unique within workspace |
| permissions | string[] | Array of permission keys |
| systemRole | boolean | true for default roles (immutable) |

### 4.2 Permission Keys

```
dashboard.view
sales.view | sales.create | sales.edit | sales.delete
parties.view | parties.create | parties.edit | parties.delete
customers.view | customers.create | customers.edit | customers.delete
purchases.view | purchases.create | purchases.edit | purchases.delete
expenses.view | expenses.create | expenses.edit | expenses.delete
inventory.view | inventory.create | inventory.edit | inventory.delete
cashbank.view | cashbank.create | cashbank.edit | cashbank.delete
accounting.view | accounting.create | accounting.edit | accounting.delete
documents.view | documents.create | documents.edit | documents.delete
reminders.view | reminders.create | reminders.edit | reminders.delete
reports.view | reports.create | reports.edit | reports.delete
team.view | team.create | team.edit | team.delete
billing.view | billing.edit
settings.view | settings.edit
manufacturing.view | manufacturing.create | manufacturing.edit | manufacturing.delete
```

## 5. UI Requirements

### Pages

| Page | Route | Access |
|------|-------|--------|
| Login | /login | Public |
| Register | /register | Public |
| Password Reset | /reset-password | Public |
| MFA Setup | /settings/security | Owner, Admin |
| Team Management | /team | Owner, Admin |
| Role Editor | /team/roles | Owner, Admin |
| API Keys | /settings/developer | Owner, Admin |

## 6. Workflow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant API as API
    participant DB as MongoDB
    
    U->>F: Enter email + password
    F->>API: POST /auth/login
    API->>DB: Verify credentials
    alt Invalid
        API-->>F: 401 + error
        F-->>U: Show error
    else MFA Required
        API-->>F: 200 + mfaRequired flag
        F->>U: Prompt for TOTP
        U->>F: Enter TOTP code
        F->>API: POST /auth/mfa/verify
        API-->>F: 200 + tokens
    else Valid
        API-->>F: 200 + access + refresh tokens
    end
    F->>U: Redirect to dashboard
```

## 7. Permission Matrix

| Area | View | Create | Edit | Delete |
|------|------|--------|------|--------|
| Dashboard | O,A,S,V | — | — | — |
| Sales | O,A,S,V | O,A,S | O,A,S | O,A |
| Parties | O,A,S,V | O,A,S | O,A,S | O,A |
| Customers | O,A,S,V | O,A,S | O,A,S | O,A |
| Purchases | O,A,S,V | O,A,S | O,A,S | O,A |
| Expenses | O,A,S,V | O,A,S | O,A,S | O,A |
| Inventory | O,A,S,V | O,A,S | O,A,S | O,A |
| Cash & Bank | O,A,S,V | O,A,S | O,A,S | O,A |
| Accounting | O,A,S | O,A | O,A | O |
| Documents | O,A,S,V | O,A,S | O,A,S | O,A |
| Reminders | O,A,S | O,A,S | O,A,S | O,A |
| Reports | O,A,S,V | O,A,S | O,A,S | O,A |
| Team | O,A | O,A | O,A | O |
| Billing | O,A | — | O | — |
| Settings | O,A | — | O | — |
| Manufacturing | O,A,S,V | O,A,S | O,A,S | O,A |

**Legend:** O=Owner, A=Admin, S=Staff, V=Viewer

## 8. Integration Points

| System | Integration | Data Flow |
|--------|-------------|-----------|
| Google OAuth | OAuth 2.0 | User identity from Google |
| Email Service | Transactional | Verification OTP, password reset |
| All Modules | Permission check | Every API call validates permissions via middleware |

## 9. Error Handling

| Error | HTTP Code | Message |
|-------|-----------|---------|
| Invalid credentials | 401 | "Invalid email or password" |
| Account locked | 423 | "Account temporarily locked. Try again in 30 minutes" |
| Token expired | 401 | "Access token expired" |
| Invalid refresh token | 401 | "Invalid refresh token" |
| MFA required | 200 | mfaRequired: true flag |
| Invalid MFA code | 401 | "Invalid verification code" |
| Permission denied | 403 | "Insufficient permissions" |
| Email already exists | 409 | "An account with this email already exists" |

## 10. Non-functional Requirements

| Requirement | Target |
|-------------|--------|
| Login API response time (P95) | <500ms |
| Token validation overhead | <10ms per request |
| Password hash time | 250-350ms (bcrypt cost 12) |
| Max concurrent logins per workspace | 100 |
| Session cleanup interval | Every hour (expired sessions) |
| Audit retention | 12 months |

---

## Related Documentation
- **API**: [Authentication & RBAC APIs](../../volume-05/02-auth-apis.md)
- **Database**: [Schema Reference](../../volume-04/02-user-auth-collections.md)
- **UI**: [Screen Designs](../../volume-06/03-layout-navigation.md)
- **SRS**: [Module Authentication & RBAC](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Authentication & RBAC APIs](../../volume-05/02-auth-apis.md)
- **Database**: [Schema Reference](../../volume-04/02-user-auth-collections.md)
- **UI**: [Screen Designs](../../volume-06/03-layout-navigation.md)
- **SRS**: [Module Authentication & RBAC](./README.md) (this document)

---

*End of Module 01: Authentication & RBAC*

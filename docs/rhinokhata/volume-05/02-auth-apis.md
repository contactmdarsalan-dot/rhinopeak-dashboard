# Chapter 02: Authentication & Authorization APIs

> **Volume 5:** API Documentation  
> **Chapter:** 02 of 20  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Registration

### POST /api/v1/auth/register

Creates a new user account and workspace.

**Request:**
```json
{
  "name": "Ram Sharma",
  "email": "ram@example.com",
  "password": "SecurePass123!",
  "workspaceName": "Ram Steel Industries",
  "workspaceCategory": "manufacturing",
  "country": "NP",
  "timezone": "Asia/Kathmandu"
}
```

**Response (201):**
```json
{
  "data": {
    "user": {
      "id": "usr-001",
      "name": "Ram Sharma",
      "email": "ram@example.com",
      "role": "owner",
      "status": "active"
    },
    "workspace": {
      "id": "wks-001",
      "name": "Ram Steel Industries",
      "slug": "ram-steel",
      "plan": "starter",
      "status": "trialing",
      "trialEndsAt": "2026-08-02T10:30:00Z"
    },
    "tokens": {
      "accessToken": "eyJhbG...",
      "refreshToken": "eyJhbG...",
      "expiresIn": 900
    }
  }
}
```

**Errors:** `409` — email already registered

---

## 2. Login

### POST /api/v1/auth/login

**Request:**
```json
{
  "email": "ram@example.com",
  "password": "SecurePass123!",
  "workspaceId": "wks-001"
}
```

**Response (200):**
```json
{
  "data": {
    "user": { "id": "usr-001", "name": "Ram Sharma", "role": "owner" },
    "workspace": { "id": "wks-001", "name": "Ram Steel Industries" },
    "tokens": {
      "accessToken": "eyJhbG...",
      "refreshToken": "eyJhbG...",
      "expiresIn": 900
    },
    "mfaRequired": false
  }
}
```

**Errors:** `401` — invalid credentials, `403` — account suspended

### With MFA

If MFA enabled, login returns `mfaToken`:

```json
{
  "data": {
    "mfaRequired": true,
    "mfaToken": "mfa-temp-token-abc"
  }
}
```

### POST /api/v1/auth/mfa/verify

```json
{
  "mfaToken": "mfa-temp-token-abc",
  "code": "123456"
}
```

**Response:** Same as login with `tokens`.

---

## 3. Token Management

### POST /api/v1/auth/refresh

**Request:**
```json
{
  "refreshToken": "eyJhbG..."
}
```

**Response (200):**
```json
{
  "data": {
    "accessToken": "eyJhbG...",
    "refreshToken": "eyJhbG...",  // rotated
    "expiresIn": 900
  }
}
```

### POST /api/v1/auth/logout

**Headers:** `Authorization: Bearer <access_token>`

**Response:** `204 No Content`

Invalidates both access and refresh tokens.

### GET /api/v1/auth/sessions

List active sessions for current user.

**Response (200):**
```json
{
  "data": [
    {
      "id": "sess-001",
      "userAgent": "Mozilla/5.0...",
      "ipAddress": "192.168.1.1",
      "createdAt": "2026-07-15T10:30:00Z",
      "lastActivityAt": "2026-07-15T11:45:00Z",
      "isCurrent": true
    }
  ]
}
```

### DELETE /api/v1/auth/sessions/{sessionId}

Revoke a specific session.

**Response:** `204 No Content`

---

## 4. MFA Management

### POST /api/v1/auth/mfa/setup

**Response (200):**
```json
{
  "data": {
    "secret": "JBSWY3DPEHPK3PXP",
    "qrCodeUrl": "otpauth://totp/RhinoKhata:ram@example.com?secret=...",
    "backupCodes": ["ABCD-1234", "EFGH-5678", "IJKL-9012"]
  }
}
```

### POST /api/v1/auth/mfa/confirm

```json
{
  "code": "123456"
}
```

**Response:** `204 No Content` — MFA enabled.

### DELETE /api/v1/auth/mfa

Disable MFA (requires current password).

```json
{
  "password": "SecurePass123!"
}
```

**Response:** `204 No Content`

---

## 5. Password Management

### POST /api/v1/auth/password/reset

Request password reset email.

```json
{
  "email": "ram@example.com"
}
```

**Response:** `200` (always returns success to avoid email enumeration)

### POST /api/v1/auth/password/reset/confirm

```json
{
  "token": "reset-token-from-email",
  "newPassword": "NewSecurePass456!"
}
```

**Response:** `204 No Content`

### POST /api/v1/auth/password/change

```json
{
  "currentPassword": "SecurePass123!",
  "newPassword": "NewSecurePass456!"
}
```

**Response:** `204 No Content`

---

## 6. Role & Permission Management

### GET /api/v1/auth/roles

List roles in current workspace.

**Response (200):**
```json
{
  "data": [
    {
      "id": "role-001",
      "name": "Sales Manager",
      "slug": "sales-manager",
      "description": "Can manage sales module",
      "systemRole": false,
      "permissions": [
        "sales.order.create",
        "sales.order.read",
        "sales.order.update",
        "sales.order.approve",
        "customer.read",
        "customer.update",
        "report.sales.read"
      ],
      "userCount": 3
    }
  ]
}
```

### POST /api/v1/auth/roles

```json
{
  "name": "Inventory Clerk",
  "slug": "inventory-clerk",
  "description": "Can manage inventory",
  "permissions": [
    "inventory.product.read",
    "inventory.product.update",
    "inventory.stock.read",
    "inventory.movement.create"
  ]
}
```

### PATCH /api/v1/auth/roles/{roleId}

Update role name or permissions.

### DELETE /api/v1/auth/roles/{roleId}

Remove role (fails if users assigned).

### POST /api/v1/auth/users/{userId}/role

Assign role to user.

```json
{
  "roleId": "role-001"
}
```

---

## 7. Permission Reference

| Permission | Description |
|-----------|-------------|
| `{module}.{entity}.create` | Create records |
| `{module}.{entity}.read` | Read/view records |
| `{module}.{entity}.update` | Update records |
| `{module}.{entity}.delete` | Soft-delete records |
| `{module}.{entity}.approve` | Approve/reject documents |
| `{module}.{entity}.manage` | All CRUD + approve |
| `{module}.*` | All actions on all entities in module |
| `*.report.read` | Read all reports |
| `*.settings.read` | Read settings across modules |
| `*.settings.update` | Update settings across modules |

**Modules:** `auth`, `workspace`, `crm`, `sales`, `pos`, `purchase`, `inventory`, `wms`, `manufacturing`, `accounting`, `banking`, `payroll`, `hr`, `fixedAssets`, `projects`, `helpdesk`, `reports`, `settings`

---

*End of Chapter 02: Authentication & Authorization APIs*

# Chapter 03: Workspace & Settings APIs

> **Volume 5:** API Documentation  
> **Chapter:** 03 of 20  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Workspace CRUD

### GET /api/v1/workspaces

List workspaces (platform admin only).

### GET /api/v1/workspaces/{workspaceId}

**Response (200):**
```json
{
  "data": {
    "id": "wks-001",
    "name": "Ram Steel Industries",
    "slug": "ram-steel",
    "category": "manufacturing",
    "country": "NP",
    "timezone": "Asia/Kathmandu",
    "plan": "enterprise",
    "status": "active",
    "ownerUserId": "usr-001",
    "settings": {
      "currency": "NPR",
      "fiscalYearStart": "Shrawan",
      "dateFormat": "BS",
      "timezone": "Asia/Kathmandu",
      "language": "ne"
    },
    "limits": {
      "maxUsers": 50,
      "maxStorageGB": 100,
      "maxApiRequestsPerMin": 5000
    },
    "createdAt": "2026-01-01T00:00:00Z"
  }
}
```

### PATCH /api/v1/workspaces/{workspaceId}

```json
{
  "name": "Ram Steel & Alloys Pvt Ltd",
  "category": "manufacturing",
  "timezone": "Asia/Kathmandu"
}
```

### DELETE /api/v1/workspaces/{workspaceId}

Soft-deletes workspace. Data retained for 30 days.

---

## 2. Member Management

### GET /api/v1/workspaces/{workspaceId}/members

**Response (200):**
```json
{
  "data": [
    {
      "userId": "usr-001",
      "name": "Ram Sharma",
      "email": "ram@steel.com",
      "role": "owner",
      "status": "active",
      "joinedAt": "2026-01-01T00:00:00Z"
    }
  ]
}
```

### POST /api/v1/workspaces/{workspaceId}/members/invite

```json
{
  "email": "sita@steel.com",
  "roleId": "role-001",
  "message": "Welcome to Ram Steel!"
}
```

**Response (201):** Invitation sent (creates user in `invited` status).

### PATCH /api/v1/workspaces/{workspaceId}/members/{userId}

```json
{
  "roleId": "role-002"
}
```

### DELETE /api/v1/workspaces/{workspaceId}/members/{userId}

Removes member from workspace.

---

## 3. Subscription & Billing

### GET /api/v1/workspaces/{workspaceId}/subscription

```json
{
  "data": {
    "plan": "enterprise",
    "status": "active",
    "startedAt": "2026-01-01T00:00:00Z",
    "renewalDate": "2027-01-01T00:00:00Z",
    "billingCycle": "annual",
    "amount": 9999.00,
    "currency": "NPR",
    "paymentMethod": "card",
    "invoiceUrl": "https://..."
  }
}
```

### POST /api/v1/workspaces/{workspaceId}/subscription/change

```json
{
  "plan": "enterprise",
  "billingCycle": "annual"
}
```

### POST /api/v1/workspaces/{workspaceId}/subscription/cancel

Cancels at end of current billing period.

---

## 4. Settings

### GET /api/v1/settings

**Response (200):**
```json
{
  "data": {
    "businessName": "Ram Steel Industries",
    "currency": "NPR",
    "language": "en",
    "timezone": "Asia/Kathmandu",
    "fiscalYearStart": "Shrawan",
    "taxRate": 13.0,
    "invoicePrefix": "INV-",
    "receiptFooter": "Thank you for your business!",
    "compactTables": false,
    "lowStockAlerts": true,
    "twoFactorEnabled": true,
    "dateFormat": "BS"
  }
}
```

### PATCH /api/v1/settings

```json
{
  "currency": "NPR",
  "taxRate": 13.0,
  "invoicePrefix": "RK-INV-",
  "receiptFooter": "धन्यवाद !"
}
```

---

*End of Chapter 03: Workspace & Settings APIs*

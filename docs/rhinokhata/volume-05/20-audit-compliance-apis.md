# Chapter 20: Audit & Compliance APIs

> **Volume 5:** API Documentation  
> **Chapter:** 20 of 20  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Audit Trail

### GET /api/v1/audit/logs

**Query Parameters:** `?userId=usr-001&action=create&module=sales&resourceId=SALE-2026-0042&from=2026-07-01&to=2026-07-31&page=1&pageSize=20`

```json
{
  "data": [
    {
      "id": "audit-001",
      "hash": "a1b2c3d4e5f6...",
      "previousHash": "0f1e2d3c4b5a...",
      "actor": { "id": "usr-001", "name": "Ram Sharma" },
      "action": "create",
      "module": "sales",
      "resource": "order",
      "resourceId": "SALE-2026-0042",
      "details": { "before": null, "after": { "status": "draft", "total": 91247.50 } },
      "ipAddress": "192.168.1.1",
      "userAgent": "Mozilla/5.0...",
      "requestId": "req-abc-123",
      "timestamp": "2026-07-15T10:30:00Z"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1450, "totalPages": 73 }
}
```

### GET /api/v1/audit/logs/export

Export audit logs as CSV or Excel.

**Query Parameters:** `?format=csv&from=2026-01-01&to=2026-12-31`

### GET /api/v1/audit/logs/integrity-check

Verify audit hash chain integrity.

```json
{
  "data": {
    "status": "verified",
    "totalEntries": 15420,
    "lastVerifiedHash": "a1b2c3d4e5f6...",
    "verifiedAt": "2026-07-04T10:30:00Z",
    "anomalies": 0
  }
}
```

---

## 2. User Access Audits

### GET /api/v1/audit/user-login-history

**Query Parameters:** `?userId=usr-001&from=2026-07-01&to=2026-07-31`

```json
{
  "data": [
    {
      "userId": "usr-001",
      "email": "ram@example.com",
      "success": true,
      "ipAddress": "192.168.1.1",
      "device": "Chrome 128 / Windows 11",
      "location": "Kathmandu, Nepal",
      "timestamp": "2026-07-15T09:00:00Z"
    }
  ]
}
```

### GET /api/v1/audit/permission-changes

### GET /api/v1/audit/inactive-users

**Query Parameters:** `?days=90`

```json
{
  "data": [
    {
      "userId": "usr-015",
      "name": "Hari Thapa",
      "email": "hari@example.com",
      "lastLogin": "2026-03-15T10:30:00Z",
      "daysSinceLogin": 111
    }
  ]
}
```

---

## 3. Data Audits

### GET /api/v1/audit/data-exports

### GET /api/v1/audit/bulk-operations

**Query Parameters:** `?operationType=import&from=2026-07-01`

```json
{
  "data": [
    {
      "id": "bulk-001",
      "type": "import",
      "entityType": "inventory",
      "totalRows": 150,
      "successRows": 148,
      "errorRows": 2,
      "initiatedBy": { "id": "usr-001", "name": "Ram Sharma" },
      "completedAt": "2026-07-15T11:00:00Z",
      "errors": [
        { "row": 12, "field": "sku", "error": "Duplicate SKU" }
      ]
    }
  ]
}
```

---

## 4. Compliance Dashboard

### GET /api/v1/compliance/dashboard

```json
{
  "data": {
    "overallScore": 85,
    "checks": [
      { "name": "Segregation of Duties", "status": "pass", "score": 100 },
      { "name": "Audit Log Integrity", "status": "pass", "score": 100 },
      { "name": "Data Retention", "status": "warn", "score": 70, "detail": "5 records nearing retention limit" },
      { "name": "Password Policy", "status": "fail", "score": 40, "detail": "3 users with passwords older than 90 days" }
    ],
    "lastAssessment": "2026-07-04T10:00:00Z"
  }
}
```

### GET /api/v1/compliance/checklist

Return compliance checklist per module.

---

## 5. Data Retention

### GET /api/v1/compliance/retention-policies

### POST /api/v1/compliance/retention-policies

```json
{
  "entityType": "audit.logs",
  "retentionDays": 1825,
  "action": "archive",
  "isActive": true
}
```

### POST /api/v1/compliance/retention/execute

Execute retention policy purge/archive.

---

## 6. Audit Reports

### POST /api/v1/audit/reports/generate

```json
{
  "type": "full_audit_trail",
  "filters": { "from": "2026-01-01", "to": "2026-12-31" },
  "format": "pdf"
}
```

### GET /api/v1/audit/reports/{reportId}/download

### GET /api/v1/audit/reports/exception

```json
{
  "data": {
    "totalExceptions": 23,
    "categories": {
      "failed_login": 12,
      "permission_denied": 8,
      "policy_violation": 3
    },
    "recent": [
      {
        "timestamp": "2026-07-15T09:15:00Z",
        "type": "failed_login",
        "userId": "usr-012",
        "details": "Incorrect password (3rd attempt)",
        "severity": "medium"
      }
    ]
  }
}
```

---

## 7. ISO Compliance

### GET /api/v1/compliance/iso/reports

List ISO compliance reports.

### POST /api/v1/compliance/iso/assessment

```json
{
  "standard": "ISO_27001",
  "domain": "access_control",
  "status": "compliant",
  "evidenceUrls": ["https://storage.rhinokhata.com/evidence/acl-review-2026-07.pdf"],
  "reviewedBy": "usr-001",
  "nextReviewDate": "2026-10-04"
}
```

---

*End of Chapter 20: Audit & Compliance APIs*

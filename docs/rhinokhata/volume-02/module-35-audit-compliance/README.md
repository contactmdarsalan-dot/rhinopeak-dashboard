# Module 35: Audit & Compliance

> **Volume 2:** Complete SRS  
> **Module:** 35 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** All modules (cross-cutting)

---

## 1. Description & Purpose

The Audit & Compliance module provides a comprehensive audit trail across all system activities, regulatory compliance checks, data retention policies, internal control monitoring, and audit reporting. It ensures the platform meets auditability requirements for financial, operational, and regulatory purposes.

## 2. Functional Requirements

### 2.1 System Audit Trail

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUD-001 | Record all CRUD operations across all modules | P0 |
| RK-REQ-AUD-002 | Audit entry: user, action, resource type, resource ID, timestamp, IP, old/new values | P0 |
| RK-REQ-AUD-003 | Tamper-evident audit log: append-only with hash chain | P1 |
| RK-REQ-AUD-004 | Audit log search: by user, resource, action, date range | P0 |
| RK-REQ-AUD-005 | Audit export to CSV/Excel | P1 |

### 2.2 User & Access Audits

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUD-010 | User login history: success, failure, IP, device, location | P0 |
| RK-REQ-AUD-011 | Permission change audit: who changed what role for whom | P0 |
| RK-REQ-AUD-012 | MFA enable/disable/change audit | P1 |
| RK-REQ-AUD-013 | Inactive user review report (90+ days no login) | P1 |

### 2.3 Data Audits

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUD-020 | Data export audit: who exported what, format, date | P1 |
| RK-REQ-AUD-021 | Data deletion audit (soft-delete tracking) | P1 |
| RK-REQ-AUD-022 | Data modification audit before/after for sensitive fields | P1 |
| RK-REQ-AUD-023 | Bulk operation audit: import, batch update, mass delete | P1 |

### 2.4 Compliance Checks

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUD-030 | Segregation of duties check: incompatible role combinations | P2 |
| RK-REQ-AUD-031 | Periodic certification: user access review workflow | P2 |
| RK-REQ-AUD-032 | Regulatory compliance checklist per module | P2 |
| RK-REQ-AUD-033 | Data retention compliance: auto-purge schedule | P2 |

### 2.5 Internal Controls

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUD-040 | Journal entry approval and lock tracking | P0 |
| RK-REQ-AUD-041 | Document approval chain audit trail | P0 |
| RK-REQ-AUD-042 | Dual control: sensitive actions require two-person approval | P1 |

### 2.6 Audit Reports

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-AUD-050 | Full audit trail report: all changes in date range | P0 |
| RK-REQ-AUD-051 | User activity report: actions by specific user | P0 |
| RK-REQ-AUD-052 | Permission change report | P1 |
| RK-REQ-AUD-053 | Exception report: failed logins, permission denials, policy violations | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-AUD-001 | Audit logs are append-only; cannot be modified or deleted |
| RK-BR-AUD-002 | Audit log retention: minimum 5 years for financial transactions, 3 years for others |
| RK-BR-AUD-003 | Audit log timestamps in UTC with offset |
| RK-BR-AUD-004 | Deleted records show as soft-delete with restorer info if recovered |
| RK-BR-AUD-005 | Audit hash chain validated periodically (integrity check) |
| RK-BR-AUD-006 | Bulk operations logged with a single batch ID referencing all affected records |

## 4. Data Requirements

### AuditLog Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| workspaceId | string |
| userId | string |
| action | enum (create, update, delete, approve, reject, export, login, logout, permission_change) |
| resourceType | string (module + entity) |
| resourceId | string |
| previousValues | JSON (null for create) |
| newValues | JSON (null for delete) |
| ipAddress | string |
| userAgent | string |
| timestamp | datetime (UTC) |
| batchId | string (null for single) |

### IntegrityCheck Entity

| Field | Type |
|-------|------|
| id | string |
| lastLogId | string |
| lastHash | string |
| checkedAt | datetime |
| status | enum (passed, failed) |
| failedLogs | string[] |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Audit Dashboard | /audit |
| Audit Log Viewer | /audit/logs |
| User Access Review | /audit/user-access |
| Audit Reports | /audit/reports |
| Integrity Check | /audit/integrity |
| Data Retention Settings | /audit/retention |
| Compliance Dashboard | /audit/compliance |

### Audit Log Viewer UI

```
┌──────────────────────────────────────────────────────────────┐
│  AUDIT LOG                      [Search] [Filter] [Export]   │
├───────┬──────────┬──────────┬────────────────┬───────────────┤
│ Date   │ User     │ Action   │ Resource       │ Detail        │
│───────┼──────────┼──────────┼────────────────┼───────────────┤
│ 03-15 │ ram@...  │ UPDATE   │ PO-2026-005    │ Amount:       │
│ 10:30 │          │          │                │ ₹50K→₹55K    │
│───────┼──────────┼──────────┼────────────────┼───────────────┤
│ 03-15 │ sita@... │ APPROVE  │ PO-2026-005    │ Approved by   │
│ 10:45 │          │          │                │ department    │
│───────┼──────────┼──────────┼────────────────┼───────────────┤
│ 03-15 │ hari@... │ LOGIN    │ Session        │ IP: 192...    │
│ 08:00 │          │          │                │ Chrome/Edge   │
│───────┼──────────┼──────────┼────────────────┼───────────────┤
│ 03-14 │ admin@.. │ PERM_CHG │ User: gita     │ Added role:   │
│ 16:20 │          │          │                │ Sales Mgr     │
└───────┴──────────┴──────────┴────────────────┴───────────────┘
```

## 6. Reports

| Report | Description |
|--------|-------------|
| Full Audit Trail | All activities in date range |
| User Activity | Actions by specific user |
| Permission Changes | Role/access changes tracked |
| Exception Report | Failed logins, permission denials |
| Integrity Report | Audit log chain validation result |
| Data Retention | Records purged/pending purge |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| All modules | Universal audit event capture |
| Security | Audit log tamper detection |
| Accounting | Journal entry audit |
| Compliance | Regulatory audit readiness |

---

## Related Documentation
- **API**: [Audit & Compliance APIs](../../volume-05/20-audit-compliance-apis.md)
- **SRS**: [Module Audit & Compliance](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Audit & Compliance APIs](../../volume-05/20-audit-compliance-apis.md)
- **SRS**: [Module Audit & Compliance](./README.md) (this document)

---

*End of Module 35: Audit & Compliance*

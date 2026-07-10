# Module 16: Quality Management System (QMS)

> **Volume 2:** Complete SRS  
> **Module:** 16 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 10 (Inventory), Module 13 (Manufacturing)

---

## 1. Description & Purpose

The QMS module provides end-to-end quality control: incoming inspection, in-process QC, final QC, outbound QC, non-conformance tracking, corrective/preventive actions (CAPA), quality document control, and supplier quality rating. Supports sampling plans, QC checklists, and pass/hold/reject decisions.

## 2. Functional Requirements

### 2.1 Quality Checks

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-QMS-001 | QC check creation per product, lot, or transaction | P0 |
| RK-REQ-QMS-002 | QC type: Incoming, In-Process, Final, Outbound | P0 |
| RK-REQ-QMS-003 | QC checklist template per product or product category | P1 |
| RK-REQ-QMS-004 | Individual test parameters with spec limits (LSL, USL, target) | P0 |
| RK-REQ-QMS-005 | Pass/Fail per parameter and overall | P0 |
| RK-REQ-QMS-006 | QC decision: Pass, Hold, Reject | P0 |
| RK-REQ-QMS-007 | QC re-inspection after failure | P1 |
| RK-REQ-QMS-008 | Sampling plan configuration (AQL, sample size) | P2 |

### 2.2 Non-Conformance (NC)

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-QMS-010 | Non-conformance report from failed QC | P1 |
| RK-REQ-QMS-011 | NC severity: Minor, Major, Critical | P1 |
| RK-REQ-QMS-012 | NC root cause analysis (fishbone, 5-why template) | P1 |
| RK-REQ-QMS-013 | NC disposition: Rework, Accept (concession), Scrap, Return to Supplier | P1 |
| RK-REQ-QMS-014 | NC closure with verification | P1 |

### 2.3 CAPA

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-QMS-020 | CAPA from NC or external audit finding | P1 |
| RK-REQ-QMS-021 | CAPA: root cause, action plan, owner, due date, status | P1 |
| RK-REQ-QMS-022 | CAPA effectiveness check (verify fix worked) | P1 |
| RK-REQ-QMS-023 | CAPA escalation on overdue | P2 |

### 2.4 Supplier Quality

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-QMS-030 | Supplier incoming QC by lot | P1 |
| RK-REQ-QMS-031 | Supplier quality score: % pass rate, delivery defect rate | P1 |
| RK-REQ-QMS-032 | Supplier NCR (non-conformance report) | P2 |

### 2.5 Quality Documents

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-QMS-040 | Certificate of Analysis (COA) generation | P1 |
| RK-REQ-QMS-041 | Quality spec document attachment | P1 |
| RK-REQ-QMS-042 | Quality manual and SOP links | P2 |

### 2.6 QC at Key Business Points

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-QMS-050 | QC at purchase receipt (GRN) | P0 |
| RK-REQ-QMS-051 | QC at manufacturing completion | P0 |
| RK-REQ-QMS-052 | QC at stock transfer receipt | P1 |
| RK-REQ-QMS-053 | QC before outbound shipment | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-QMS-001 | QC at receipt blocks inventory until QC decision (hold stock) |
| RK-BR-QMS-002 | QC failure moves stock to Quarantine Zone (WMS) |
| RK-BR-QMS-003 | Rejected stock cannot be sold; disposition required |
| RK-BR-QMS-004 | Reworked items require re-inspection |
| RK-BR-QMS-005 | CAPA due date auto-escalated to manager if overdue |
| RK-BR-QMS-006 | QC sample size follows AQL table (ANSI/ASQ Z1.4) |

## 4. Data Requirements

### QualityCheck Entity

| Field | Type |
|-------|------|
| id | string |
| workspaceId | string |
| qcType | enum (incoming, inProcess, final, outbound) |
| productId | string |
| batchId | string (optional) |
| transactionId | string (PO, WO, transfer) |
| templateId | string |
| parameters | QCParameter[] |
| result | enum (pass, hold, reject) |
| inspectorId | string |
| checkedAt | datetime |

### NonConformance Entity

| Field | Type |
|-------|------|
| id | string |
| qcCheckId | string |
| severity | enum (minor, major, critical) |
| description | string |
| rootCause | string |
| causeType | enum (material, process, equipment, human, design) |
| disposition | enum (rework, accept, scrap, return) |
| capaId | string (null) |
| status | enum (open, investigation, resolution, closed) |

### CAPA Entity

| Field | Type |
|-------|------|
| id | string |
| title | string |
| source | enum (nc, audit, complaint, risk) |
| sourceId | string |
| rootCause | string |
| actionPlan | string |
| assignedTo | string |
| dueDate | datetime |
| status | enum (open, inProgress, verification, closed, cancelled) |
| effectivenessCheck | string (result text) |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| QMS Dashboard | /qms |
| QC Checklist Templates | /qms/templates |
| QC Checks (All) | /qms/checks |
| QC Batch Detail | /qms/checks/:id |
| Non-Conformance | /qms/non-conformance |
| CAPA | /qms/capa |
| Supplier Quality | /qms/supplier-quality |
| COA Generator | /qms/coa |
| Quality Reports | /qms/reports |

## 6. Reports

| Report | Description |
|--------|-------------|
| QC Summary | Total checks by type, pass/hold/reject rates |
| Supplier Quality Score | % pass rate per supplier |
| NC Trend | Non-conformance count by severity over time |
| CAPA Status | Open/closed/delayed CAPAs |
| Reject Analysis | Rejection reasons by product/category |
| COA | Certificate of Analysis per batch |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Inventory | Hold/release stock based on QC decision |
| Purchasing | QC at GRN, supplier NCR |
| Manufacturing | QC at production completion, NC from process |
| WMS | Quarantine zone for failed stock |
| CRM | Customer complaint → NC → CAPA |
| Documents | COA, quality spec attachments |

---

## Related Documentation
- **API**: [Quality Management (QMS) APIs](../../volume-05/09-system-integration-apis.md)
- **Database**: [Schema Reference](../../volume-04/13-schema-version-history.md)
- **SRS**: [Module Quality Management (QMS)](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Quality Management (QMS) APIs](../../volume-05/09-system-integration-apis.md)
- **Database**: [Schema Reference](../../volume-04/13-schema-version-history.md)
- **SRS**: [Module Quality Management (QMS)](./README.md) (this document)

---

*End of Module 16: QMS*

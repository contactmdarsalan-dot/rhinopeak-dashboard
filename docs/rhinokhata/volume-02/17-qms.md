# Module 17: Quality Management System (QMS)

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M17 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | [Module 14 — Work Orders], [Module 9 — Purchasing] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The QMS module manages quality processes including inspection plans, QC tickets, non-conformance reports (NCR), corrective and preventive actions (CAPA), and supplier quality scoring.

---

## 2. Functional Requirements

### FR-01: Inspection Plans
| Field | Type | Description |
|---|---|---|
| name | String | |
| productId | ObjectId | Optional (product-specific or generic) |
| operationId | ObjectId | Optional (operation-specific) |
| type | Enum | "incoming" | "in_process" | "finished_good" |
| checkpoints | Array | Individual test/check definitions |

### Inspection Checkpoints

| Field | Type |
|---|---|
| description | String |
| type | "quantitative" | "qualitative" | "pass_fail" |
| specMin | Number (quantitative) |
| specMax | Number (quantitative) |
| uom | String |
| samplingPlan | "100%" | "aql_normal" | "aql_reduced" |

### FR-02: QC Tickets
- Created from inspection plan or ad-hoc
- Linked to: GRN (incoming), work order operation (in-process), product (finished)
- Status: "open" → "in_progress" → "completed" → "closed"
- Result: "pass" | "fail" | "conditional_pass"
- Attach photos, notes

### FR-03: Non-Conformance Report (NCR)
| Field | Type |
|---|---|
| ncrNumber | Auto-generated (NCR-<seq>) |
| source | "inspection" | "customer_complaint" | "internal" |
| relatedRecordType | String |
| relatedRecordId | ObjectId |
| description | String |
| severity | "minor" | "major" | "critical" |
| disposition | "use_as_is" | "rework" | "reject" | "scrap" |
| rootCause | String |
| status | "open" → "investigating" → "dispositioned" → "closed" |

### FR-04: CAPA (Corrective and Preventive Action)
| Field | Type |
|---|---|
| capaNumber | Auto-generated (CAPA-<seq>) |
| ncrId | ObjectId |
| type | "corrective" | "preventive" |
| rootCause | String |
| actionPlan | String |
| assignedTo | ObjectId |
| dueDate | DateTime |
| effectivenessCheck | String |
| status | "open" → "in_progress" → "under_review" → "closed" |

### FR-05: Supplier Quality Scoring
- Score by: incoming inspection pass rate, delivery accuracy, response time
- Score range: 0–100
- Automatic downgrade if score < threshold

### FR-06: Quality Dashboards
- NCR trend chart (by month, by product, by severity)
- First-pass yield (FPY) by product
- Supplier quality scoreboard
- CAPA closure rate
- Rejection rate by work center

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Critical NCR automatically triggers a CAPA. |
| BR-02 | A product with 3+ NCRs in 30 days is auto-flagged for quality review. |
| BR-03 | QC ticket must be completed before work order operation can close. |
| BR-04 | Supplier score <60 triggers automatic sourcing review. |

---

## 4. Data Model

### `qc_tickets` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `ticketNumber` | String |
| `inspectionPlanId` | ObjectId |
| `referenceType` | String |
| `referenceId` | ObjectId |
| `checkpoints` | Array (results) |
| `result` | String |
| `inspectedBy` | ObjectId |
| `inspectedAt` | DateTime |
| `status` | String |

### `ncr` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `ncrNumber` | String |
| `source` | String |
| `severity` | String |
| `description` | String |
| `disposition` | String |
| `rootCause` | String |
| `status` | String |
| `relatedRecordType` | String |
| `relatedRecordId` | ObjectId |

### `capa` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `capaNumber` | String |
| `ncrId` | ObjectId |
| `type` | String |
| `actionPlan` | String |
| `assignedTo` | ObjectId |
| `dueDate` | DateTime |
| `effectivenessCheck` | String |
| `status` | String |

---

*End of Module 17 — Quality Management System (QMS)*

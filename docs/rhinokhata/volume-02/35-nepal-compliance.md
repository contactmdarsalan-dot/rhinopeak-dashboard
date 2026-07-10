# Module 35: Nepal Compliance (TDS, VAT, IRD)

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M35 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | [Module 18 — Accounting], [Module 6 — Sales], [Module 9 — Purchasing], [Module 21 — Payroll] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Nepal Compliance module is a core differentiator for RhinoKhata. It handles all Nepal-specific tax and regulatory requirements: PAN/VAT validation, TDS calculation and reporting, IRD e-Invoicing, VAT return generation, and fiscal year management.

---

## 2. Functional Requirements

### FR-01: PAN/VAT Validation
- Validate PAN format: 9 alphanumeric characters (e.g., 123456789)
- Validate VAT format: 9 digits
- PAN/VAT lookup against IRD database (future)
- Auto-format and normalize PAN/VAT on entry
- PAN/VAT displayed on invoices and reports

### FR-02: TDS (Tax Deducted at Source)

#### TDS on Payment (Section 87–93 of Income Tax Act)
TDS is deducted on payments to suppliers/contractors above thresholds:

| Payment Type | TDS Rate | Threshold (NPR) |
|---|---|---|
| Contract/Service | 1.5% | 50,000 |
| Rent (Building) | 10% | 100,000 |
| Rent (Land) | 5% | 100,000 |
| Commission/Brokerage | 15% | 50,000 |
| Interest | 15% | 50,000 |
| Professional Services (CA, lawyer) | 15% | 100,000 |
| Dividend | 5% | No threshold |

#### TDS on Salary
- Calculated as per Nepal income tax slabs (see [Module 21 — Payroll])
- Monthly deduction from employee salary
- Annual TDS return filing

### FR-03: TDS Workflow
1. Supplier bill created → TDS applicability checked
2. TDS amount calculated and shown on bill
3. Payment recorded → TDS deducted from payment
4. TDS certificate generated for supplier
5. TDS return prepared (monthly/quarterly)

### FR-04: VAT Management
| Scenario | Rate | Notes |
|---|---|---|
| Standard goods/services | 13% | Default |
| Exempt supplies | 0% | Agriculture, education, health |
| Export | 0% | Zero-rated |
| Import | 13% | Paid at customs |

#### VAT Return (Nepal)
- Monthly VAT return (by 25th of next month)
- Output VAT (sales) - Input VAT (purchases) = Net VAT payable
- Input VAT credit carried forward if negative

### FR-05: IRD e-Invoicing
- Real-time invoice reporting to IRD
- Invoice data format as per IRD specification
- IRD invoice number allocation (if required)
- Batch upload for offline scenarios
- IRD API integration (live/sandbox)

### FR-06: Fiscal Year Management
- Default fiscal year: July 16 – July 15 (Nepali standard)
- Fiscal year auto-open/close
- Opening balance carry-forward across fiscal years
- Period locking per fiscal year

### FR-07: Bikram Sambat (BS) Calendar
- BS date picker in all date fields
- BS ↔ AD conversion
- BS dates on invoices, reports, forms
- Nepal public holiday calendar

### FR-08: Compliance Reports
| Report | Frequency | Description |
|---|---|---|
| TDS Register | Monthly | All TDS deductions made |
| TDS Certificate | Per payment | Certificate for supplier |
| TDS Return | Monthly/Quarterly | Consolidated return for IRD |
| VAT Return | Monthly | Output VAT, Input VAT, Net payable |
| IRD Sales Register | Monthly | All taxable sales |
| Purchase Register | Monthly | All taxable purchases |
| E-Invoice Log | Real-time | IRD e-Invoice status |
| Annual TDS Summary | Yearly | Full year TDS statement |

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | TDS is applied at payment time, not invoice time (Nepal rule). |
| BR-02 | TDS threshold is per supplier per fiscal year. Once cumulative exceeds threshold, all subsequent payments have TDS. |
| BR-03 | VAT must be shown separately on all invoices (13% default). |
| BR-04 | Input VAT credit can only be claimed if supplier has valid PAN. |
| BR-05 | e-Invoice must be sent to IRD within 24 hours of invoice creation. |
| BR-06 | Fiscal year closing generates closing entries and opens new year with opening balances. |

---

## 4. Data Model

### `e_invoice_logs` Collection

| Field | Type | Description |
|---|---|---|
| `workspaceId` | ObjectId | |
| `invoiceId` | ObjectId | Linked sales invoice |
| `irdInvoiceNumber` | String | IRD-assigned number |
| `submissionDate` | DateTime | |
| `status` | "pending" | "submitted" | "acknowledged" | "failed" |
| `irdResponse` | Embedded | IRD API response |
| `retryCount` | Number | |

### `tax_reports` Collection

| Field | Type | Description |
|---|---|---|
| `workspaceId` | ObjectId | |
| `type` | "tds" | "vat" | "ird_sales" | "ird_purchase" |
| `period` | String (YYYY-MM) | |
| `data` | Embedded | Report data |
| `status` | "draft" | "ready" | "filed" |
| `filedDate` | DateTime | |
| `acknowledgment` | String | IRD acknowledgment ref |

---

## 5. User Interface Requirements

### UI-01: Tax Configuration
- VAT rate defaults
- TDS section configuration (rate, threshold per section)
- PAN/VAT number validation display
- E-Invoice settings (IRD API key, connection status)

### UI-02: TDS Dashboard
- TDS deducted (this month, YTD)
- TDS payable
- TDS certificate generation
- TDS return status (draft → filed)

### UI-03: VAT Dashboard
- Output VAT vs Input VAT summary
- Net VAT payable/refund
- Monthly VAT return status

### UI-04: E-Invoice Dashboard
- Connected/disconnected status with IRD
- Last sync time
- Failed invoices list (retry)
- E-Invoice statistics (submitted, acknowledged, failed)

---

## 6. Permissions

| Action | Owner | Admin | Accountant | Member |
|---|---|---|---|---|
| View tax config | ✅ | ✅ | ✅ | ❌ |
| Edit tax config | ✅ | ✅ | ❌ | ❌ |
| Generate TDS cert | ✅ | ✅ | ✅ | ❌ |
| File VAT return | ✅ | ✅ | ✅ | ❌ |
| View tax reports | ✅ | ✅ | ✅ | ✅ |
| Access IRD integration | ✅ | ✅ | ✅ | ❌ |

---

## 7. Integrations

| Integration | Purpose | Status |
|---|---|---|
| IRD e-Invoicing API | Real-time invoice submission | Planned |
| IRD PAN/VAT verification | PAN validation | Planned |
| IRS TDS portal | TDS return filing | Planned |
| Nepal Rastra Bank | Exchange rates (forex) | Future |
| NTA (Nepal Telecom Authority) | SMS for OTP/tax alerts | Future |

---

*End of Module 35 — Nepal Compliance*
*End of Volume 2 — Software Requirements Specification (SRS)*

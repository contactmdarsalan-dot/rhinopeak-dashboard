# Module 21: Payroll Management

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M21 |
| **Status** | Draft v1.0 |
| **Priority** | P2 — Medium |
| **Dependencies** | [Module 24 — HR], [Module 25 — Leave & Attendance], [Module 18 — Accounting] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Payroll module calculates employee salaries, deductions, taxes (TDS), social contributions (PF, gratuity), generates payslips, and posts journal entries to accounting. Supports Nepal-specific payroll rules.

---

## 2. Functional Requirements

### FR-01: Salary Structure
| Component | Type | Description |
|---|---|---|
| basicSalary | Number | Base pay |
| allowances | Embedded | HRA, DA, transport, medical, etc. |
| deductions | Embedded | PF, CIT, loan installment |
| taxRegime | Enum | "new" | "old" (Nepal tax regime) |
| annualSalary | Number | Computed |
| monthlySalary | Number | Computed |

### FR-02: Payroll Processing
- Monthly payroll run
- Select employees to process
- Calculate earnings (basic + allowances + overtime)
- Calculate deductions (PF, CIT, TDS, loan)
- Calculate TDS as per Nepal income tax slabs
- Generate payslips

### FR-03: Nepal TDS Calculation
Tax slabs for resident individuals (FY 2025-26):

| Slab (Annual NPR) | Rate |
|---|---|
| Up to 500,000 | 1% |
| 500,001 – 700,000 | 10% |
| 700,001 – 1,000,000 | 20% |
| 1,000,001 – 2,000,000 | 30% |
| Above 2,000,000 | 36% |

### FR-04: Social Contributions
- Provident Fund (PF): employee 10% + employer 10%
- Social Security Fund (SSF): as per Nepal regulations
- Citizens Investment Trust (CIT): employee contribution
- Gratuity: 8.33% of basic salary (accrued)

### FR-05: Payslip
- Monthly statement: earnings, deductions, net pay
- PDF download
- Email to employee

### FR-06: Payroll Accounting
- Auto-posts journal entry for salary expense
- Debit: Salary Expense account
- Credit: Salary Payable, PF Payable, TDS Payable, etc.

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | TDS is calculated on annualized salary (current month × 12). |
| BR-02 | PF deduction is capped at NPR 20,000/month (Nepal rule). |
| BR-03 | Overtime rate: 1.5× basic hourly rate for weekdays, 2× for holidays. |
| BR-04 | Salary journal entries are created per pay period, not per employee. |

---

## 4. Data Model

### `payroll_structures` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `employeeId` | ObjectId |
| `basicSalary` | Number |
| `allowances` | Embedded |
| `deductions` | Embedded |
| `effectiveFrom` | DateTime |

### `payroll_runs` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `periodMonth` | String (YYYY-MM) |
| `processedBy` | ObjectId |
| `totalSalary` | Number |
| `totalDeductions` | Number |
| `netPay` | Number |
| `status` | "draft" | "processed" | "paid" | "cancelled" |

### `payslips` Collection

| Field | Type |
|---|---|
| `payrollRunId` | ObjectId |
| `employeeId` | ObjectId |
| `earnings` | Embedded |
| `deductions` | Embedded |
| `netPay` | Number |
| `tdsAmount` | Number |
| `pfAmount` | Number |
| `bankAccount` | String |
| `status` | "generated" | "paid" |

---

*End of Module 21 — Payroll Management*

# Module 19: Payroll

> **Volume 2:** Complete SRS  
> **Module:** 19 of 35  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 22 (Employees), Module 17 (Accounting)

---

## 1. Description & Purpose

The Payroll module manages employee salary computation, deductions, tax calculation (Nepal-compliant with social security and CIT), pay slip generation, bulk salary processing, and statutory reporting. Supports multiple pay structures, overtime, bonuses, and loan deductions.

## 2. Functional Requirements

### 2.1 Pay Structure

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRL-001 | Pay structure creation: name, components, effective dates | P0 |
| RK-REQ-PRL-002 | Earning components: Basic, DA, HRA, Conveyance, Medical, Special Allowance, Overtime | P0 |
| RK-REQ-PRL-003 | Deduction components: EPF, CIT, Social Security Tax, Professional Tax, Loan Recovery, TDS | P0 |
| RK-REQ-PRL-004 | Each component: type (earning/deduction), calculation basis (fixed, % of basic, formula) | P0 |
| RK-REQ-PRL-005 | Formula engine for custom component calculation | P1 |
| RK-REQ-PRL-006 | Employee pay assignment (pay structure + effective date) | P0 |

### 2.2 Payroll Processing

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRL-010 | Monthly payroll run per pay group | P0 |
| RK-REQ-PRL-011 | Payroll run selects all active employees with assigned pay structure | P0 |
| RK-REQ-PRL-012 | Individual pay slip calculation | P0 |
| RK-REQ-PRL-013 | Bulk payslip generation | P0 |
| RK-REQ-PRL-014 | Payroll status: Draft, Approved, Posted, Paid | P0 |
| RK-REQ-PRL-015 | Payroll approval workflow | P0 |
| RK-REQ-PRL-016 | Payroll reversal for corrections | P1 |

### 2.3 Nepal Tax Compliance

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRL-020 | Social Security Tax (SST) calculation: 1% employee, 20% employer (Social Security Fund) | P0 |
| RK-REQ-PRL-021 | CIT deduction: 1-10% based on employee election (Citizen Investment Trust) | P1 |
| RK-REQ-PRL-022 | EPF contribution: 10% employee + 10% employer | P0 |
| RK-REQ-PRL-023 | Income Tax (TDS) slab-based calculation per Nepal FY | P1 |
| RK-REQ-PRL-024 | Annual tax reconciliation at FY end | P2 |

### 2.4 Leave & Attendance Integration

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRL-030 | Leave without pay deduction integration | P1 |
| RK-REQ-PRL-031 | Overtime calculation from attendance | P1 |
| RK-REQ-PRL-032 | Late/absent deduction rules | P1 |

### 2.5 Payslip & Reports

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRL-040 | Individual payslip with earnings, deductions, net pay | P0 |
| RK-REQ-PRL-041 | Payslip downloadable as PDF | P0 |
| RK-REQ-PRL-042 | Employee self-service: view/download payslips | P1 |
| RK-REQ-PRL-043 | Payroll register: summary of all employees for a period | P0 |
| RK-REQ-PRL-044 | Bank file generation for salary transfer | P1 |
| RK-REQ-PRL-045 | Annual tax return report | P2 |

### 2.6 Loan & Advance

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRL-050 | Employee loan/advance management | P1 |
| RK-REQ-PRL-051 | Loan deduction schedule (monthly EMI) | P1 |
| RK-REQ-PRL-052 | Loan balance tracking | P1 |

### 2.7 Gratuity & Bonus

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-PRL-060 | Festival bonus calculation (per Nepal labor law) | P1 |
| RK-REQ-PRL-061 | Gratuity calculation (vested % per year of service) | P2 |
| RK-REQ-PRL-062 | Full & final settlement on employee exit | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-PRL-001 | Payroll run cannot be duplicated for same period and pay group |
| RK-BR-PRL-002 | Approved payroll generates accounting entries automatically |
| RK-BR-PRL-003 | SST, EPF, CIT deducted at source and remitted to respective funds |
| RK-BR-PRL-004 | Employee pay change effective from next month unless prorated |
| RK-BR-PRL-005 | New employee in middle of month: prorated salary based on days worked |
| RK-BR-PRL-006 | Loan EMI cannot exceed 50% of net pay |
| RK-BR-PRL-007 | Full & final settlement includes last salary, leave encashment, gratuity |

## 4. Data Requirements

### PayStructure Entity

| Field | Type |
|-------|------|
| id | string |
| workspaceId | string |
| name | string |
| components | PayComponent[] |

### PayComponent Entity

| Field | Type |
|-------|------|
| id | string |
| name | string |
| type | enum (earning, deduction) |
| calculationType | enum (fixed, percentOfBasic, formula) |
| calculationValue | decimal (or formula string) |
| isTaxable | boolean |

### Payslip Entity

| Field | Type |
|-------|------|
| id | string |
| employeeId | string |
| payrollRunId | string |
| periodStart | datetime |
| periodEnd | datetime |
| earnings | ComponentAmount[] |
| deductions | ComponentAmount[] |
| grossPay | decimal |
| totalDeductions | decimal |
| netPay | decimal |
| status | enum (draft, approved, posted, paid) |

### PayrollRun Entity

| Field | Type |
|-------|------|
| id | string |
| payGroup | string |
| periodYear | int |
| periodMonth | int |
| totalEmployees | int |
| totalGross | decimal |
| totalDeductions | decimal |
| totalNet | decimal |
| status | enum (draft, approved, posted, paid, reversed) |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Payroll Dashboard | /payroll |
| Pay Structures | /payroll/pay-structures |
| Employee Pay | /payroll/employee-pay |
| Payroll Run | /payroll/run |
| Payroll Run Detail | /payroll/run/:id |
| Pay Slips | /payroll/payslips |
| Pay Slip Detail | /payroll/payslips/:id |
| Loans & Advances | /payroll/loans |
| Tax Reports | /payroll/tax-reports |
| Payroll Settings | /payroll/settings |

## 6. Reports

| Report | Description |
|--------|-------------|
| Payroll Register | All employees, earnings, deductions, net pay |
| Pay Slip | Individual employee monthly detail |
| Bank Transfer File | Bank-wise employee net pay listing |
| SST Statement | Social Security Tax summary |
| EPF Statement | Employee Provident Fund contributions |
| CIT Statement | Citizen Investment Trust deductions |
| Annual Tax Return | Yearly tax summary per employee |
| Loan Outstanding | Employee loan balances |
| Full & Final Settlement | Exit settlement calculation |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Employees | Employee master, pay assignment |
| Leave & Attendance | Leave deduction, OT calculation |
| Accounting | Auto-journal: salary expense, deductions payable |
| Banking | Bank transfer file for salary payment |
| Budgeting | Salary budget vs actual |
| Workflow | Payroll approval workflow |

---

## Related Documentation
- **API**: [Payroll Management APIs](../../volume-05/08-hr-payroll-fixed-assets-apis.md)
- **SRS**: [Module Payroll Management](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Payroll Management APIs](../../volume-05/08-hr-payroll-fixed-assets-apis.md)
- **SRS**: [Module Payroll Management](./README.md) (this document)

---

*End of Module 19: Payroll*

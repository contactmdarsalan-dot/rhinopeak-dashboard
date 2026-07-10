# Module 34: Nepal Compliance

> **Volume 2:** Complete SRS  
> **Module:** 34 of 35  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 17 (Accounting)

---

## 1. Description & Purpose

The Nepal Compliance module provides Nepal-specific legal, tax, and regulatory features: VAT/GST (13% standard), PAN validation, IRD integration, TDS (10/15/25%), Social Security Fund, EPF, CIT, Nepal fiscal year (Shrawan-Ashad), Nepal-specific chart of accounts, and compliance reporting for Inland Revenue Department (IRD) and Department of Customs.

## 2. Functional Requirements

### 2.1 Fiscal Year & Calendar

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-NPL-001 | Nepal fiscal year: Shrawan 1 to Ashad 31 (BS calendar) | P0 |
| RK-REQ-NPL-002 | Fiscal year naming: 2081/2082 format | P0 |
| RK-REQ-NPL-003 | Nepal calendar (Bikram Sambat) date handling | P0 |
| RK-REQ-NPL-004 | Gregorian ↔ Bikram Sambat conversion | P0 |
| RK-REQ-NPL-005 | Nepal public holiday calendar pre-seeded | P1 |

### 2.2 VAT (Value Added Tax)

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-NPL-010 | VAT rate 13% (standard) for goods and services | P0 |
| RK-REQ-NPL-011 | VAT exemption for specified goods (agriculture, education, health) | P0 |
| RK-REQ-NPL-012 | VAT zero-rated (exports) | P1 |
| RK-REQ-NPL-013 | VAT invoice format per IRD specification | P0 |
| RK-REQ-NPL-014 | VAT return: purchase book, sales book, monthly VAT return | P0 |
| RK-REQ-NPL-015 | VAT payable = output VAT - input VAT | P0 |
| RK-REQ-NPL-016 | IRD-compliant invoice QR code (IRD specification) | P1 |

### 2.3 PAN (Permanent Account Number)

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-NPL-020 | PAN validation (format and checksum) | P0 |
| RK-REQ-NPL-021 | IRD PAN verification API integration | P1 |
| RK-REQ-NPL-022 | PAN auto-population on customer/supplier creation | P1 |
| RK-REQ-NPL-023 | PAN required field for VAT-eligible transactions | P0 |

### 2.4 TDS (Tax Deducted at Source)

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-NPL-030 | TDS rates per nature of payment (10% rent, 15% contract, 25% service) | P1 |
| RK-REQ-NPL-031 | TDS calculation at payment time | P1 |
| RK-REQ-NPL-032 | TDS certificate generation (Form 26-like) | P1 |
| RK-REQ-NPL-033 | TDS return filing (monthly/quarterly) | P2 |

### 2.5 Social Security Fund (SSF)

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-NPL-040 | SSF contribution: 1% employee + 20% employer | P0 |
| RK-REQ-NPL-041 | SSF calculation on basic salary + DA | P0 |
| RK-REQ-NPL-042 | SSF remittance report | P1 |

### 2.6 EPF & CIT

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-NPL-050 | EPF: 10% employee + 10% employer on basic + DA | P0 |
| RK-REQ-NPL-051 | EPF remittance to Citizen Investment Fund | P1 |
| RK-REQ-NPL-052 | CIT: employee optional contribution (1-10%) | P1 |

### 2.7 Income Tax

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-NPL-060 | Nepal income tax slab for individuals (per current FY) | P1 |
| RK-REQ-NPL-061 | Annual tax reconciliation | P1 |
| RK-REQ-NPL-062 | Tax exemption: marriage registration, social security, life insurance | P2 |

### 2.8 IRD Integration

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-NPL-070 | IRD real-time invoice API integration (mandatory for Nepal) | P1 |
| RK-REQ-NPL-071 | IRD invoice QR code generation | P1 |
| RK-REQ-NPL-072 | IRD purchase book integration | P1 |
| RK-REQ-NPL-073 | IRD sales book integration | P1 |
| RK-REQ-NPL-074 | IRD VAT return API | P2 |

### 2.9 Nepal Chart of Accounts

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-NPL-080 | Pre-seeded Nepal-compliant chart of accounts | P0 |
| RK-REQ-NPL-081 | Accounts per Nepal Financial Reporting Standards (NFRS) | P1 |
| RK-REQ-NPL-082 | NFRS financial reporting format | P1 |

### 2.10 Customs & Excise

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-NPL-090 | Customs duty calculation (HS code basis) | P2 |
| RK-REQ-NPL-091 | Customs invoice format | P2 |
| RK-REQ-NPL-092 | Excise duty tracking (where applicable) | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-NPL-001 | VAT invoice mandatory for all B2B transactions above threshold |
| RK-BR-NPL-002 | PAN required on invoice for VAT transactions |
| RK-BR-NPL-003 | VAT rate fixed at 13% unless exempt/zero-rated |
| RK-BR-NPL-004 | TDS deducted at payment, not at invoice |
| RK-BR-NPL-005 | SSF/EPF calculated on gross basic salary |
| RK-BR-NPL-006 | Fiscal year starts Shrawan 1; period naming BS |
| RK-BR-NPL-007 | IRD invoice submission required within 24 hours |
| RK-BR-NPL-008 | VAT return filed by 25th of following month |

## 4. Data Requirements

### TaxRegistration Entity

| Field | Type |
|-------|------|
| id | string |
| workspaceId | string |
| panNumber | string |
| vatRegistered | boolean |
| vatNumber | string (optional, same as PAN for Nepal) |
| ssfRegistrationNo | string |
| epfRegistrationNo | string |
| businessType | enum (sole, partnership, pvtLtd, publicLtd, nonProfit) |
| companyRegistrationNo | string |

### MonthlyVATReturn Entity

| Field | Type |
|-------|------|
| id | string |
| workspaceId | string |
| fiscalYear | int |
| periodMonth | int (BS month) |
| totalSales | decimal |
| outputVAT | decimal |
| totalPurchases | decimal |
| inputVAT | decimal |
| vatPayable | decimal |
| status | enum (draft, filed, paid) |
| irdSubmissionId | string |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Nepal Compliance Dashboard | /nepal-compliance |
| Tax Registration | /nepal-compliance/registration |
| VAT Return | /nepal-compliance/vat |
| TDS Management | /nepal-compliance/tds |
| SSF Report | /nepal-compliance/ssf |
| EPF Report | /nepal-compliance/epf |
| IRD Integration | /nepal-compliance/ird |
| Fiscal Year Settings | /nepal-compliance/fiscal-year |
| NFRS Reports | /nepal-compliance/nfrs |

## 6. Reports

| Report | Description |
|--------|-------------|
| VAT Return (Monthly) | Sales book, purchase book, VAT payable |
| TDS Certificate | Per vendor/payment type TDS summary |
| SSF Statement | Employee + employer SSF contributions |
| EPF Statement | Employee + employer EPF contributions |
| Annual Tax Return | Employee income tax summary |
| PAN Verification Log | PAN lookup history |
| IRD Invoice Status | Invoices submitted to IRD |
| NFRS Financial Statements | BS, P&L per NFRS format |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Accounting | VAT accounts, TDS accounts, SSF/EPF accounts |
| Payroll | SSF, EPF, CIT, TDS salary deductions |
| Sales | VAT invoice, IRD invoice submission |
| Purchasing | Input VAT, TDS on supplier payments |
| Banking | Tax payment tracking |

---

## Related Documentation
- **API**: [Nepal Compliance APIs](../../volume-05/19-nepal-compliance-apis.md)
- **Database**: [Schema Reference](../../volume-04/11-data-dictionary.md)
- **SRS**: [Module Nepal Compliance](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Nepal Compliance APIs](../../volume-05/19-nepal-compliance-apis.md)
- **Database**: [Schema Reference](../../volume-04/11-data-dictionary.md)
- **SRS**: [Module Nepal Compliance](./README.md) (this document)

---

*End of Module 34: Nepal Compliance*

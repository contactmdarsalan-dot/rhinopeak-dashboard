# Module 04: Settings & Localization

> **Volume 2:** Complete SRS  
> **Module:** 04 of 35  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 01 (Auth), Module 02 (Multi-tenancy)

---

## 1. Description & Purpose

The Settings & Localization module provides workspace-level configuration, language support (Nepali/English), and localization for Nepalese business conventions (currency, date format, fiscal year, tax defaults).

## 2. Functional Requirements

### 2.1 Workspace Settings

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SET-001 | Workspace name, address, phone, email, logo editable | P0 |
| RK-REQ-SET-002 | Default currency configurable (NPR primary) | P0 |
| RK-REQ-SET-003 | Timezone configurable (default Asia/Kathmandu) | P0 |
| RK-REQ-SET-004 | Fiscal year start month configurable (default Shrawan — month 4) | P0 |
| RK-REQ-SET-005 | Language toggle between Nepali (ne) and English (en) | P0 |
| RK-REQ-SET-006 | Date format follows locale (ne: YYYY-MM-DD BS, en: YYYY-MM-DD AD) | P1 |
| RK-REQ-SET-007 | Number format: comma-separated thousands (Nepali: १,२३,४५६ style) | P1 |

### 2.2 Invoice Configuration

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SET-010 | 7 invoice templates available: A4, Thermal, Mini, POS, Proforma, Quotation, Sales Order | P0 |
| RK-REQ-SET-011 | Invoice number series with prefix, suffix, padding, and reset period (none/yearly/monthly) | P0 |
| RK-REQ-SET-012 | Default invoice template per business | P1 |
| RK-REQ-SET-013 | Invoice footer text (terms, bank details, PAN) configurable | P1 |

### 2.3 Tax Defaults

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SET-020 | Default VAT rate configurable (standard 13%) | P0 |
| RK-REQ-SET-021 | Default tax regime: with-VAT or without-VAT | P0 |
| RK-REQ-SET-022 | TDS rates configurable per deduction type (rent, contract, dividend, interest) | P1 |
| RK-REQ-SET-023 | PAN number stored per business | P0 |

### 2.4 Price Levels

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SET-030 | 5 default price levels: Retail, Wholesale, Dealer, Distributor, Special | P0 |
| RK-REQ-SET-031 | Each price level has a multiplier applied to base price | P0 |
| RK-REQ-SET-032 | Custom price levels can be created | P1 |
| RK-REQ-SET-033 | Price level assigned per customer | P1 |

### 2.5 Exchange Rates

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SET-040 | Exchange rates configurable for supported currencies (USD, EUR, GBP, INR, AUD, SAR, QAR) | P1 |
| RK-REQ-SET-041 | Exchange rate used for multi-currency invoice display | P1 |
| RK-REQ-SET-042 | Manual exchange rate entry with date tracking | P1 |

### 2.6 Notification Preferences

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-SET-050 | In-app notification toggle per event type | P1 |
| RK-REQ-SET-051 | WhatsApp notification toggle per event type | P1 |
| RK-REQ-SET-052 | Email notification toggle per event type | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-SET-001 | Fiscal year follows Nepali calendar: Shrawan 1 to Ashad 31 |
| RK-BR-SET-002 | Invoice number series auto-increments; gaps not reused |
| RK-BR-SET-003 | Price level multiplier is applied to product base price at invoice creation |
| RK-BR-SET-004 | Exchange rates are read at invoice date; rate stored with invoice for audit |

## 4. Data Requirements

### Settings Entity

| Field | Type | Default |
|-------|------|---------|
| workspaceId | string (UUID) | PK |
| businessName | string | — |
| businessAddress | object | — |
| defaultCurrency | string | NPR |
| timezone | string | Asia/Kathmandu |
| locale | string | ne |
| fiscalYearStart | int (month) | 4 (Shrawan) |
| taxRegime | enum | with_vat, without_vat |
| defaultVatRate | decimal | 13.00 |
| panNumber | string | — |
| invoiceTemplate | string | a4 |
| createdAt | datetime | Auto |

### Invoice Template Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| name | string |
| type | enum (a4, thermal, mini, pos, proforma, quotation, sales_order) |
| config | object (margins, colors, fields shown) |

### Price Level Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| name | string |
| multiplier | decimal |
| isDefault | boolean |

## 5. UI Requirements

### Pages

| Page | Route | Description |
|------|-------|-------------|
| General Settings | /settings | Business info, localization, tax defaults |
| Invoice Templates | /invoice-templates | Template list, preview, configuration |
| Price Levels | /settings | Price level CRUD with multiplier |
| Exchange Rates | /settings | Currency rate management |

## 6. Integration Points

| System | Integration |
|--------|-------------|
| All sales/invoicing | Reads default VAT rate, price levels, invoice template |
| All reports | Reads business name, logo, address for headers |
| Multi-currency | Uses exchange rates for display conversion |

---

## Related Documentation
- **API**: [Settings & Localization APIs](../../volume-05/03-workspace-settings-apis.md)
- **UI**: [Screen Designs](../../volume-06/10-settings-configuration-ui.md)
- **SRS**: [Module Settings & Localization](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Settings & Localization APIs](../../volume-05/03-workspace-settings-apis.md)
- **UI**: [Screen Designs](../../volume-06/10-settings-configuration-ui.md)
- **SRS**: [Module Settings & Localization](./README.md) (this document)

---

*End of Module 04: Settings & Localization*

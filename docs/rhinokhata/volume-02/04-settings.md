# Module 4: Settings & Configuration

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M04 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | [Module 2 — Multi-Tenancy] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Settings module manages workspace-level configuration including business profile, financial defaults, tax configuration, notification preferences, and localization settings.

---

## 2. Functional Requirements

### FR-01: Business Profile
| Field | Type | Description |
|---|---|---|
| companyName | String | Legal business name |
| address | String | Full address |
| panNumber | String | PAN (Permanent Account Number) |
| vatNumber | String | VAT registration number |
| registrationNumber | String | Company registration |
| phone | String | Business phone |
| email | String | Business email |
| logo | String (URL) | Company logo for invoices |
| fiscalYearStart | Date | Default: July 16 (Nepali fiscal year) |

### FR-02: Financial Defaults
- Default payment terms (e.g., Net 15, Net 30)
- Default invoice due days
- Default currency (NPR)
- Default tax rates (VAT 13%, TDS rates)
- Invoice numbering prefix and format
- Decimal precision (default 2)
- Default cost center allocation

### FR-03: Tax Configuration
- VAT rate configuration (default 13%, customizable per product)
- TDS section configuration (TDS on payment, TDS on salary, etc.)
- PAN validation format
- E-Invoice configuration (IRD integration)
- Tax exemption categories

### FR-04: Notification Preferences
- Per-user: email notifications on/off
- Per-user: push notifications on/off
- Notification types: payment received, overdue, low stock, approval needed, report ready

### FR-05: Localization
- Language: English (default), Nepali (planned)
- Date format: YYYY-MM-DD (AD), YYYY-MM-DD (BS)
- Number format: 1,00,000 (Nepali grouping)
- Timezone: Asia/Kathmandu (default)

### FR-06: Security Settings
- Password policy (min length, complexity requirements)
- 2FA toggle (per user)
- Session timeout duration
- IP whitelist (optional)

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | PAN number must match Nepal PAN format (9 alphanumeric characters). |
| BR-02 | VAT number must match Nepal VAT format (9 digits). |
| BR-03 | Fiscal year start can be customized per workspace but defaults to July 16. |
| BR-04 | Invoice numbering format uses prefix + sequential number (e.g., INV-2026-00001). Resets per fiscal year. |
| BR-05 | Settings changes are audit-logged with user, timestamp, and before/after values. |

---

## 4. Data Model

### `settings` Collection

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | |
| `workspaceId` | ObjectId (unique) | One settings doc per workspace |
| `business` | Embedded Doc | Company profile |
| `financial` | Embedded Doc | Accounting/invoice defaults |
| `tax` | Embedded Doc | Tax rates and configuration |
| `localization` | Embedded Doc | Language, date, number formats |
| `security` | Embedded Doc | Password policy, 2FA, IP whitelist |
| `updatedBy` | ObjectId | Last modifier |

---

## 5. User Interface Requirements

### UI-01: Settings Layout
Tabbed interface:
- **General** — Business profile, logo upload
- **Financial** — Invoice defaults, payment terms, currency
- **Tax** — VAT rates, TDS sections, PAN config
- **Localization** — Language, date format, number format
- **Notifications** — Per-user notification toggles
- **Security** — Password policy, 2FA, session timeout

---

## 6. Permissions

| Action | Owner | Admin | Member |
|---|---|---|---|
| View settings | ✅ | ✅ | ✅ |
| Edit business profile | ✅ | ✅ | ❌ |
| Edit financial defaults | ✅ | ✅ | ❌ |
| Edit tax configuration | ✅ | ✅ | ❌ |
| Edit security settings | ✅ | ✅ (self) | ✅ (self) |

---

## 7. Integrations

| Integration | Purpose |
|---|---|
| [Module 2 — Multi-Tenancy] | Settings scoped per workspace |
| [Module 18 — Accounting] | Financial defaults |
| [Module 35 — Nepal Compliance] | Tax configuration |

---

*End of Module 4 — Settings & Configuration*

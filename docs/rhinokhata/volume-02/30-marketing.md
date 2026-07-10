# Module 30: Marketing & Campaigns

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M30 |
| **Status** | Draft v1.0 |
| **Priority** | P3 — Low |
| **Dependencies** | [Module 5 — CRM] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Marketing module enables email campaigns, SMS marketing, and lead generation tracking. Integrated with CRM for customer segmentation and campaign targeting.

---

## 2. Functional Requirements

### FR-01: Campaign Management
| Field | Type | Description |
|---|---|---|
| name | String | |
| type | "email" | "sms" | "both" |
| audience | Embedded | Customer segment filter |
| content | String | Email/SMS body |
| schedule | DateTime | Scheduled send time |
| status | "draft" | "scheduled" | "sending" | "sent" | "cancelled" |

### FR-02: Email Campaigns
- Drag-and-drop email builder
- Template library
- Personalization (customer name, company)
- Send via SMTP/mail service integration

### FR-03: SMS Campaigns
- Text message template
- Send via SMS gateway
- Character count with Unicode (Nepali) support

### FR-04: Audience Segmentation
- Filter customers by: group, tags, geography, purchase history, last purchase date, total spend
- Save segments for reuse

### FR-05: Campaign Analytics
| Metric | Description |
|---|---|
| Sent | Total sent |
| Delivered | Successfully delivered |
| Opened | (Email) opened rate |
| Clicked | (Email) link click rate |
| Bounced | Failed delivery |
| Unsubscribed | Opt-outs |
| Conversion | Recipients who made a purchase |

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Unsubscribe link required in all email campaigns (CAN-SPAM compliance). |
| BR-02 | SMS must include opt-out instructions. |
| BR-03 | Campaigns cannot be sent to customers with status = "blocked". |

---

## 4. Data Model

### `campaigns` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `type` | String |
| `audienceFilter` | Embedded |
| `content` | String |
| `schedule` | DateTime |
| `status` | String |
| `stats` | Embedded (sent, delivered, opened, etc.) |

---

*End of Module 30 — Marketing & Campaigns*

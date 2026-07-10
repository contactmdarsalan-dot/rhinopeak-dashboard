# Module 33: Mobile Application

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M33 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | All modules (mobile is an alternative frontend) |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Mobile Application provides a Flutter-based mobile app for Android and iOS. It supports offline-first operation with background sync, enabling field workers to use RhinoKhata without reliable internet connectivity.

---

## 2. Functional Requirements

### FR-01: Offline-First Architecture
- Local SQLite database on device
- Full offline CRUD for key modules
- Background sync when connectivity restored
- Conflict resolution (last-write-wins with user notification)
- Sync progress indicator

### FR-02: Core Modules (Mobile)

| Module | Offline | Features |
|---|---|---|
| Dashboard | ✅ | KPI cards, charts, alerts |
| Sales | ✅ | Create/edit invoices, view history, record payment |
| Customers | ✅ | View, create, edit, search |
| Inventory | ✅ | Stock lookup, product search, barcode scan |
| Purchasing | ❌ (read-only) | View POs, approve (online required) |
| Manufacturing | ✅ | Work order list, start/stop operation, record output |
| Banking | ❌ (read-only) | View balances, transactions |
| Reports | ❌ (online only) | View generated reports |

### FR-03: Mobile-Specific Features
- **Barcode Scanning:** Camera-based product/bin/WO scanning
- **GPS Location:** Attendance geo-fencing, customer visit logging
- **Camera:** Photo capture for invoices, NCR, GRN
- **Push Notifications:** FCM (Firebase Cloud Messaging)
- **Biometric Auth:** Fingerprint/face unlock for app access

### FR-04: Sync Engine

| Sync Event | Direction | Trigger |
|---|---|---|
| Invoice created offline | Device → Server | Connectivity restored |
| Customer created offline | Device → Server | Connectivity restored |
| Stock data update | Server → Device | Periodic (15 min) or pull-to-refresh |
| Work order assignment | Server → Device | Push notification + sync |
| Settings update | Server → Device | On app launch |
| Large data bootstrap | Server → Device | First login (bootstrap API) |

### FR-05: Bootstrap API
- Initial data load on first login: products, customers, work orders (last 30 days)
- Compressed payload
- Incremental updates on subsequent syncs

### FR-06: Device Management
- Register device token for push notifications
- Device name and model stored for session management
- Remote logout (revoke device session)

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Offline-created records get a UUID; backend accepts on sync with idempotency check. |
| BR-02 | Inventory stock data is only used for reference offline; actual deduction happens on server. |
| BR-03 | Sync conflict: server version wins for amount/quantity fields; user notes preserve both. |
| BR-04 | Offline data is encrypted at rest (SQLCipher). |

---

## 4. Data Model

### `device_tokens` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `userId` | ObjectId |
| `token` | String (FCM token) |
| `deviceName` | String |
| `platform` | "android" | "ios" |
| `lastActive` | DateTime |
| `isActive` | Boolean |

---

## 5. User Interface Requirements

### UI-01: Mobile Navigation
```
Bottom Tab Bar:
  ┌──────────┬──────────┬──────────┬──────────┐
  │ Dashboard│  Sales   │    +     │ Inventory│  Menu  │
  │          │          │ (Quick) │          │       │
  └──────────┴──────────┴──────────┴──────────┘
```

### UI-02: Dashboard (Mobile)
- KPI cards (2×2 grid): Today Sales, Cash Balance, Outstanding, Open WOs
- Recent transactions list
- Low stock alerts
- Pull-to-refresh

### UI-03: Sales Entry (Mobile)
- Customer search → New invoice
- Barcode scan to add products
- Quantity adjustment
- Save as draft (offline) or submit (online)

### UI-04: Shop Floor (Mobile)
- "My Tasks" list for operator
- Work order detail → Start operation → Record output
- Report downtime with one tap
- QR code scan to open work order

---

## 6. Permissions

| Role | Mobile Access | Offline CRUD | Full Online Access |
|---|---|---|---|
| Owner | ✅ | ✅ | ✅ |
| Admin | ✅ | ✅ | ✅ |
| Sales Rep | ✅ | ✅ | ✅ |
| Operator | ✅ | ✅ (limited: WO only) | ✅ (limited) |
| Auditor | ✅ | ✅ (read-only) | ✅ (read-only) |

---

*End of Module 33 — Mobile Application*

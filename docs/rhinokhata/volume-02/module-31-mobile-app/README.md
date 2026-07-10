# Module 31: Mobile App

> **Volume 2:** Complete SRS  
> **Module:** 31 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** All modules (mobile interfaces)

---

## 1. Description & Purpose

The Mobile App module covers the Flutter-based mobile application for RhinoKhata. It provides field-ready functionality: sales order creation, POS, inventory management, attendance, approvals, notifications, and barcode scanning — all with offline capability.

## 2. Functional Requirements

### 2.1 Platform & Compatibility

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MOB-001 | Android (minimum API 26) and iOS (minimum iOS 14) | P0 |
| RK-REQ-MOB-002 | Flutter framework (current LTS) | P0 |
| RK-REQ-MOB-003 | Responsive design: phone and tablet layouts | P0 |
| RK-REQ-MOB-004 | Portrait and landscape orientation | P1 |

### 2.2 Offline Capability

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MOB-010 | Full offline mode: create orders, scan barcodes, record attendance | P0 |
| RK-REQ-MOB-011 | Local SQLite/Hive storage for offline data | P0 |
| RK-REQ-MOB-012 | Background sync on connectivity restoration | P0 |
| RK-REQ-MOB-013 | Conflict resolution: server-wins or last-write-wins | P1 |
| RK-REQ-MOB-014 | Offline queue status indicator | P1 |

### 2.3 Mobile Features

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MOB-020 | Sales order creation: customer, products, quantities, prices | P0 |
| RK-REQ-MOB-021 | POS: cart, barcode scan, payment, receipt | P0 |
| RK-REQ-MOB-022 | Inventory: stock lookup, stock transfer, cycle count | P0 |
| RK-REQ-MOB-023 | Attendance: mobile clock-in/out with GPS | P0 |
| RK-REQ-MOB-024 | Approvals: view and approve/reject pending items | P0 |
| RK-REQ-MOB-025 | Notifications: push notifications for events | P0 |
| RK-REQ-MOB-026 | Customer lookup and CRM quick view | P1 |
| RK-REQ-MOB-027 | Purchase order approval | P1 |
| RK-REQ-MOB-028 | Delivery/pickup confirmation with signature | P1 |

### 2.4 Barcode Scanning

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MOB-030 | Camera-based barcode scanning (Code128, EAN-13, UPC-A, QR) | P0 |
| RK-REQ-MOB-031 | Flashlight toggle for low-light scanning | P1 |
| RK-REQ-MOB-032 | Continuous scanning mode (warehouse use) | P1 |

### 2.5 Navigation & UX

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MOB-040 | Bottom navigation: Dashboard, Sales, Inventory, Attendance, More | P0 |
| RK-REQ-MOB-041 | Pull-to-refresh | P0 |
| RK-REQ-MOB-042 | Biometric login (fingerprint / face) | P1 |
| RK-REQ-MOB-043 | Dark mode support | P2 |

### 2.6 Security

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MOB-050 | Token-based authentication (JWT) | P0 |
| RK-REQ-MOB-051 | Secure storage for tokens (flutter_secure_storage) | P0 |
| RK-REQ-MOB-052 | Auto-logout on inactivity | P1 |
| RK-REQ-MOB-053 | Remote wipe (clear local data on server command) | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-MOB-001 | Offline data synced in creation order (FIFO queue) |
| RK-BR-MOB-002 | GPS captured at clock-in/out (lat/lng) |
| RK-BR-MOB-003 | App data encrypted at rest on device |
| RK-BR-MOB-004 | Session token refreshed before expiry (silent refresh) |
| RK-BR-MOB-005 | Push notification opens appropriate screen via deep link |

## 4. Data Requirements

### DeviceOfflineQueue Entity

| Field | Type |
|-------|------|
| id | string (UUID, generated on device) |
| deviceId | string |
| actionType | string (create, update, delete) |
| modelType | string (salesOrder, attendance, etc.) |
| payload | JSON |
| status | enum (pending, syncing, synced, conflicted) |
| createdAt | datetime |
| syncedAt | datetime |

### MobileSession Entity

| Field | Type |
|-------|------|
| id | string |
| userId | string |
| deviceId | string |
| token | string (encrypted) |
| lastActivityAt | datetime |
| appVersion | string |
| platform | enum (android, ios) |

## 5. UI Requirements

### Screens

| Screen | Description |
|--------|-------------|
| Login | Username/password or biometric |
| Dashboard | KPI cards, recent activity, notifications badge |
| Sales Order | Customer select, product scan/add, cart, submit |
| POS | Cart, barcode scan, payment, receipt print |
| Inventory | Stock search, bin location, stock transfer |
| Attendance | Clock-in/out button, GPS indicator, history |
| Approvals | Pending approvals list with approve/reject |
| Notifications | Notification list with deep links |
| Profile | User profile, settings, preferences |

## 6. Reports

| Report | Description |
|--------|-------------|
| N/A (mobile is action-oriented, reports in web) | |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Sales | Mobile sales order creation |
| POS | Mobile POS terminal |
| Inventory | Stock lookup and transfer |
| Attendance | Mobile clock-in/out |
| Barcode | Camera barcode scanning |
| Notifications | Push notification delivery |
| Approvals | Mobile approve/reject actions |

---

## Related Documentation
- **API**: [Mobile Application APIs](../../volume-05/12-websocket-events.md)
- **UI**: [Screen Designs](../../volume-06/05-mobile-app-designs.md)
- **SRS**: [Module Mobile Application](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Mobile Application APIs](../../volume-05/12-websocket-events.md)
- **UI**: [Screen Designs](../../volume-06/05-mobile-app-designs.md)
- **SRS**: [Module Mobile Application](./README.md) (this document)

---

*End of Module 31: Mobile App*

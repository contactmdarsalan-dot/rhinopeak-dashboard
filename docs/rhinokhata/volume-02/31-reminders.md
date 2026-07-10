# Module 31: Reminders & Notifications

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M31 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | All modules (system-wide notification infrastructure) |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Reminders & Notifications module provides a centralized notification system for all platform events: invoice overdue, low stock, approval needed, payment received, report ready, and custom reminders.

---

## 2. Functional Requirements

### FR-01: Notification Types

| Type | Trigger | Channel |
|---|---|---|
| Invoice Overdue | Due date passed + balance > 0 | In-app, Email |
| Payment Received | Payment recorded against invoice | In-app, Email |
| Low Stock | Stock < minStockLevel | In-app, Email |
| Approval Needed | Document submitted for approval | In-app, Email, Push |
| Work Order Completed | Status = completed | In-app |
| Report Ready | Scheduled report generated | In-app, Email |
| Bill Due (Payable) | Due date approaching | In-app, Email |
| System Alert | Error threshold breached | Email (admin) |
| Custom Reminder | User-defined | In-app, Email |

### FR-02: In-App Notifications
- Notification center (bell icon)
- List view: icon, title, description, timestamp, read/unread
- Click navigates to relevant record
- Bulk mark as read
- Read/unread filter

### FR-03: Email Notifications
- Configurable per user (which types trigger email)
- HTML email templates
- Immediate or digest (daily/weekly summary)

### FR-04: Push Notifications
- Mobile push (Firebase Cloud Messaging)
- Web push (Service Worker)
- Device token registration

### FR-05: Custom Reminders
| Field | Type | Description |
|---|---|---|
| title | String | |
| description | String | |
| remindAt | DateTime | |
| repeat | Enum | "once" | "daily" | "weekly" | "monthly" |
| relatedTo | Embedded | Optional document link |
| isActive | Boolean | |

### FR-06: Notification Preferences
- Per notification type switch
- Channel selection (in-app, email, push)
- Digest frequency (immediate, daily, weekly)

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Overdue invoice reminders escalate: day 1 (gentle), day 7 (firm), day 30 (legal warning). |
| BR-02 | Notification retention: 90 days in-app, then archived. |
| BR-03 | Email notifications respect the user's digest preference — urgent types override digest. |

---

## 4. Data Model

### `notifications` Collection

| Field | Type | Description |
|---|---|---|
| `workspaceId` | ObjectId | |
| `userId` | ObjectId (indexed) | |
| `type` | String | |
| `title` | String | |
| `body` | String | |
| `data` | Embedded | Navigation payload |
| `isRead` | Boolean | Default false |
| `channel` | "in_app" | "email" | "push" |
| `createdAt` | DateTime (TTL index: 90 days) | |

### `reminder_templates` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `triggerType` | String |
| `emailTemplate` | String |
| `pushTemplate` | String |
| `isActive` | Boolean |

### `reminder_logs` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `reminderTemplateId` | ObjectId |
| `referenceType` | String |
| `referenceId` | ObjectId |
| `sentAt` | DateTime |
| `channel` | String |
| `status` | "sent" | "failed" |

---

*End of Module 31 — Reminders & Notifications*

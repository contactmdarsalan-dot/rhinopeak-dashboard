# Module 25: Leave & Attendance

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M25 |
| **Status** | Draft v1.0 |
| **Priority** | P2 — Medium |
| **Dependencies** | [Module 24 — HR] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Leave & Attendance module tracks employee working hours, attendance, leave applications, and generates attendance reports for payroll integration.

---

## 2. Functional Requirements

### FR-01: Attendance Tracking
- Clock in/out via mobile app, web, or biometric device
- Geo-fenced attendance (optional: require GPS within office location)
- Late/early calculation based on configured shift timings
- Manual attendance entry (for corrections)

### FR-02: Shift Management
| Field | Type | Description |
|---|---|---|
| name | String | "Morning Shift" |
| startTime | Time | 09:00 |
| endTime | Time | 17:00 |
| gracePeriod | Number | Minutes allowed late (default 15) |
| breakDuration | Number | Minutes (default 60) |

### FR-03: Leave Types & Policies
| Leave Type | Default Days | Carry Forward |
|---|---|---|
| Annual Leave | 18 | Yes (max 10) |
| Sick Leave | 12 | No |
| Public Holiday | As per Nepal calendar | N/A |
| Maternity Leave | 98 days (Nepal law) | N/A |
| Paternity Leave | 15 days | N/A |
| Unpaid Leave | Unlimited | N/A |

### FR-04: Leave Application
- Select leave type, dates, reason
- Half-day / full-day
- Manager approval workflow
- Balance check (cannot apply if insufficient)
- Calendar view of team leave

### FR-05: Holiday Calendar
- Nepal public holidays (configurable)
- Custom company holidays
- Auto-populated government holidays

### FR-06: Attendance Reports
- Monthly attendance summary
- Late/absent report
- Overtime calculation
- Attendance for payroll (working days present)

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Leave balance accrues monthly at 1/12 of annual entitlement. |
| BR-02 | Employees on unpaid leave for >30 consecutive days trigger HR notification. |
| BR-03 | Sick leave >3 consecutive days requires medical certificate upload. |
| BR-04 | Attendance grace period: 15 minutes; after that, marked late. >60 min = half-day absent. |

---

## 4. Data Model

### `attendance` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `employeeId` | ObjectId |
| `date` | DateTime (indexed) |
| `clockIn` | DateTime |
| `clockOut` | DateTime |
| `status` | "present" | "late" | "absent" | "half_day" |
| `source` | "mobile" | "web" | "biometric" | "manual" |
| `notes` | String |

### `leave_applications` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `employeeId` | ObjectId |
| `leaveType` | String |
| `fromDate` | DateTime |
| `toDate` | DateTime |
| `days` | Number |
| `reason` | String |
| `status` | "pending" | "approved" | "rejected" | "cancelled" |
| `approvedBy` | ObjectId |
| `medicalCertificate` | String (URL for >3 days sick) |

### `leave_balances` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `employeeId` | ObjectId |
| `leaveType` | String |
| `totalEntitled` | Number |
| `totalTaken` | Number |
| `balance` | Number |
| `fiscalPeriod` | String |

---

*End of Module 25 — Leave & Attendance*

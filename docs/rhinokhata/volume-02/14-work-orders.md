# Module 14: Manufacturing — Work Orders

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M14 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Dependencies** | [Module 13 — BOM], [Module 10 — Inventory], [Module 11 — WMS] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Work Orders module manages the execution of manufacturing operations. Work orders are created from sales orders (make-to-order) or planned production (make-to-stock). They track material consumption, labor, machine time, quality checks, and output completion.

---

## 2. Functional Requirements

### FR-01: Work Order Creation

| Field | Type | Constraints |
|---|---|---|
| productId | ObjectId | Product to manufacture |
| bomId | ObjectId | BOM version to use |
| routingId | ObjectId | Manufacturing routing |
| quantity | Number | Planned quantity |
| workCenterId | ObjectId | Primary work center |
| scheduledStart | DateTime | |
| scheduledEnd | DateTime | |
| priority | Enum | "low" | "normal" | "high" | "urgent" |
| sourceType | Enum | "sales_order" | "manual" | "mrp" | "reorder" |
| sourceReference | String | Reference order ID |
| status | Enum | See lifecycle below |

### FR-02: Work Order Status Lifecycle

```
Draft → Submitted → Ready → In Progress → Completed → Closed
                     ↓                          ↓
                On Hold (pause)          (if qty < planned)
                                            Partially Completed
```

- **Draft:** Being created, not ready for production
- **Submitted:** Ready for scheduling
- **Ready:** Materials available, work center assigned
- **In Progress:** Production started
- **On Hold:** Temporarily paused
- **Completed:** Full quantity produced
- **Partially Completed:** Some output, remaining cancelled
- **Closed:** Finished and archived

### FR-03: Material Picking & Consumption
- Auto-generate pick list from BOM
- Reserve materials when work order = "Ready"
- Consume materials when operation starts
- Track actual vs planned material usage
- Material return (unused materials back to inventory)

### FR-04: Production Output
- Record finished goods output
- Quantity produced, rejected, rework
- Batch/lot number assignment
- Byproduct and waste recording

### FR-05: Work Center & Machine Assignment
- Assign operations to work centers
- Track machine run time, setup time, downtime
- Operator assignment

### FR-06: Labor Tracking
- Record labor time per operation
- Operator, hours, rate
- Link to HR/payroll (future)

### FR-07: Work Order Costing
- Actual material cost (consumed materials × cost)
- Actual labor cost
- Actual overhead cost
- Planned vs actual variance

### FR-08: Gantt / Schedule View
- Work orders on a timeline by work center
- Drag to reschedule
- Capacity utilization visualization

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Work order status cannot skip states (e.g., Draft → In Progress without Ready). |
| BR-02 | Material reservation reduces available stock. Reservation released if work order cancelled. |
| BR-03 | A work order cannot exceed work center capacity on a given day. |
| BR-04 | Actual material consumption recorded at operation level (not just WO level). |
| BR-05 | Batch number is auto-generated if product has `hasBatch: true`. |

---

## 4. Data Model

### `work_orders` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `workOrderNumber` | String (unique, WO-<yy>-<seq>) |
| `productId` | ObjectId |
| `bomId` | ObjectId |
| `routingId` | ObjectId |
| `workCenterId` | ObjectId |
| `plannedQuantity` | Number |
| `completedQuantity` | Number |
| `rejectedQuantity` | Number |
| `status` | String |
| `scheduledStart` | DateTime |
| `scheduledEnd` | DateTime |
| `actualStart` | DateTime |
| `actualEnd` | DateTime |
| `priority` | String |
| `materials` | Array (component consumption records) |
| `operations` | Array (operation execution records) |
| `plannedCost` | Number |
| `actualCost` | Number |
| `sourceType` | String |
| `batchNumber` | String |
| `notes` | String |

### `work_centers` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `name` | String |
| `code` | String |
| `capacityPerDay` | Number (hours) |
| `costPerHour` | Number |
| `isActive` | Boolean |

---

## 5. User Interface Requirements

### UI-01: Work Order List
- Table: WO#, product, qty, status, priority, scheduled start, completion %
- Color-coded status badges
- Filter by status, work center, date range
- Gantt/Schedule toggle view

### UI-02: Work Order Detail
- **Header:** Status, dates, product info
- **Operations Tab:** Routing operations with timestamps
- **Materials Tab:** Planned vs actual consumption
- **Output Tab:** Production output, batch records
- **Cost Tab:** Planned vs actual cost breakdown
- **Quality Tab:** QC results linked to this WO

### UI-03: Shop Floor Mobile UI
- Operator login
- "My Tasks" list
- Start/stop operation (one tap)
- Record quantity produced, defects
- Report downtime with reason
- Scan work order QR code

### UI-04: Schedule Board
- Gantt chart: work orders by work center by day/week
- Drag to reschedule
- Capacity utilization bar

---

## 6. Permissions

| Action | Owner | Admin | Production | Operator |
|---|---|---|---|---|
| View work orders | ✅ | ✅ | ✅ | ✅ (assigned) |
| Create WO | ✅ | ✅ | ✅ | ❌ |
| Schedule/reschedule | ✅ | ✅ | ✅ | ❌ |
| Start/complete operation | ✅ | ✅ | ✅ | ✅ |
| Record output | ✅ | ✅ | ✅ | ✅ |
| Close WO | ✅ | ✅ | ✅ | ❌ |
| View costs | ✅ | ✅ | ✅ | ❌ |

---

*End of Module 14 — Manufacturing: Work Orders*

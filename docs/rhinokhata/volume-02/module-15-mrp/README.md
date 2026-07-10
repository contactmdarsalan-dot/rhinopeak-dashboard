# Module 15: Material Requirements Planning (MRP)

> **Volume 2:** Complete SRS  
> **Module:** 15 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 10 (Inventory), Module 13 (Manufacturing)

---

## 1. Description & Purpose

The MRP module calculates net material requirements by exploding demand through BOM levels, considering on-hand stock, open purchase orders, open work orders, and lead times. It generates time-phased procurement and production proposals to meet demand without stockouts or excess inventory.

## 2. Functional Requirements

### 2.1 MRP Run

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MRP-001 | MRP run triggered manually or scheduled nightly | P1 |
| RK-REQ-MRP-002 | Demand source selection: sales orders, forecast, MPS, safety stock | P1 |
| RK-REQ-MRP-003 | Gross requirements by demand source | P1 |
| RK-REQ-MRP-004 | On-hand inventory per product at run time | P1 |
| RK-REQ-MRP-005 | Open PO and open work order quantities | P1 |
| RK-REQ-MRP-006 | Net requirements = gross - (on-hand + on-order) | P1 |

### 2.2 Time Phasing

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MRP-010 | Lead time offset: net requirement pushed back by procurement lead time | P1 |
| RK-REQ-MRP-011 | Time horizon configurable (default 6 months) | P1 |
| RK-REQ-MRP-012 | Time buckets: daily, weekly, monthly | P1 |
| RK-REQ-MRP-013 | Planning horizon from MRP run date | P1 |

### 2.3 MRP Explosion

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MRP-020 | BOM explosion: parent demand → children requirements through all BOM levels | P1 |
| RK-REQ-MRP-021 | Level-by-level netting: each level processed sequentially | P1 |
| RK-REQ-MRP-022 | Multi-level BOM recursion | P1 |
| RK-REQ-MRP-023 | Phantom BOM items: explosion without separate work order | P2 |

### 2.4 Procurement Proposals

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MRP-030 | Purchase proposal generation for buy items | P1 |
| RK-REQ-MRP-031 | Production proposal generation for make items | P1 |
| RK-REQ-MRP-032 | Proposal: product, quantity, suggested date, source (buy/make) | P1 |
| RK-REQ-MRP-033 | Proposal grouping by supplier for buy items | P2 |
| RK-REQ-MRP-034 | Proposal approval before PO/WO creation | P2 |

### 2.5 Safety Stock

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MRP-040 | Safety stock per product configurable | P1 |
| RK-REQ-MRP-041 | Safety stock method: fixed qty, days of cover, service level | P2 |
| RK-REQ-MRP-042 | Safety stock recomputed by MRP run | P1 |
| RK-REQ-MRP-043 | Safety stock treated as demand in netting | P1 |

### 2.6 Exception Handling

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-MRP-050 | Exception alerts: past due orders, zero stock items, no BOM items | P1 |
| RK-REQ-MRP-051 | Rescheduling notice: recommend expedite or delay existing orders | P2 |
| RK-REQ-MRP-052 | Cancellation notice: recommend cancel excess orders | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-MRP-001 | MRP run is deterministic: same input produces same output |
| RK-BR-MRP-002 | Netting considers product minimum order qty and rounding |
| RK-BR-MRP-003 | Buy items → purchase requisition; make items → work order |
| RK-BR-MRP-004 | Lead time offset based on supplier lead time (buy) or routing (make) |
| RK-BR-MRP-005 | MRP proposals are suggestions; manual approval required for execution |
| RK-BR-MRP-006 | Past due proposals flagged as critical exceptions |

## 4. Data Requirements

### MRPRun Entity

| Field | Type |
|-------|------|
| id | string |
| workspaceId | string |
| runDate | datetime |
| horizonStart | datetime |
| horizonEnd | datetime |
| sources | enum[] (salesOrders, forecast, mps, safetyStock) |
| status | enum (Running, Completed, Failed) |
| summary | MRPRunSummary |

### MRPProposal Entity

| Field | Type |
|-------|------|
| id | string |
| mrpRunId | string |
| productId | string |
| productCode | string |
| requirementDate | datetime |
| suggestedOrderDate | datetime |
| quantity | decimal |
| proposalType | enum (Purchase, Manufacture) |
| status | enum (New, Approved, Converted, Cancelled) |
| sourceOrderIds | string[] (demand that triggered this) |

### NetRequirement Entity

| Field | Type |
|-------|------|
| productId | string |
| periodStart | datetime |
| periodEnd | datetime |
| grossRequirement | decimal |
| onHand | decimal |
| onOrder | decimal |
| netRequirement | decimal |
| proposalId | string (null) |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| MRP Dashboard | /mrp |
| MRP Run List | /mrp/runs |
| MRP Run Detail | /mrp/runs/:id |
| Proposals | /mrp/proposals |
| Proposal Approval | /mrp/proposals/approval |
| Exception Log | /mrp/exceptions |
| Safety Stock | /mrp/safety-stock |

### MRP Run Detail UI

```
┌──────────────────────────────────────────────────────────────┐
│  MRP Run #2026-07-15-001    Status: Completed                │
│  Horizon: Shrawan 01 - Poush 30, 2081                        │
│  Products: 1,240    Proposals: 87    Exceptions: 3           │
├──────────────────────────────────────────────────────────────┤
│  NET REQUIREMENTS BY PRODUCT                                 │
│  Product        Gross    On-Hand  On-Order  Net   Propose    │
│  ─────────────────────────────────────────────────────────  │
│  Steel Pipe 2"  10,000   1,200    2,000     6,800  Buy 6,800 │
│  Welding Rod    5,000    450      1,000     3,550  Buy 3,550 │
│  Chair Foam     2,000    120      500       1,380  Buy 1,380 │
├──────────────────────────────────────────────────────────────┤
│  EXCEPTIONS                                                  │
│  ⚠ Past Due: Steel Pipe (req 2081-02-10, today 2081-02-15) │
│  ⚠ Zero Stock: Paint Black (Mfg stop if not received)       │
│  ⚠ No BOM: Custom Frame (no BOM for MRP explosion)          │
└──────────────────────────────────────────────────────────────┘
```

## 6. Reports

| Report | Description |
|--------|-------------|
| MRP Summary | Products processed, proposals generated, exceptions |
| Net Requirements | Gross vs on-hand vs on-order vs net per period |
| Proposal List | All purchase and manufacture proposals |
| Exception Report | Past due, zero stock, no BOM items |
| Capacity Load Impact | MRP proposals vs work center capacity |
| Coverage Analysis | Days of cover per product post-MRP |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Inventory | On-hand stock snapshot, safety stock levels |
| Manufacturing | BOM explosion, work order proposals |
| Purchasing | Purchase requisition from buy proposals |
| Sales | Demand from confirmed sales orders |
| Forecasting | Demand from forecast (if module exists) |
| WMS | Bin capacity check for procurement suggestions |

---

## Related Documentation
- **API**: [Material Requirements Planning APIs](../../volume-05/07-manufacturing-mrp-apis.md)
- **Database**: [Schema Reference](../../volume-04/12-manufacturing-collections.md)
- **UI**: [Screen Designs](../../volume-06/07-manufacturing-mrp-designs.md)
- **SRS**: [Module Material Requirements Planning](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Material Requirements Planning APIs](../../volume-05/07-manufacturing-mrp-apis.md)
- **Database**: [Schema Reference](../../volume-04/12-manufacturing-collections.md)
- **UI**: [Screen Designs](../../volume-06/07-manufacturing-mrp-designs.md)
- **SRS**: [Module Material Requirements Planning](./README.md) (this document)

---

*End of Module 15: MRP*

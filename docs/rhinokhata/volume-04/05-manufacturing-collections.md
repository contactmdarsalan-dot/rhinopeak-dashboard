# Chapter 05: Manufacturing Dedicated Collections

> **Volume 4:** Database Design & ERD  
> **Chapter:** 05 of 13  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. work_centers

```
┌─────────────────────────────────────────────────────────────┐
│ work_centers                                                   │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string   (ref → workspaces.id)        │
│ id                   : string   ("WC-001")                   │
│ name                 : string   ("Cutting Bay")              │
│ code                 : string   ("CUT-01")                   │
│ department           : string   ("Production")                │
│ location             : string   ("Factory Floor A")           │
│ capacityPerShift     : decimal  (units or hours)             │
│ capacityUnit         : string   ("units", "hours")            │
│ status               : string   (active, inactive,           │
│                                  maintenance)                 │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { workspaceId: 1, id: 1 }           unique
  { workspaceId: 1, code: 1 }         unique
```

## 2. boms — Bills of Materials

```
┌─────────────────────────────────────────────────────────────┐
│ boms                                                           │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string   (ref → workspaces.id)        │
│ id                   : string   ("BOM-001")                  │
│ productId            : string   (ref → inventory.id)         │
│ productName          : string   (denormalized)                │
│ version              : int      ("3")                        │
│ status               : string   (draft, active, inactive)     │
│ standardCost         : decimal  (computed)                   │
│ parentBomId          : string   (null for top-level)         │
│ components           : [{                                     │
│   componentId: "PROD-002",                                    │
│   componentName: "Steel Pipe 2\"",                            │
│   sku: "SP-2IN",                                              │
│   quantity: 2,                                                │
│   scrapPercent: 2,                                            │
│   unit: "meter",                                              │
│   unitCost: 580.00                                            │
│ }]                                                             │
│ notes                : string   (optional)                    │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { workspaceId: 1, id: 1 }                  unique
  { workspaceId: 1, productId: 1, version: -1 }
  { workspaceId: 1, status: 1 }
```

## 3. routings

```
┌─────────────────────────────────────────────────────────────┐
│ routings                                                       │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string                                │
│ id                   : string   ("RTG-001")                  │
│ productId            : string   (ref → inventory.id)         │
│ productName          : string                                 │
│ operations           : [{                                     │
│   operationNo: 10,                                             │
│   operationName: "Cut to Size",                                │
│   workCenterId: "WC-001",                                     │
│   setupTime: 30,            (minutes)                         │
│   runTime: 5,               (minutes per unit)                │
│   queueTime: 15,           (minutes)                          │
│   description: "Cut pipes to required length"                  │
│ }]                                                             │
│ totalSetupTime       : int     (computed, minutes)            │
│ totalRunTime         : int     (computed, minutes)            │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 4. work_orders

```
┌─────────────────────────────────────────────────────────────┐
│ work_orders                                                    │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string                                │
│ id                   : string   ("WO-2026-0042")             │
│ orderNo              : string   ("WO-2026-0042")             │
│ productId            : string   (ref → inventory.id)         │
│ productName          : string                                 │
│ bomId                : string   (ref → boms.id)              │
│ routingId            : string   (ref → routings.id)          │
│ quantity             : decimal                                │
│ quantityProduced     : decimal  (actual output)               │
│ scheduledStart       : ISODate                                │
│ scheduledEnd         : ISODate                                │
│ actualStart          : ISODate  (optional)                    │
│ actualEnd            : ISODate  (optional)                    │
│ status               : string   (draft, confirmed,            │
│                                  in_progress, completed,     │
│                                  cancelled)                  │
│ operations           : [{                                     │
│   operationNo: 10,                                             │
│   status: "completed",                                        │
│   actualSetup: 25,       (minutes)                            │
│   actualRun: 480,        (minutes)                            │
│   operatorId: "EMP-001",                                      │
│   qcResult: "pass"                                            │
│ }]                                                             │
│ materialShortages    : [{                                     │
│   componentId: "...",                                          │
│   componentName: "...",                                        │
│   required: 100,                                               │
│   available: 50,                                               │
│   shortage: 50                                                │
│ }]                                                             │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { workspaceId: 1, id: 1 }                  unique
  { workspaceId: 1, status: 1, scheduledStart: 1 }
  { workspaceId: 1, productId: 1 }
```

## 5. batch_records — Batch Manufacturing Records

```
┌─────────────────────────────────────────────────────────────┐
│ batch_records                                                  │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string                                │
│ id                   : string   ("BMR-001")                  │
│ workOrderId          : string   (ref → work_orders.id)       │
│ batchNo              : string   ("BATCH-2026-001")            │
│ productId            : string                                 │
│ productName          : string                                 │
│ plannedQuantity      : decimal                                │
│ actualOutput         : decimal                                │
│ yieldPercent         : decimal  (computed)                    │
│ rawMaterialLots      : [{                                     │
│   componentName: "Steel Pipe 2\"",                            │
│   batchNo: "LOT-001",                                         │
│   quantityUsed: 200,                                          │
│   supplier: "Hari Steels"                                     │
│ }]                                                             │
│ operatorSignoffs     : [{                                     │
│   operation: "Cut to Size",                                   │
│   operatorId: "EMP-001",                                      │
│   signedAt: ISODate,                                          │
│   notes: ""                                                   │
│ }]                                                             │
│ qualityChecks        : [{                                     │
│   parameter: "Diameter",                                      │
│   result: "pass"                                              │
│ }]                                                             │
│ qaDecision           : string   (pass, hold, reject)          │
│ createdAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 6. standard_cost_cards

```
┌─────────────────────────────────────────────────────────────┐
│ standard_cost_cards                                            │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId                               │
│ workspaceId          : string                                 │
│ id                   : string                                 │
│ productId            : string   (ref → inventory.id)         │
│ productName          : string                                 │
│ version              : int                                    │
│ effectiveDate        : ISODate                                │
│ materialCost         : decimal                                │
│ laborCost            : decimal                                │
│ variableOverhead     : decimal                                │
│ fixedOverhead        : decimal                                │
│ totalCost            : decimal  (computed)                    │
│ costBreakdown        : [{                                     │
│   component: "Steel Pipe 2\"",                                │
│   qty: 2,                                                     │
│   rate: 580.00,                                               │
│   amount: 1160.00                                             │
│ }]                                                             │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 7. purchase_orders & supplier_invoices (procurement)

```
┌─────────────────────────────────────────────────────────────┐
│ purchase_orders                                                │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId                               │
│ workspaceId          : string                                 │
│ id                   : string                                 │
│ poNo                 : string   ("PO-2026-0055")              │
│ supplierId           : string   (ref → suppliers.id)          │
│ supplierName         : string   (denormalized)                │
│ orderDate            : ISODate                                │
│ expectedDelivery     : ISODate                                │
│ items                : [{ productId, productName, quantity,   │
│                          unitPrice, total }]                   │
│ total                : decimal                                │
│ status               : string   (draft, approved, sent,       │
│                                  partially_received,          │
│                                  received, cancelled)         │
│ createdAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ supplier_invoices                                              │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId                               │
│ workspaceId          : string                                 │
│ id                   : string                                 │
│ poId                 : string   (ref → purchase_orders.id)    │
│ supplierId           : string                                 │
│ invoiceNo            : string   (supplier invoice number)     │
│ invoiceDate          : ISODate                                │
│ amount               : decimal                                │
│ taxAmount            : decimal                                │
│ total                : decimal                                │
│ status               : string   (pending, matched, paid)      │
│ 3wayMatched          : boolean  (PO + GRN + Invoice)          │
│ createdAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 8. Manufacturing Entity Relationships

```
inventory(products) ────< (N) boms
    │                         (via productId)
    │
    ├── inventory(products) ──< (N) routings
    │                         (via productId)
    │
    ├── inventory(products) ──< (N) work_orders
    │                         (via productId)
    │
    ├── inventory(products) ──< (N) standard_cost_cards
    │                         (via productId)
    │
    ├── inventory(components) ─< (N) boms.components[]
    │                           (via componentId)
    │
    ├── boms (1) ─────────────< (N) work_orders
    │                           (via bomId)
    │
    ├── routings (1) ─────────< (N) work_orders
    │                           (via routingId)
    │
    ├── work_centers (1) ─────< (N) routings.operations[]
    │                           (via workCenterId)
    │
    ├── work_orders (1) ──────< (N) batch_records
    │                           (via workOrderId)
    │
    ├── work_orders (1) ──────< (N) records (work_order_labors kind)
    │                           (via workOrderId in payload)
    │
    └── records(inv.mvmts) ──── (N) work_orders
                                (via material consumption)
```

---

*End of Chapter 05: Manufacturing Dedicated Collections*

# Chapter 08: Complete ERD — Entity Relationship Diagrams

> **Volume 4:** Database Design & ERD  
> **Chapter:** 08 of 13  
> **Est. Pages:** 40  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. ERD Notation

```
[TABLE] ———< [TABLE]   One-to-Many (1:N)
[TABLE] ——— [TABLE]   One-to-One (1:1)
[TABLE] >—< [TABLE]   Many-to-Many (M:N)

Fields shown: fieldName: type
```

---

## 2. Core Domain ERD

```
┌───────────────┐       ┌───────────────┐
│  workspaces    │       │  settings      │
│───────────────│       │───────────────│
│ id: string PK │───────│ workspaceId PK │ 1:1
│ name: string  │       │ currency       │
│ plan: string  │       │ taxRate        │
│ status: string│       │ fiscalYearStart│
└───────┬───────┘       └───────────────┘
        │
        │ 1
        │
        │
        ├────────────────────┐
        │                    │
        │ N                  │ N
   ┌────┴──────┐       ┌────┴──────┐
   │  users     │       │  roles     │
   │───────────│       │───────────│
   │ id PK     │       │ id PK     │
   │ workspaceId FK    │ workspaceId FK
   │ roleId FK │───────│ slug unique│
   │ email     │       │ permissions│
   │ password  │       └───────────┘
   │ status    │
   └────┬──────┘
        │
        │ N
   ┌────┴──────┐
   │ sessions   │
   │───────────│
   │ accessTokenHash PK
   │ userId FK │
   │ expiresAt │
   └───────────┘
```

---

## 3. Polymorphic `records` Collection (Central Hub)

```
┌─────────────────────────────────────────────────────────────┐
│                        records                                │
│─────────────────────────────────────────────────────────────│
│ _id: ObjectId PK                                              │
│ workspaceId: string (FK → workspaces.id, shard key)          │
│ kind: string (discriminator — 40+ entity types)              │
│ id: string (business key, unique per workspace+kind)         │
│ payload: object (entity-specific fields — see Chapter 3)     │
│ createdAt: ISODate                                            │
│ updatedAt: ISODate                                            │
│ deletedAt: ISODate (null = active)                            │
│                                                               │
│ INDEXES:                                                      │
│ { workspaceId, kind, id } unique                              │
│ { workspaceId, kind, createdAt }                              │
│ { workspaceId, kind, deletedAt }                              │
└─────────────────────────────────────────────────────────────┘
```

All business entities (customers, suppliers, sales, purchases, products, inventory movements, documents, notifications, etc.) live IN this collection, discriminated by `kind`.

---

## 4. Sales & Customer Domain ERD

```
  ┌──────────────┐        records(kind: "sales")
  │  records      │        ┌──────────────────────────────────┐
  │ (customers)   │        │ id: "SALE-2026-0042"            │
  │──────────────│        │ payload.customerId → CUS-xxx    │
  │ id: CUS-001   │───────│ payload.items[].productId       │
  │ payload.name  │ 1:N   │ payload.status                  │
  │ payload.bal   │        │ payload.total: decimal          │
  └──────────────┘        │ payload.invoiceNo unique        │
        │                  └──────────────────────────────────┘
        │ N
        │
  ┌─────┴────────────┐
  │ records           │
  │ (party_ledger)    │
  │──────────────────│
  │ payload.partyId ──┘
  │ payload.debit    │
  │ payload.credit   │
  │ payload.balance  │  Running balance per party
  └──────────────────┘

  ┌──────────────────┐
  │ records           │
  │ (credit_ledger)   │
  │──────────────────│
  │ payload.customer  │
  │ payload.saleId   │
  │ payload.amount   │
  │ payload.paid     │  Credit sales tracking
  └──────────────────┘

  ┌──────────────────┐
  │ records           │
  │ (money_movements) │
  │──────────────────│
  │ payload.type     │  receive | pay | transfer
  │ payload.from     │
  │ payload.to       │
  │ payload.amount   │
  │ payload.reference│──→ ref to invoice/order
  └──────────────────┘
```

---

## 5. Inventory & WMS Domain ERD

```
  records(kind: "inventory")       records(kind: "inventory_categories")
  ┌──────────────────────┐         ┌─────────────────────────┐
  │ id: PROD-001         │         │ id: "CAT-001"           │
  │ payload.sku: unique  │─────────│ payload.name: category  │
  │ payload.barcode      │ 1:N     │ payload.parentId: null  │
  │ payload.name         │         └─────────────────────────┘
  │ payload.category ────┘
  │ payload.stockQty     │
  │ payload.unitCost     │
  │ payload.sellingPrice │
  └──────────┬───────────┘
             │ 1:N
             │
  ┌──────────┴───────────┐      records(kind: "cost_layers")
  │ records               │      ┌──────────────────────────┐
  │ (inventory_movements) │      │ payload.productId        │
  │──────────────────────│      │ payload.quantity: 500    │
  │ payload.productId ───┤      │ payload.remainingQty: 300│
  │ payload.type: in/out │      │ payload.unitCost: 580    │
  │ payload.qty          │      │ payload.reference        │
  │ payload.ref          │      └──────────────────────────┘
  └──────────────────────┘

  WMS Hierarchy (all in records, different kind values):

  records(kind: "warehouses")     1:N
  ┌──────────────────┐            ┌──────────────────┐
  │ id: "WH-01"      │────────────│ id: "Z-A"         │
  │ payload.name     │            │ payload.warehouse  │
  │ payload.code     │            │ payload.type: zone│
  └──────────────────┘            └────────┬─────────┘
                                           │ 1:N
                                    ┌──────┴─────────┐
                                    │ records(aisles) │ 1:N
                                    │────────────────│     ┌─────────────┐
                                    │ payload.zoneId │─────│ records(bins)│
                                    │ payload.name   │     │─────────────│
                                    └────────────────┘     │ payload     │
                                                            │ .aisleId    │
                                                            │ .code       │
                                                            │ .type       │
                                                            │ .capacity   │
                                                            │ .currentFill│
                                                            └─────────────┘
```

---

## 6. Accounting Domain ERD

```
  ┌──────────────┐         ┌──────────────────────┐
  │ accounts      │         │ journal_entries       │
  │──────────────│         │──────────────────────│
  │ accountId PK │─────────│ journalId PK          │ 1:N
  │ workspaceId  │ 1:N     │ workspaceId           │
  │ code unique  │         │ date                  │
  │ name         │         │ voucherType           │
  │ nature       │         │ source                │
  │ type         │         │ lines[].accountId ────┤ (FK to accounts)
  │ normalBal    │         │ lines[].debit         │
  │ isActive     │         │ lines[].credit        │
  └──────────────┘         │ locked: bool          │
        │                  │ reversedById ─────────┤ (self-ref)
        │ 1:N              └──────────────────────┘
        │
        ├──┐ 1:N       ┌──────────────────────┐
        │  └────────────│ fixed_assets          │
        │               │──────────────────────│
        │ 1:N           │ glAssetAccount ──────┤
        ├───────────────│ glDepreciationAccount │
        │               │ glAccumDepAccount     │
        │               └──────────────────────┘
        │
        │ 1:N       ┌──────────────────────┐
        └───────────│ cost_centers          │
                    │──────────────────────│
                    │ costCenterId PK       │
                    │ name, code           │
                    └──────────────────────┘

  ┌──────────────────┐    ┌──────────────────────┐
  │ budgets           │    │ bank_statements       │
  │──────────────────│    │──────────────────────│
  │ budgetId PK      │    │ statementId PK        │
  │ lines[].accountId│    │ bankAccountId         │
  │ lines[].budgetAmt│    │ transactions[].date   │
  │ lines[].actual   │    │ transactions[].desc   │
  └──────────────────┘    │ transactions[].amt    │
                          │ transactions[].match──┤→ journalId
                          └──────────────────────┘
```

---

## 7. Manufacturing Domain ERD

```
  records(inventory)
  ┌──────────────┐
  │ PRODUCTS     │
  │ id: PROD-001│──────────────────────────────────────┐
  └──────────────┘                                      │
        │ 1:N                                           │ 1:N
  ┌─────┴──────┐                               ┌───────┴────────┐
  │ boms       │                               │ work_orders     │
  │───────────│                               │────────────────│
  │ id: BOM-001│                               │ id: WO-001     │
  │ productId  │                               │ productId      │
  │ version    │                               │ bomId ────────┤
  │ components[│                               │ routingId     │
  │  .component│──→ productId                  │ quantity       │
  │  .qty      │                               │ status         │
  │  .scrap%   │                               │ operations[]   │
  └────────────┘                               └───────┬────────┘
                                                       │ 1:N
  ┌──────────────┐                             ┌───────┴────────┐
  │ routings     │                             │ batch_records   │
  │──────────────│                             │────────────────│
  │ id: RTG-001 │                             │ workOrderId    │
  │ productId   │                             │ batchNo        │
  │ operations[ │                             │ actualOutput   │
  │  .workCenter│──→ work_centers.id          │ yield%         │
  │  .setupTime │                             │ operatorSignoffs│
  │  .runTime   │                             │ qaDecision     │
  └──────────────┘                             └────────────────┘

  ┌──────────────┐         ┌──────────────────────┐
  │ work_centers  │         │ standard_cost_cards   │
  │──────────────│         │──────────────────────│
  │ id: WC-001   │         │ productId             │
  │ name         │         │ version               │
  │ capacity     │         │ materialCost          │
  │ status       │         │ laborCost             │
  └──────────────┘         │ overheadCost          │
                           │ totalCost             │
                           └──────────────────────┘
```

---

## 8. Full Relationship Summary

```
workspaces (1) ────── (1) settings
workspaces (1) ──────< (N) users
workspaces (1) ──────< (N) roles
workspaces (1) ──────< (N) accounts (chart of accounts)
workspaces (1) ──────< (N) journal_entries
workspaces (1) ──────< (N) cost_centers
workspaces (1) ──────< (N) budgets
workspaces (1) ──────< (N) fixed_assets
workspaces (1) ──────< (N) depreciation_runs
workspaces (1) ──────< (N) payroll_runs
workspaces (1) ──────< (N) bank_statements
workspaces (1) ──────< (N) purchase_orders
workspaces (1) ──────< (N) supplier_invoices
workspaces (1) ──────< (N) work_centers
workspaces (1) ──────< (N) boms
workspaces (1) ──────< (N) routings
workspaces (1) ──────< (N) work_orders
workspaces (1) ──────< (N) batch_records
workspaces (1) ──────< (N) standard_cost_cards
workspaces (1) ──────< (N) records (ALL business entities)
users (1) ──────< (N) sessions
users (1) ──────< (N) password_reset_tokens
roles (1) ──────< (N) users (via roleId)

records (kind: "inventory")    ────< records (kind: "inventory_movements")
records (kind: "inventory")    ────< records (kind: "cost_layers")
records (kind: "inventory")    ────< boms (via productId)
records (kind: "inventory")    ────< work_orders (via productId)
records (kind: "inventory")    ────< standard_cost_cards (via productId)
records (kind: "customers")    ────< records (kind: "sales")
records (kind: "customers")    ────< records (kind: "party_ledger")
records (kind: "suppliers")    ────< records (kind: "purchases")
records (kind: "sales")        ────< records (kind: "money_movements")
records (kind: "sales")        ────< journal_entries (via sourceId)
purchase_orders                ────< supplier_invoices (via poId)
work_orders (1)                ────< batch_records (via workOrderId)
boms (1)                       ────< work_orders (via bomId)
routings (1)                   ────< work_orders (via routingId)
work_centers (1)               ────< routings.operations[] (via workCenterId)
```

---

*End of Chapter 08: Complete ERD — Entity Relationship Diagrams*

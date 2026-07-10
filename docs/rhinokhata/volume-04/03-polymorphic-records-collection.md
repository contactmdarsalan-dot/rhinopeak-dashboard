# Chapter 03: The Polymorphic `records` Collection

> **Volume 4:** Database Design & ERD  
> **Chapter:** 03 of 13  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. The Core Pattern

The `records` collection is the central data store for all business entities. It uses a **polymorphic discriminator** pattern where the `kind` field determines the schema of `payload`.

### Document Structure

```javascript
{
  _id: ObjectId("..."),
  workspaceId: "wks-001",         // Tenant isolation + shard key
  kind: "sales",                   // Discriminator (40+ entity types)
  id: "SALE-2026-0042",           // Business key (unique per kind+workspace)
  payload: { /* Entity-specific fields */ },
  createdAt: ISODate("2026-07-15T10:30:00Z"),
  updatedAt: ISODate("2026-07-15T10:35:00Z"),
  deletedAt: null                  // Soft delete timestamp
}
```

### Global Indexes

```javascript
// All queries use workspaceId + kind
{ workspaceId: 1, kind: 1, id: 1 }          // unique compound — primary access
{ workspaceId: 1, kind: 1, createdAt: -1 }   // reverse-chronological list views
{ workspaceId: 1, kind: 1, updatedAt: -1 }   // recent changes
{ workspaceId: 1, kind: 1, "payload.status": 1 }  // status-based filtering
```

## 2. Entity Kind Catalog

### 2.1 Commercial Entities

#### `sales` — Sales Invoices/Orders

```javascript
payload: {
  customerId: "CUS-001",
  customer: { id: "CUS-001", name: "Ram Steel Traders", ... },  // denormalized
  date: "2026-07-15",
  dueDate: "2026-08-14",
  items: [
    {
      productId: "PROD-001",
      productName: "Steel Pipe 2\"",
      sku: "SP-2IN",
      quantity: 100,
      unitPrice: 850.00,
      costPrice: 600.00,
      discount: { percent: 5, amount: 4250.00 },
      tax: { percent: 13, amount: 10497.50 },
      lineTotal: 91247.50
    }
  ],
  subtotal: 80750.00,
  discountTotal: 4250.00,
  taxTotal: 10497.50,
  total: 91247.50,
  paidAmount: 0,
  balanceDue: 91247.50,
  status: "confirmed",           // draft, confirmed, delivered, invoiced, paid, cancelled
  type: "invoice",               // invoice, credit_note, quotation
  invoiceNo: "INV-2026-0042",
  notes: "",
  createdBy: "usr-001"
}
```

Indexes on payload fields:
```javascript
{ workspaceId: 1, kind: 1, "payload.customerId": 1, "payload.createdAt": -1 }
{ workspaceId: 1, kind: 1, "payload.status": 1, "payload.createdAt": -1 }
{ workspaceId: 1, kind: 1, "payload.invoiceNo": 1 }  // unique
```

#### `purchases` — Purchase Bills

```javascript
payload: {
  supplierId: "SUP-001",
  supplier: { id: "SUP-001", name: "Hari Steels Pvt Ltd", ... },
  date: "2026-07-10",
  dueDate: "2026-08-09",
  items: [
    {
      productId: "PROD-001",
      productName: "Steel Pipe 2\"",
      sku: "SP-2IN",
      quantity: 500,
      unitPrice: 580.00,
      tax: { percent: 13, amount: 37700.00 },
      lineTotal: 327700.00
    }
  ],
  subtotal: 290000.00,
  taxTotal: 37700.00,
  total: 327700.00,
  paidAmount: 0,
  balanceDue: 327700.00,
  status: "pending",             // draft, pending, approved, received, paid, cancelled
  billNo: "BILL-2026-0088",
  grnRef: "GRN-2026-0012"        // optional
}
```

#### `customers` — Customer Master

```javascript
payload: {
  name: "Ram Steel Traders",
  company: "Ram Steel Trading Pvt Ltd",
  email: "ram@steel.com",
  phone: "9841234567",
  pan: "123456789",
  address: { street: "...", city: "Kathmandu", ... },
  segment: "wholesale",          // retail, wholesale, corporate, government
  creditLimit: 500000,
  currentBalance: 91247.50,      // Running balance (receivables)
  paymentTerms: "30_days",       // cash, 15_days, 30_days, 45_days, 60_days
  status: "active",              // active, inactive, blocked
  notes: ""
}
```

#### `suppliers` — Supplier Master

```javascript
payload: {
  name: "Hari Steels Pvt Ltd",
  company: "Hari Steels",
  email: "hari@steels.com",
  phone: "9847654321",
  pan: "987654321",
  address: { ... },
  paymentTerms: "30_days",
  currentBalance: 327700.00,     // Running balance (payables)
  status: "active"
}
```

#### `parties` — Unified Party (Customer + Supplier)

Used when a party is both a customer and supplier.

```javascript
payload: {
  name: "ABC Trading",
  type: "both",                  // customer, supplier, both
  customerId: "CUS-010",        // ref to customers.id
  supplierId: "SUP-005",        // ref to suppliers.id
  email: "...",
  phone: "...",
  pan: "...",
  currentBalance: 0
}
```

### 2.2 Financial Entities

#### `cash_bank_accounts`

```javascript
payload: {
  name: "NMB Current Account",
  type: "bank",                  // cash, bank, mobile_wallet
  accountNumber: "0123-456-789",
  bankName: "NMB Bank",
  branch: "New Road",
  openingBalance: 500000,
  currentBalance: 1250000.00,
  currency: "NPR",
  isActive: true
}
```

#### `money_movements` — Payments & Receipts

```javascript
payload: {
  type: "receive",               // receive, pay, transfer
  date: "2026-07-16",
  amount: 91247.50,
  fromAccount: "CUS-001",       // Customer or account
  toAccount: "ACC-001",         // Cash/bank account
  fromAccountName: "Ram Steel",
  toAccountName: "NMB Current",
  reference: "INV-2026-0042",   // linked invoice
  referenceType: "sales",       // sales, purchase, expense
  notes: "Payment received via bank transfer",
  reconciliationStatus: "unreconciled"  // unreconciled, cleared
}
```

#### `journal_entries` — General Journal (records + dedicated)

Recorded in both `records` (kind: `journal_entries`) and dedicated `journal_entries` collection.

```javascript
// Polymorphic variant (records collection)
payload: {
  date: "2026-07-15",
  memo: "Sales invoice INV-2026-0042",
  lines: [
    { accountId: "ACC-1010", accountName: "Accounts Receivable", debit: 91247.50, credit: 0 },
    { accountId: "ACC-4010", accountName: "Sales Revenue", debit: 0, credit: 80750.00 },
    { accountId: "ACC-2500", accountName: "VAT Output", debit: 0, credit: 10497.50 }
  ],
  source: "sales",               // sales, purchase, expense, payroll, manual
  sourceId: "SALE-2026-0042",
  voucherType: "sales",          // payment, receipt, contra, sales, purchase, credit_note, debit_note, journal
  locked: false,
  lockedAt: null,
  lockedBy: null
}
```

### 2.3 Inventory Entities

#### `inventory` — Inventory Products

```javascript
payload: {
  name: "Steel Pipe 2\"",
  sku: "SP-2IN",
  barcode: "8901234567890",
  category: "Raw Materials",
  unit: "meter",
  stockQuantity: 1200,
  stockAlert: 100,              // Reorder level
  unitCost: 580.00,             // Weighted average cost
  sellingPrice: 850.00,
  wholesalePrice: 780.00,
  warehouse: "Main Warehouse",
  location: "Aisle-1, Bin-12",
  batchTracking: false,
  expiryTracking: false,
  isActive: true,
  taxRate: 13.0,
  imageUrl: "https://..."
}
```

#### `inventory_movements` — Stock Transactions

```javascript
payload: {
  productId: "PROD-001",
  productName: "Steel Pipe 2\"",
  type: "in",                    // in, out, adjustment, transfer
  quantity: 500,
  beforeQuantity: 700,
  afterQuantity: 1200,
  unitCost: 580.00,
  reference: "BILL-2026-0088",
  referenceType: "purchase",     // purchase, sales, transfer, adjustment, manufacturing
  notes: "GRN from purchase",
  warehouse: "Main Warehouse",
  movedBy: "usr-001",
  date: "2026-07-10"
}
```

#### `inventory_categories`

```javascript
payload: {
  name: "Raw Materials",
  description: "Raw materials for production",
  parentId: null,                // null or parent category ID
  isActive: true
}
```

### 2.4 WMS Entities

#### `warehouses`

```javascript
payload: {
  name: "Main Warehouse",
  code: "WH-01",
  address: "Kathmandu",
  inCharge: "usr-002",
  isActive: true
}
```

#### `zones`

```javascript
payload: {
  warehouseId: "WH-01",
  name: "Storage Zone A",
  code: "Z-A",
  zoneType: "storage"           // receiving, storage, picking, shipping, quarantine
}
```

#### `aisles`

```javascript
payload: {
  zoneId: "Z-A",
  name: "Aisle 1",
  code: "A-01",
  barcode: "AISLE-001"
}
```

#### `bins`

```javascript
payload: {
  aisleId: "A-01",
  name: "Bin 12",
  code: "B-012",
  binType: "shelf",             // pallet, shelf, floor, bulk
  capacity: 500,
  barcode: "BIN-012",
  currentFill: 300
}
```

### 2.5 Quality & Operations

#### `qc_tickets`

```javascript
payload: {
  productId: "PROD-001",
  productName: "Steel Pipe 2\"",
  type: "incoming",             // incoming, in_process, final, outbound
  reference: "BILL-2026-0088",
  referenceType: "purchase",
  parameters: [
    { name: "Diameter", spec: "2 inch ±0.1", actual: "2.05", result: "pass" },
    { name: "Wall Thickness", spec: "3mm min", actual: "3.2", result: "pass" }
  ],
  result: "pass",               // pass, hold, reject
  inspector: "usr-003",
  inspectedAt: ISODate("...")
}
```

#### `cost_layers` — FIFO Cost Tracking

```javascript
payload: {
  productId: "PROD-001",
  productName: "Steel Pipe 2\"",
  quantity: 500,
  unitCost: 580.00,
  totalCost: 290000.00,
  remainingQty: 500,            // decreases as stock is sold
  reference: "BILL-2026-0088",
  referenceType: "purchase",
  date: "2026-07-10"
}
```

### 2.6 Complete Kind Index

| Kind | Description | Payload Schema |
|------|-------------|----------------|
| `sales` | Sales invoices/orders | items[], customer, totals, status |
| `purchases` | Purchase bills | items[], supplier, totals, status |
| `customers` | Customer master | name, contact, segment, balance |
| `suppliers` | Supplier master | name, contact, pan, balance |
| `parties` | Unified party (cust+sup) | type, customerId, supplierId |
| `party_ledger` | Party ledger entries | partyId, date, debit, credit, balance |
| `credit_ledger` | Credit sales ledger | customerId, saleId, amount, paid |
| `cash_bank_accounts` | Cash/bank accounts | name, type, balance, bankName |
| `money_movements` | Payments/receipts | type, amount, from, to, reference |
| `journal_entries` | General journal entries | lines[], source, voucherType, locked |
| `expenses` | Expense records | category, vendor, amount, date |
| `expense_categories` | Expense category defs | name, description |
| `inventory` | Inventory products | name, sku, stock, pricing, category |
| `inventory_categories` | Inventory categories | name, parentId |
| `inventory_movements` | Stock movements | productId, type, qty, cost, reference |
| `warehouses` | WMS warehouses | name, code, address |
| `zones` | WMS zones | warehouseId, name, type |
| `aisles` | WMS aisles | zoneId, name, barcode |
| `bins` | WMS bins | aisleId, name, type, capacity |
| `qc_tickets` | Quality inspection tickets | productId, type, parameters[], result |
| `cost_layers` | FIFO cost tracking | productId, qty, unitCost, remainingQty |
| `procurement_proposals` | AI procurement suggestions | productId, qty, reason, status |
| `documents` | File attachments | fileName, url, mimeType, size, parentKind, parentId |
| `bill_scans` | OCR-scanned bills | imageUrl, parsedData, status |
| `reminder_templates` | Payment reminder templates | name, subject, body, channels |
| `reminder_logs` | Sent reminder history | partyId, template, sentAt, channel |
| `reports` | Generated report records | name, type, format, url, parameters |
| `audit_logs` | User action audit | actor, action, module, resource, details |
| `notifications` | In-app/email notifications | recipientId, title, body, type, read |
| `api_keys` | API key management | name, keyHash, scopes, lastUsed |
| `support_tickets` | Customer support tickets | subject, description, status, priority |
| `sync_operations` | Offline sync tracking | deviceId, operation, status |
| `billing_history` | Workspace billing records | plan, amount, period, status |
| `feature_flags` | Workspace feature toggles | name, enabled |
| `learning_memory` | AI assistant cache | query, response, context |
| `bank_feed_connections` | Live bank feed | provider, accountId, status |
| `reconciliation_rules` | Auto-reconciliation rules | name, conditions[], action |
| `e_invoice_logs` | E-invoice dispatch queue | invoiceId, irdStatus, response |
| `forex_valuations` | FX gain/loss calculations | currency, rate, gainLoss, period |
| `work_order_labors` | Employee time per work order | workOrderId, employeeId, hours |
| `machine_run_logs` | Machine runtime/downtime | machineId, startTime, endTime, status, reason |

---

*End of Chapter 03: The Polymorphic `records` Collection*

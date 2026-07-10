# Chapter 06: Audit, Logging & Platform Collections

> **Volume 4:** Database Design & ERD  
> **Chapter:** 06 of 13  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. audit_logs

Structured audit trail for all user and system actions.

```
┌─────────────────────────────────────────────────────────────┐
│ audit_logs                                                     │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK)                        │
│ workspaceId          : string   (ref → workspaces.id)        │
│ kind                 : string   ("audit_log")                 │
│ id                   : string   (auto-generated)              │
│ payload              : {                                      │
│   actor: {                                                     │
│     id: "usr-001",                                             │
│     name: "Ram Sharma",                                        │
│     email: "ram@..."                                           │
│   },                                                           │
│   action: "create",     // create, update, delete, approve,    │
│                         // reject, login, logout, export       │
│   module: "sales",      // auth, sales, inventory, etc.       │
│   resource: "order",    // Entity type                        │
│   resourceId: "SALE-2026-0042",                               │
│   details: {            // Action-specific payload            │
│     before: { status: "draft" },                              │
│     after: { status: "confirmed" }                            │
│   },                                                           │
│   success: true,                                               │
│   ipAddress: "192.168.1.1",                                    │
│   userAgent: "Mozilla/5.0..."                                  │
│ },                                                              │
│ createdAt            : ISODate                                 │
│                                                               │
│ // Note: audit_logs live in BOTH the `records` collection     │
│ // (kind: "audit_logs") for standard audit AND can also be    │
│ // written to a dedicated audit_logs collection for higher     │
│ // volume and TTL management                                  │
└─────────────────────────────────────────────────────────────┘

Indexes (records kind):
  { workspaceId: 1, kind: 1, "payload.module": 1, createdAt: -1 }
  { workspaceId: 1, kind: 1, "payload.actor.id": 1, createdAt: -1 }
  { workspaceId: 1, kind: 1, "payload.resourceId": 1 }
  { workspaceId: 1, kind: 1, "payload.action": 1, createdAt: -1 }
```

## 2. notifications

```
┌─────────────────────────────────────────────────────────────┐
│ notifications (kind: "notifications" in records)              │
├─────────────────────────────────────────────────────────────┤
│ payload              : {                                      │
│   recipientId: "usr-001",                                    │
│   type: "in_app",               // in_app, email, push, sms  │
│   title: "Order Confirmed",                                   │
│   body: "Order SALE-2026-0042 has been confirmed",            │
│   link: "/sales/orders/SALE-2026-0042",                      │
│   isRead: false,                                              │
│   readAt: null,                                               │
│   eventType: "sales.order.confirmed",                         │
│   sourceId: "SALE-2026-0042"                                 │
│ }                                                              │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { workspaceId: 1, kind: 1, "payload.recipientId": 1, createdAt: -1 }
  { workspaceId: 1, kind: 1, "payload.recipientId": 1, "payload.isRead": 1 }
```

## 3. api_keys

```
┌─────────────────────────────────────────────────────────────┐
│ api_keys (kind: "api_keys" in records)                       │
├─────────────────────────────────────────────────────────────┤
│ payload              : {                                      │
│   name: "Tally Integration Key",                             │
│   keyHash: "$2b$12$...",          // bcrypt hash of raw key  │
│   keyPrefix: "rk_live_",          // first 8 chars for ident  │
│   scopes: ["sales.read", "inventory.read"],                  │
│   rateLimit: 5000,                                            │
│   isActive: true,                                             │
│   lastUsedAt: ISODate("..."),                                 │
│   expiresAt: ISODate("2027-01-01"),                          │
│   createdBy: "usr-001"                                       │
│ }                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 4. documents (file attachments)

```
┌─────────────────────────────────────────────────────────────┐
│ documents (kind: "documents" in records)                     │
├─────────────────────────────────────────────────────────────┤
│ payload              : {                                      │
│   fileName: "invoice-INV-0042.pdf",                          │
│   originalName: "Ram Steel Invoice.pdf",                     │
│   mimeType: "application/pdf",                               │
│   size: 245000,               // bytes                       │
│   url: "https://storage.rhinokhata.com/doc-001.pdf",         │
│   thumbnailUrl: "https://.../thumb.jpg",                     │
│   parentKind: "sales",                                       │
│   parentId: "SALE-2026-0042",                                │
│   category: "invoice",         // invoice, contract, receipt │
│   uploadedBy: "usr-001"                                      │
│ }                                                              │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { workspaceId: 1, kind: 1, "payload.parentKind": 1, "payload.parentId": 1 }
  { workspaceId: 1, kind: 1, "payload.category": 1 }
```

## 5. support_tickets

```
┌─────────────────────────────────────────────────────────────┐
│ support_tickets (kind: "support_tickets" in records)         │
├─────────────────────────────────────────────────────────────┤
│ payload              : {                                      │
│   subject: "Invoice not reflecting in GST report",           │
│   description: "Invoice INV-0042 ...",                        │
│   customerId: "CUS-001",                                     │
│   customerEmail: "ram@steel.com",                             │
│   priority: "high",           // low, medium, high, critical │
│   status: "open",             // new, open, in_progress,     │
│                                // waiting_on_customer,       │
│                                // resolved, closed            │
│   assignedTo: "usr-002",                                     │
│   category: "accounting",     // billing, technical, general │
│   channel: "portal",          // portal, email, phone, chat  │
│   messages: [{                                                │
│     from: "usr-001",                                          │
│     body: "Please check...",                                  │
│     attachments: [],                                          │
│     createdAt: ISODate                                        │
│   }],                                                         │
│   slaDueAt: ISODate,                                          │
│   resolvedAt: null,                                           │
│   satisfaction: null           // 1-5 rating                  │
│ }                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 6. billing_history

```
┌─────────────────────────────────────────────────────────────┐
│ billing_history (kind: "billing_history" in records)         │
├─────────────────────────────────────────────────────────────┤
│ payload              : {                                      │
│   plan: "enterprise",                                        │
│   amount: 9999.00,                                           │
│   currency: "NPR",                                            │
│   periodStart: ISODate,                                       │
│   periodEnd: ISODate,                                         │
│   invoiceNo: "RK-INV-00123",                                 │
│   paymentMethod: "card",                                      │
│   status: "paid",              // pending, paid, failed       │
│   stripeInvoiceId: "inv_xxx"                                  │
│ }                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 7. feature_flags (workspace-level)

```
┌─────────────────────────────────────────────────────────────┐
│ feature_flags (kind: "feature_flags" in records)             │
├─────────────────────────────────────────────────────────────┤
│ payload              : {                                      │
│   name: "multi-currency",                                    │
│   enabled: true,                                             │
│   toggledBy: "usr-001",                                      │
│   toggledAt: ISODate                                         │
│ }                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 8. sync_operations (offline sync)

```
┌─────────────────────────────────────────────────────────────┐
│ sync_operations (kind: "sync_operations" in records)         │
├─────────────────────────────────────────────────────────────┤
│ payload              : {                                      │
│   deviceId: "device-abc-123",                                │
│   operation: "create",        // create, update, delete       │
│   entityKind: "sales",                                        │
│   entityId: "SALE-LOCAL-001",  // client-side ID             │
│   payload: { ... },            // full entity payload        │
│   status: "pending",           // pending, synced, conflicted │
│   syncedAt: null,                                             │
│   conflictResolution: null,    // server_wins, client_wins    │
│   retryCount: 0                                               │
│ }                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 9. Remaining Utility Kinds

### bill_scans

```
payload: {
  imageUrl: "https://...",
  parsedData: { vendor: "..", date: "..", total: 1234, lineItems: [] },
  status: "pending_approval",   // pending_approval, approved, rejected
  reviewedBy: null,
  reviewedAt: null
}
```

### reminder_templates & reminder_logs

```
// reminder_templates
payload: {
  name: "Payment Due Reminder",
  subject: "Payment Reminder for Invoice {invoiceNo}",
  body: "Dear {customer}, your payment of {amount} is due...",
  channel: "email",              // email, sms, both
  daysBeforeDue: 3,
  isActive: true
}

// reminder_logs
payload: {
  partyId: "CUS-001",
  templateId: "TPL-001",
  sentAt: ISODate,
  channel: "email",
  status: "delivered",           // sent, delivered, failed
  reference: "INV-2026-0042"
}
```

### cost_layers (FIFO)

```
payload: {
  productId: "PROD-001",
  productName: "Steel Pipe 2\"",
  quantity: 500,                  // original quantity received
  remainingQty: 300,              // remaining after sales consumption
  unitCost: 580.00,
  totalCost: 290000.00,
  reference: "BILL-2026-0088",
  referenceType: "purchase",
  date: ISODate
}
```

---

*End of Chapter 06: Audit, Logging & Platform Collections*

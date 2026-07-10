# Chapter 05: Mobile App Screen Designs

> **Volume 6:** UI/UX Design Specification  
> **Chapter:** 05 of 12  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Mobile Home Dashboard

```
┌─────────────────────────────────────┐
│  RhinoKhata          🔔 3   👤 Ram  │
├─────────────────────────────────────┤
│  Good morning, Ram                  │
│  Steel Works Pvt. Ltd.              │
├─────────────────────────────────────┤
│  ┌─────────┐ ┌─────────┐ ┌────────┐ │
│  │ Today   │ │ Pending │ │ Low    │ │
│  │ Sales   │ │ Approvals│ │ Stock  │ │
│  │ ₹1.2L   │ │    4    │ │   12   │ │
│  └─────────┘ └─────────┘ └────────┘ │
├─────────────────────────────────────┤
│  Quick Actions                      │
│  [+ Order] [POS] [Scan] [Expense]   │
├─────────────────────────────────────┤
│  Recent Activity                    │
│  ● SO-0042 confirmed      10:30 AM  │
│  ● Stock alert: Pipe 2"   09:15 AM  │
│  ● Payment received ₹45K  Yesterday │
├─────────────────────────────────────┤
│  📊  🛒  📦  💰  ⚙                  │
│  Home Sales Inv  Acct  More         │
└─────────────────────────────────────┘

Offline indicator: amber banner "Syncing 3 changes..." when queue pending
```

---

## 2. Mobile Sales Order Create

```
┌─────────────────────────────────────┐
│  ← New Sales Order        [Save]    │
├─────────────────────────────────────┤
│  Customer *                         │
│  [Search customer...            ▼]  │
│  PAN: 123456789  Balance: ₹91,248   │
├─────────────────────────────────────┤
│  Items                              │
│  ┌─────────────────────────────────┐│
│  │ Steel Pipe 2"  Qty:100  ₹85,000││
│  │ [Edit] [Remove]                 ││
│  └─────────────────────────────────┘│
│  [+ Add Product]  [📷 Scan Barcode] │
├─────────────────────────────────────┤
│  Subtotal:    ₹85,000               │
│  Tax (13%):   ₹11,050               │
│  Total:       ₹96,050               │
├─────────────────────────────────────┤
│  Notes (optional)                   │
│  [Deliver to factory site...]       │
├─────────────────────────────────────┤
│  [Save Draft]  [Confirm Order]      │
└─────────────────────────────────────┘
```

---

## 3. Mobile Inventory & Barcode Scan

```
┌─────────────────────────────────────┐
│  ← Scan Product                     │
├─────────────────────────────────────┤
│  ┌─────────────────────────────────┐│
│  │                                 ││
│  │     [ Camera viewfinder ]       ││
│  │     Align barcode in frame      ││
│  │                                 ││
│  └─────────────────────────────────┘│
│  [Enter barcode manually]           │
├─────────────────────────────────────┤
│  Last scan: Steel Pipe 2"           │
│  SKU: PIPE-02  Stock: 450 units     │
│  Location: Main WH / A-12           │
├─────────────────────────────────────┤
│  Action: [Adjust Stock ▼]           │
│  Qty: [+10] [-10]  Reason: [Count]  │
│  [Apply Adjustment]                 │
└─────────────────────────────────────┘
```

---

## 4. Mobile Attendance & Approvals

```
┌─────────────────────────────────────┐
│  ← My Approvals                     │
├─────────────────────────────────────┤
│  Pending (4)                        │
│  ┌─────────────────────────────────┐│
│  │ PO-0055 · Ram Steel Traders     ││
│  │ ₹45,000 · Purchase Order        ││
│  │ [Reject]  [Approve]             ││
│  └─────────────────────────────────┘│
│  ┌─────────────────────────────────┐│
│  │ Leave · Sita Gurung             ││
│  │ 3 days · Annual leave           ││
│  │ [Reject]  [Approve]             ││
│  └─────────────────────────────────┘│
├─────────────────────────────────────┤
│  Clock In/Out                       │
│  Status: ● Clocked in since 9:02 AM │
│  [Clock Out]                        │
└─────────────────────────────────────┘
```

---

## 5. Mobile Empty & Error States

| State | Message | Action |
|-------|---------|--------|
| No orders | "No sales orders yet" | [Create First Order] |
| Offline | "You're offline. Changes will sync when connected." | Queue badge on header |
| Sync failed | "Could not sync 2 items. Tap to retry." | [Retry Sync] |
| Permission denied | "You don't have access to this module." | [Go to Dashboard] |

---

*End of Chapter 05: Mobile App Screen Designs*


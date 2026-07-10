# Chapter 13: Data Flow Diagrams (End-to-End)

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 13 of 13  
> **Est. Pages:** 40  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Overview

This chapter provides end-to-end data flow diagrams for the most critical business processes in RhinoKhata. Each flow traces data across services, databases, and external systems.

---

## 2. Sales Order to Cash Flow

```
CUSTOMER           FRONTEND          SALES SERVICE      INVENTORY       ACCOUNTING       NOTIFICATION
    │                  │                  │                  │               │                │
    │   Place Order    │                  │                  │               │                │
    │─────────────────>│                  │                  │               │                │
    │                  │  POST /orders    │                  │               │                │
    │                  │─────────────────>│                  │               │                │
    │                  │                  │  Validate stock  │               │                │
    │                  │                  │──────────────────│──────────────>│                │
    │                  │                  │<─────────────────│───────────────│                │
    │                  │                  │                  │               │                │
    │                  │                  │  Create order    │               │                │
    │                  │                  │  (status: draft) │               │                │
    │                  │                  │      │           │               │                │
    │                  │  Order Created   │      │           │               │                │
    │                  │<─────────────────│      │           │               │                │
    │   Confirm Order  │                  │      │           │               │                │
    │─────────────────>│                  │      │           │               │                │
    │                  │  PATCH /confirm  │      │           │               │                │
    │                  │─────────────────>│      │           │               │                │
    │                  │                  │───────────────────────────────────────────────────│
    │                  │                  │  Reserve stock  │               │                │
    │                  │                  │─────────────────>│                                │
    │                  │                  │<─────────────────│                                │
    │                  │                  │                  │               │                │
    │                  │                  │  Emit event      │               │                │
    │                  │                  │  order.confirmed │               │                │
    │                  │                  │      │           │               │                │
    │                  │                  │      ├───────────────────────────────────────────>│
    │                  │                  │      │           │  Draft journal │                │
    │                  │                  │      │           │<───────────────│                │
    │                  │                  │      │           │               │                │
    │                  │                  │      │           │  Update AR     │                │
    │                  │                  │      │           │<───────────────│                │
    │                  │                  │      │           │               │                │
    │   Send Invoice   │                  │      │           │               │                │
    │<───────────────────────────────────────────────────────│────────────────│                │
    │                  │                  │      │           │               │                │
    │   Receive Payment (via Bank/Card)                       │               │                │
    │─────────────────────────────────────────────────────────────────────────>│                │
    │                  │                  │      │           │               │                │
    │                  │                  │      │           │  Post journal  │                │
    │                  │                  │      │           │  Dr Cash       │                │
    │                  │                  │      │           │  Cr AR         │                │
    │                  │                  │      │           │               │                │
```

---

## 3. Purchase to Pay Flow

```
REQUESTER      APPROVER        PURCHASE SVC      INVENTORY     ACCOUNTING     SUPPLIER
    │              │                │                 │             │             │
    │  Create PR   │                │                 │             │             │
    │─────────────>│                │                 │             │             │
    │              │  Approve PR    │                 │             │             │
    │              │───────────────>│                 │             │             │
    │              │                │  Create PO     │             │             │
    │              │                │  (send to sup) │             │             │
    │              │                │────────────────────────────────────────────>│
    │              │                │                 │             │             │
    │              │                │  Supplier ships │             │             │
    │              │                │<────────────────────────────────────────────│
    │              │                │                 │             │             │
    │              │                │  GRN creation   │             │             │
    │              │                │─────────────────>            │             │
    │              │                │                 │             │             │
    │              │                │  Increase stock │             │             │
    │              │                │  Update WAC     │             │             │
    │              │                │                 │             │             │
    │              │                │  IRD integration│             │             │
    │              │                │─────────────────────────────────>           │
    │              │                │                 │             │             │
    │              │                │  Supplier sends │             │             │
    │              │                │  invoice        │             │             │
    │              │                │<────────────────────────────────────────────│
    │              │                │                 │             │             │
    │              │                │  Match PO-GRN-  │             │             │
    │              │                │  Invoice (3-way)│             │             │
    │              │                │                 │             │             │
    │              │                │  Approve for    │             │             │
    │              │                │  payment        │             │             │
    │              │                │─────────────────────────────────>           │
    │              │                │                 │             │             │
    │              │                │  Process payment│             │             │
    │              │                │─────────────────────────────────>           │
    │              │                │                 │             │  Post       │
    │              │                │                 │             │  Dr AP      │
    │              │                │                 │             │  Cr Bank    │
    │              │                │                 │             │             │
```

---

## 4. Manufacturing Flow

```
PROD PLANNER       MRP SERVICE        MFG SERVICE      INVENTORY        QMS
    │                  │                  │                │              │
    │  Run MRP         │                  │                │              │
    │─────────────────>│                  │                │              │
    │                  │  Explode demand  │                │              │
    │                  │  through BOM     │                │              │
    │                  │                  │                │              │
    │                  │  Net requirements│                │              │
    │                  │  Generate        │                │              │
    │                  │  proposals       │                │              │
    │<─────────────────│                  │                │              │
    │                  │                  │                │              │
    │  Approve proposal│                  │                │              │
    │────────────────────────────────────>│                │              │
    │                  │                  │  Create WO    │              │
    │                  │                  │  Reserve      │              │
    │                  │                  │  components   │              │
    │                  │                  │──────────────>│              │
    │                  │                  │<──────────────│              │
    │                  │                  │                │              │
    │                  │                  │  WO execution │              │
    │                  │                  │  (operations)  │              │
    │                  │                  │                │              │
    │                  │                  │  Operation 10  │              │
    │                  │                  │  Complete → QC │              │
    │                  │                  │──────────────────────────────>│
    │                  │                  │<──────────────────────────────│
    │                  │                  │                │              │
    │                  │                  │  WO Complete   │              │
    │                  │                  │  Produce FG    │              │
    │                  │                  │  Consume RM    │              │
    │                  │                  │──────────────>│              │
    │                  │                  │                │              │
    │                  │                  │  Calculate     │              │
    │                  │                  │  Actual Cost   │              │
    │                  │                  │  Compute       │              │
    │                  │                  │  Variance      │              │
    │                  │                  │                │              │
```

---

## 5. Payroll Processing Flow

```
HR MANAGER       PAYROLL SERVICE     EMPLOYEE SVC     ACCOUNTING       BANK
    │                  │                  │                │              │
    │  Initiate        │                  │                │              │
    │  Payroll Run     │                  │                │              │
    │─────────────────>│                  │                │              │
    │                  │  Fetch active    │                │              │
    │                  │  employees       │                │              │
    │                  │─────────────────>│                │              │
    │                  │<─────────────────│                │              │
    │                  │                  │                │              │
    │                  │  Fetch           │                │              │
    │                  │  attendance      │                │              │
    │                  │  & OT            │                │              │
    │                  │  (from Leave)    │                │              │
    │                  │                  │                │              │
    │                  │  Calculate per   │                │              │
    │                  │  employee:       │                │              │
    │                  │  ├ Basic + DA    │                │              │
    │                  │  ├ Allowances    │                │              │
    │                  │  ├ OT            │                │              │
    │                  │  ├ EPF (10+10%)  │                │              │
    │                  │  ├ SST (1+20%)   │                │              │
    │                  │  ├ CIT (opt)     │                │              │
    │                  │  ├ TDS (tax)     │                │              │
    │                  │  └ Net Pay       │                │              │
    │                  │                  │                │              │
    │  Preview         │                  │                │              │
    │<─────────────────│                  │                │              │
    │                  │                  │                │              │
    │  Approve         │                  │                │              │
    │─────────────────>│                  │                │              │
    │                  │  Post payroll    │                │              │
    │                  │  journal:        │                │              │
    │                  │  Dr Salary Exp   │                │              │
    │                  │  Cr EPF Payable  │                │              │
    │                  │  Cr SST Payable  │                │              │
    │                  │  Cr TDS Payable  │                │              │
    │                  │  Cr Bank (Net)   │                │              │
    │                  │─────────────────────────────────>│              │
    │                  │                  │                │              │
    │                  │  Generate bank   │                │              │
    │                  │  transfer file   │                │              │
    │                  │───────────────────────────────────────────────>│
    │                  │                  │                │              │
```

---

## 6. Bank Reconciliation Flow

```
ACCOUNTANT        BANKING SERVICE    ACCOUNTING SVC    BANK (EXTERNAL)
    │                  │                  │                  │
    │  Import           │                  │                  │
    │  statement CSV    │                  │                  │
    │─────────────────>│                  │                  │
    │                  │  Parse & validate │                 │
    │                  │  Store lines     │                  │
    │                  │                  │                  │
    │  Reconciliation  │                  │                  │
    │  Screen          │                  │                  │
    │<─────────────────│                  │                  │
    │                  │                  │                  │
    │  Auto-Match      │                  │                  │
    │─────────────────>│                  │                  │
    │                  │  Algorithm:      │                  │
    │                  │  1. Amount match │                  │
    │                  │  2. Date range   │                  │
    │                  │  3. Reference    │                  │
    │                  │  4. Fuzzy desc   │                  │
    │                  │                  │                  │
    │  Review          │                  │                  │
    │  unmatched       │                  │                  │
    │  items           │                  │                  │
    │─────────────────>│                  │                  │
    │                  │  Manual match   │                  │
    │                  │  or new entry   │                  │
    │                  │                  │                  │
    │   Complete       │                  │                  │
    │   Reconciliation │                  │                  │
    │─────────────────>│                  │                  │
    │                  │  Generate        │                  │
    │                  │  reconciliation  │                  │
    │                  │  report          │                  │
    │                  │                  │                  │
    │                  │  Mark cleared    │                  │
    │                  │  items           │                  │
    │                  │─────────────────>│                  │
    │<─────────────────│                  │                  │
```

---

## 7. E2E Order Lifecycle (Full Timeline)

```
Day 1:  Customer places PO  ──→ Sales Order (Draft)
Day 1:  Sales confirms      ──→ Order (Confirmed)
                                  ├── Inventory: Reserve stock
                                  ├── Accounting: Draft revenue journal
                                  └── Notification: Email confirmation

Day 2:  Warehouse picks     ──→ Delivery Note
                                  ├── Inventory: Reduce stock (committed)
                                  └── WMS: Update bin quantities

Day 3:  Customer receives   ──→ Delivery acknowledged
                                  ├── Sales: Mark as Delivered
                                  └── Notification: Delivery confirmation

Day 5:  Invoice generated   ──→ Invoice (Posted)
                                  ├── Accounting: Post full journal
                                  │   Dr Accounts Receivable
                                  │   Cr Sales Revenue
                                  │   Dr COGS
                                  │   Cr Inventory
                                  ├── IRD: Submit real-time invoice
                                  └── Notification: Email invoice

Day 7:  Customer pays       ──→ Payment Received
                                  ├── Banking: Record receipt
                                  ├── Accounting: Post payment journal
                                  │   Dr Bank/Cash
                                  │   Cr Accounts Receivable
                                  └── Notification: Payment receipt

Day 10: Bank clears cheque  ──→ Bank Reconciliation
                                  ├── Banking: Match statement line
                                  └── Accounting: Mark reconciled
```

---

## 8. Data Flow Legend

```
Symbol Key:
───────────────────────────────────────────────────────────────────
───>   Synchronous request (REST API call)
- - -> Asynchronous event (RabbitMQ message)
<────> Response/return data
│      Service boundary
┌──┐   External system
```

---

*End of Chapter 13: Data Flow Diagrams*  
*End of Volume 3: System Architecture & Microservices*

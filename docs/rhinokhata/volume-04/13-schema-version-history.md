# Chapter 13: Schema Version History

> **Volume 4:** Database Design & ERD  
> **Chapter:** 13 of 13  
> **Est. Pages:** 10  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Schema Changelog

This chapter documents all schema changes applied to the production database, ordered by migration version.

### v0.1.0 — MVP Launch (Legacy)

```
Initial schema with 14 entity kinds in 'records' collection:
  customers, suppliers, sales, purchases, expenses,
  expense_categories, cash_bank_accounts, inventory,
  inventory_categories, inventory_movements, documents,
  journal_entries, notifications, audit_logs
```

### v0.2.0 — Accounting Expansion

```
New dedicated collections:
  accounts, journal_entries, cost_centers, budgets

Changes to records payload:
  - sales: added tax fields (taxPercent, taxAmount, taxTotal)
  - sales: added discount fields (discountPercent, discountTotal)
  - inventory: added unitCost, sellingPrice
  - customers: added creditLimit, paymentTerms
```

### v0.3.0 — WMS & Warehouse

```
New records kinds:
  warehouses, zones, aisles, bins
  (with payload.warehouseId, payload.zoneId, payload.aisleId references)

Changes:
  - inventory: added payload.warehouse, payload.location fields
  - inventory_movements: added payload.warehouse field
```

### v0.4.0 — Manufacturing

```
New dedicated collections:
  work_centers, boms, routings, work_orders, batch_records,
  standard_cost_cards

New records kinds:
  cost_layers, work_order_labors, machine_run_logs
```

### v0.5.0 — Banking & Reconciliation

```
New dedicated collections:
  bank_statements, fx_rates, fx_revaluations

New records kinds:
  bank_feed_connections, reconciliation_rules

Changes:
  - money_movements: added reconciliationStatus
  - cash_bank_accounts: added accountNumber, bankName, branch
```

### v0.6.0 — Nepal Compliance

```
New records kinds:
  e_invoice_logs, forex_valuations

Changes:
  - customers: added gstRegistered, gstNumber
  - suppliers: added pan
  - sales: added irdSubmissionStatus
  - settings: added taxRate, fiscalYearStart, dateFormat
```

### v0.7.0 — Quality Management

```
New records kinds:
  qc_tickets (with payload.parameters[], payload.result)

New dedicated collection:
  grns (Goods Received Notes with accountingPosted flag)
  gdns (Goods Dispatch Notes)
  gdns_dispatch
```

### v0.8.0 — Payroll & HR

```
New dedicated collection:
  payroll_runs

New records kinds:
  (employee management — planned)
```

### v0.9.0 — Enhanced Security

```
New dedicated collections:
  platform_admins, platform_sessions, platform_feature_flags

Changes:
  - users: added totpSecret, totpEnabled, isEmailVerified
  - sessions: added deviceFingerprint
  - audit_logs: standardized payload structure
```

### v1.0.0 — Current (Latest)

```
New dedicated collections:
  purchase_orders, supplier_invoices, sales_orders, sales_invoices,
  fixed_assets, depreciation_runs, adjusting_entries,
  manufacturing_entries, ecl_provisions, bad_debt_writeoffs

New records kinds:
  procurement_proposals, parties, party_ledger, credit_ledger,
  support_tickets, billing_history, feature_flags,
  api_keys, sync_operations, reminder_templates,
  reminder_logs, learning_memory, reports, bill_scans

Changes:
  - Universal: all records now use {workspaceId, kind, id} pattern
  - All entity schemas standardized in ENTITY_SCHEMAS
  - Soft delete (deletedAt) enforced across all records
  - Nested payload validation via normalize_record_payload()
```

## 2. Upcoming Schema Changes (Planned)

| Version | Planned Changes | Status |
|---------|----------------|--------|
| v1.1.0 | HR/Employee dedicated collections (employees, departments, designations) | Planned |
| v1.2.0 | Leave & Attendance (attendance_records, leave_requests) | Planned |
| v1.3.0 | Project management (projects, tasks, timesheets) | Planned |
| v1.4.0 | Recruitment (requisitions, candidates, offers) | Planned |
| v1.5.0 | Marketing campaigns (campaigns, segments, templates) | Planned |
| v2.0.0 | PostgreSQL CDC pipeline for reporting | Planned |

## 3. Migration Compatibility

| From Version | To Version | Breaking? | Notes |
|-------------|-----------|-----------|-------|
| v0.1–0.2 | v0.3+ | No | Additive WMS fields |
| v0.3 | v0.4 | No | Additive manufacturing collections |
| v0.4 | v0.5 | No | Additive banking collections |
| v0.5 | v0.6 | No | Additive compliance fields |
| v0.6 | v0.7 | No | Additive QMS |
| v0.7 | v0.8 | No | Additive payroll |
| v0.8 | v0.9 | No | Additive platform auth |
| v0.9 | v1.0 | No | All additive (new kinds + collections) |

No breaking changes to date — all migrations have been additive.

---

*End of Chapter 13: Schema Version History*  
*End of Volume 4: Database Design & ERD*

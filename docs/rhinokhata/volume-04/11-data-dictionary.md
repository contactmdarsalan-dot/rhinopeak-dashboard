# Chapter 11: Data Dictionary & Cross-Reference

> **Volume 4:** Database Design & ERD  
> **Chapter:** 11 of 13  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Collection Inventory

| # | Collection | Type | Documents | Entity Kinds | Primary Access Pattern |
|---|-----------|------|-----------|-------------|----------------------|
| 1 | `workspaces` | Dedicated | 1 per workspace | — | `{ id: 1 }` |
| 2 | `users` | Dedicated | N per workspace | — | `{ workspaceId, email }` |
| 3 | `roles` | Dedicated | 5-20 per workspace | — | `{ workspaceId, slug }` |
| 4 | `sessions` | Dedicated | N per user | — | `{ accessTokenHash }` |
| 5 | `password_reset_tokens` | Dedicated | 0-N per user | — | `{ tokenHash }` |
| 6 | `settings` | Dedicated | 1 per workspace | — | `{ workspaceId }` |
| 7 | `platform_admins` | Dedicated | 1-10 platform-wide | — | `{ email }` |
| 8 | `platform_sessions` | Dedicated | N per admin | — | `{ accessTokenHash }` |
| 9 | `platform_feature_flags` | Dedicated | 10-50 platform-wide | — | `{ name }` |
| 10 | `payment_sessions` | Dedicated | N | — | `{ transactionUuid }` |
| 11 | `device_tokens` | Dedicated | 1 per device | — | `{ tokenHash }` |
| 12 | `accounts` | Dedicated | ~50-200 per workspace | — | `{ workspaceId, accountId }` |
| 13 | `journal_entries` | Dedicated | 100K+ per workspace | — | `{ workspaceId, journalId }` |
| 14 | `cost_centers` | Dedicated | 5-50 per workspace | — | `{ workspaceId, costCenterId }` |
| 15 | `budgets` | Dedicated | 1-20 per workspace | — | `{ workspaceId, budgetId }` |
| 16 | `purchase_orders` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 17 | `supplier_invoices` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 18 | `gdns_dispatch` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 19 | `fx_rates` | Dedicated | N per workspace | — | `{ workspaceId, currency }` |
| 20 | `fx_revaluations` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 21 | `ecl_provisions` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 22 | `bad_debt_writeoffs` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 23 | `fixed_assets` | Dedicated | 10-500 per workspace | — | `{ workspaceId, id }` |
| 24 | `depreciation_runs` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 25 | `payroll_runs` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 26 | `manufacturing_entries` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 27 | `adjusting_entries` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 28 | `sales_orders` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 29 | `sales_invoices` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 30 | `inventory_adjustments` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 31 | `bank_statements` | Dedicated | N per workspace | — | `{ workspaceId, statementId }` |
| 32 | `grns` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 33 | `gdns` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 34 | `work_centers` | Dedicated | 3-50 per workspace | — | `{ workspaceId, id }` |
| 35 | `boms` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 36 | `routings` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 37 | `work_orders` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 38 | `batch_records` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 39 | `standard_cost_cards` | Dedicated | N per workspace | — | `{ workspaceId, id }` |
| 40 | `checkout_sessions` | Dedicated | N | — | `{ workspaceId, id }` |
| 41 | `records` | **Polymorphic** | Bulk of data | 40+ kinds | `{ workspaceId, kind, id }` |

## 2. Entity Kind Cross-Reference by Module

| Volume 2 Module | records.kind Values | Dedicated Collections |
|----------------|-------------------|----------------------|
| 01 — Auth | — | `users`, `roles`, `sessions`, `password_reset_tokens`, `platform_admins` |
| 02 — Multi-tenancy | — | `workspaces`, `settings`, `platform_feature_flags` |
| 04 — Settings | — | `settings` |
| 05 — CRM | `customers`, `suppliers`, `parties`, `party_ledger`, `credit_ledger` | — |
| 06 — Sales | `sales`, `money_movements` | `sales_orders`, `sales_invoices` |
| 07 — POS | `sales` (with POS-specific fields) | `checkout_sessions` |
| 09 — Purchasing | `purchases`, `suppliers` | `purchase_orders`, `supplier_invoices` |
| 10 — Inventory | `inventory`, `inventory_categories`, `inventory_movements` | `inventory_adjustments` |
| 11 — WMS | `warehouses`, `zones`, `aisles`, `bins` | — |
| 12 — Barcode | (barcode field on `inventory` payload) | — |
| 13 — Manufacturing | — | `work_centers`, `boms`, `routings`, `work_orders`, `batch_records` |
| 14 — Costing | `cost_layers` | `standard_cost_cards` |
| 15 — MRP | `procurement_proposals` | — |
| 16 — QMS | `qc_tickets` | — |
| 17 — Accounting | `journal_entries`, `money_movements`, `cash_bank_accounts` | `accounts`, `journal_entries`, `cost_centers`, `budgets`, `adjusting_entries` |
| 18 — Banking | `cash_bank_accounts`, `money_movements` | `bank_statements`, `bank_feed_connections`, `reconciliation_rules` |
| 19 — Payroll | — | `payroll_runs` |
| 20 — Fixed Assets | — | `fixed_assets`, `depreciation_runs` |
| 21 — Budgeting | — | `budgets`, `cost_centers` |
| 22 — HR | — | (in `users`, plus dedicated planned) |
| 24 — Recruitment | — | (separate dedicated planned) |
| 25 — Projects | (planned) | — |
| 26 — Helpdesk | `support_tickets` | — |
| 28 — Marketing | — | (planned) |
| 29 — Notifications | `notifications` | `device_tokens` |
| 30 — Reports | `reports` | — |
| 32 — API | `api_keys` | — |
| 33 — Security | `audit_logs` | — |
| 34 — Nepal Compliance | `e_invoice_logs`, `forex_valuations` | `fx_rates`, `fx_revaluations` |
| 35 — Audit | `audit_logs` | — |

## 3. Field Type Dictionary

| Type | MongoDB BSON | Python | Usage |
|------|-------------|--------|-------|
| string | String | str | Names, codes, IDs, email, phone |
| decimal | Number (Decimal128) | Decimal | Monetary amounts, quantities, rates |
| integer | Number (Int32) | int | Counts, years, version numbers |
| boolean | Boolean | bool | Flags, toggles |
| ISODate | Date | datetime | Timestamps, dates |
| object | Object | dict | Addresses, nested configs |
| array | Array | list | Line items, operations, entries |
| null | Null | None | Optional fields |

## 4. Common Field Patterns

| Pattern | Used In | Description |
|---------|---------|-------------|
| `id` | All entities | Business key (e.g., "SALE-0042", "CUS-001") |
| `workspaceId` | All tenant-scoped docs | Shard key + tenant isolation |
| `createdAt` | All documents | ISO timestamp of creation |
| `updatedAt` | All documents | ISO timestamp of last update |
| `deletedAt` | `records` collection | Soft delete timestamp |
| `kind` | `records` collection | Entity type discriminator |
| `status` | Stateful entities | Workflow state (draft, confirmed, etc.) |
| `payload.*` | `records` collection | Entity-specific fields |
| `denormalized name` | Cross-refs | `customer.name`, `productName` copied onto child doc |

---

*End of Chapter 11: Data Dictionary & Cross-Reference*

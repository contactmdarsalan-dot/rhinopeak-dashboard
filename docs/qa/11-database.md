# Database Validation Checklist — RhinoKhata Cloud ERP

## Collections

- [ ] `workspaces` collection exists
- [ ] `users` collection exists
- [ ] `sessions` collection exists
- [ ] `roles` collection exists
- [ ] `records` collection exists
- [ ] `settings` collection exists
- [ ] `platform_admins` collection exists
- [ ] `platform_sessions` collection exists
- [ ] `platform_feature_flags` collection exists
- [ ] `audits` collection exists
- [ ] `device_tokens` collection exists
- [ ] `billing_history` collection exists
- [ ] `_dummy` collection exists (schema audit collection)
- [ ] No unexpected top-level collections present

## Indexes

- [ ] Compound index `workspaceId+kind+id` exists on `records`
- [ ] Compound index `workspaceId+kind+updatedAt` exists on `records`
- [ ] Unique index `workspaceId+kind+id` enforces uniqueness on `records`
- [ ] Unique index `tokenHash` exists on `sessions`
- [ ] Unique index `tokenHash` enforces uniqueness on `sessions`
- [ ] Partial index on `sync_operationKey` exists (non-null values only)
- [ ] Index `workspaceId` exists on `users`
- [ ] Index `workspaceId` exists on `roles`
- [ ] Index `workspaceId` exists on `audits`
- [ ] Index `workspaceId` exists on `settings`
- [ ] Index `workspaceId` exists on `device_tokens`
- [ ] Index `email` unique exists on `platform_admins`
- [ ] Index `featureFlag_key` unique exists on `platform_feature_flags`
- [ ] Index `billing_workspaceId+period` compound exists on `billing_history`
- [ ] TTL index on `sessions.expiresAt` auto-expires expired sessions
- [ ] All indexes have background:true build option
- [ ] No unused indexes detected (query explain analysis)

## Data Integrity

- [ ] No `records` with `workspaceId` referencing nonexistent workspace
- [ ] No `users` with `workspaceId` referencing nonexistent workspace
- [ ] No `sessions` with `workspaceId` referencing nonexistent workspace
- [ ] No `roles` with `workspaceId` referencing nonexistent workspace
- [ ] No `audits` with `workspaceId` referencing nonexistent workspace
- [ ] No `device_tokens` with `workspaceId` referencing nonexistent workspace
- [ ] No `settings` with `workspaceId` referencing nonexistent workspace
- [ ] Deleting a product cascades to remove related stock movements
- [ ] Deleting a product cascades to remove related movements
- [ ] Deleting a party cascades to nullify customerId on related sales
- [ ] Deleting a workspace cascades to remove all child records
- [ ] Deleting a user removes associated sessions
- [ ] `sale.customerId` references a valid `party` record in same workspace
- [ ] `movement.productId` references a valid `product` record in same workspace
- [ ] `journal.entries[].accountId` references a valid account in same workspace

## Schema Validation

- [ ] All required fields present per `ENTITY_SCHEMAS` for `workspace`
- [ ] All required fields present per `ENTITY_SCHEMAS` for `user`
- [ ] All required fields present per `ENTITY_SCHEMAS` for `session`
- [ ] All required fields present per `ENTITY_SCHEMAS` for `role`
- [ ] All required fields present per `ENTITY_SCHEMAS` for `record`
- [ ] All required fields present per `ENTITY_SCHEMAS` for `setting`
- [ ] All required fields present per `ENTITY_SCHEMAS` for `audit`
- [ ] All required fields present per `ENTITY_SCHEMAS` for `platform_admin`
- [ ] All required fields present per `ENTITY_SCHEMAS` for `platform_session`
- [ ] No extra undocumented fields in any collection
- [ ] `id` field is always type `string`
- [ ] `stock` / `quantity` fields are always type `number`
- [ ] `createdAt` / `updatedAt` fields are valid ISO 8601 strings
- [ ] `email` fields match email regex pattern
- [ ] `phone` fields match phone regex pattern if present
- [ ] Boolean fields are actual boolean type, not string or number
- [ ] Array fields contain elements of expected type
- [ ] Nested objects match their sub-schema definition
- [ ] Enum fields contain only allowed values

## Audit Trail

- [ ] Every document CREATE creates an audit record
- [ ] Every document UPDATE creates an audit record
- [ ] Every document DELETE creates an audit record
- [ ] Audit record contains `workspaceId`
- [ ] Audit record contains `userName`
- [ ] Audit record contains `action` (create/update/delete)
- [ ] Audit record contains `module` (inventory/sales/accounts/etc.)
- [ ] Audit record contains `detail` with changed fields summary
- [ ] Audit `createdAt` timestamp is within 5 seconds of actual mutation
- [ ] Audit records are immutable (no updates allowed)
- [ ] Batch operations generate one audit per affected document
- [ ] Authentication events (login/logout) generate audit records

## Transactions

- [ ] Journal entry total `debit === credit` invariant holds
- [ ] Creating a sale decrements product stock atomically
- [ ] Voiding a sale restores product stock atomically
- [ ] Stock movement updates product `currentStock` atomically
- [ ] Transfer between warehouses updates both source and destination stock atomically
- [ ] Creating a purchase order increments expected stock
- [ ] Receiving a purchase order increments actual stock atomically
- [ ] Payment reconciliation updates both invoice and payment status atomically
- [ ] Invoice generation snapshots line-item prices correctly
- [ ] Discount application preserves original unit price in records

## Edge Cases

- [ ] Null values in optional fields are accepted and queryable
- [ ] Empty arrays for `items`, `entries`, `tags` are valid
- [ ] String fields exceeding 1000 characters are handled
- [ ] String fields exceeding 10000 characters are handled
- [ ] Special characters (`<`, `>`, `&`, `'`, `"`) in name fields are stored without corruption
- [ ] Unicode Devanagari/Nepali text in business names is stored and retrieved correctly
- [ ] Emoji characters in description/notes fields are handled
- [ ] Negative stock values are rejected (or handled per business logic)
- [ ] Zero-quantity line items are handled
- [ ] Extremely large numbers (>10^12) in monetary fields do not lose precision
- [ ] Decimal values with >4 decimal places are rounded per currency precision
- [ ] Concurrent writes to same document do not cause data loss (optimistic locking)

## Test DB Cleanup

- [ ] Test databases are dropped after each test suite run
- [ ] Test databases are dropped after each test file run
- [ ] No cross-test data leakage between parallel test runs
- [ ] `_dummy` collection is cleaned up after schema audit tests
- [ ] Test workspace IDs do not collide with production patterns
- [ ] Test database names are prefixed with `test_`
- [ ] Integration tests use isolated database instances
- [ ] Teardown hooks execute even on test failure

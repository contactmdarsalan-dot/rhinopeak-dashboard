# RhinoKhata Business Dashboard - MongoDB Data Model

This document describes the current MongoDB collections used by the Django API. Tenant data is scoped by `workspaceId`; the SaaS platform portal uses separate platform admin collections.

```mermaid
erDiagram
    workspaces ||--o{ businesses : owns
    workspaces ||--o{ roles : defines
    workspaces ||--|| settings : configures
    workspaces ||--o{ users : contains
    workspaces ||--o{ records : stores
    roles ||--o{ users : assigned_to
    users ||--o{ sessions : creates
    users ||--o{ password_reset_tokens : requests
    platform_admins ||--o{ platform_sessions : creates

    workspaces {
        string id PK
        string name
        string category
        string address
        string country
        string timezone
        string locale
        string plan
        string billingCycle
        string status
        string subscriptionStatus
        string trialEndsAt
        string planStartedAt
        string ownerUserId FK
        string createdAt
        string updatedAt
    }

    businesses {
        string id PK
        string workspaceId FK
        string name
        string category
        string address
        string phone
        string email
        string taxId
        string currency
        boolean isPrimary
        string createdAt
        string updatedAt
    }

    roles {
        string id PK
        string workspaceId FK
        string name
        string slug
        string description
        boolean systemRole
        json permissions
        string createdBy
        string createdAt
        string updatedAt
    }

    users {
        string id PK
        string workspaceId FK
        string roleId FK
        string name
        string email
        string emailNormalized
        string role
        string status
        string lastActive
        string phone
        string avatarUrl
        string locale
        boolean isEmailVerified
        string invitedBy
        string lastLoginAt
        string passwordSalt
        string passwordHash
        string createdAt
        string updatedAt
    }

    settings {
        string workspaceId PK
        string businessName
        string currency
        string language
        string timezone
        string fiscalYearStart
        string dateFormat
        string numberFormat
        number taxRate
        string invoicePrefix
        string receiptFooter
        string defaultPaymentMethod
        boolean compactTables
        boolean lowStockAlerts
        boolean dailySalesSummary
        boolean newCustomerSignup
        boolean twoFactorEnabled
        boolean scheduledReports
    }

    records {
        string id PK
        string workspaceId FK
        string kind
        json payload
        string createdAt
        string updatedAt
        string deletedAt
    }

    sessions {
        string accessTokenHash PK
        string refreshTokenHash
        string userId FK
        string expiresAt
        string refreshExpiresAt
        string userAgent
        string ipAddress
        string createdAt
        string revokedAt
    }

    password_reset_tokens {
        string id PK
        string userId FK
        string tokenHash
        string requestedIp
        string expiresAt
        string createdAt
        string usedAt
    }

    platform_admins {
        string id PK
        string name
        string email
        string emailNormalized
        string role
        string status
        string lastActive
        string phone
        json permissions
        string lastLoginAt
        string passwordSalt
        string passwordHash
        string createdBy
        string createdAt
        string updatedAt
    }

    platform_sessions {
        string accessTokenHash PK
        string adminId FK
        string expiresAt
        string userAgent
        string ipAddress
        string createdAt
        string revokedAt
    }
```

Record payload kinds are `sales`, `customers`, `inventory`, `inventory_movements`, `reports`, `audit_logs`, `billing_history`, `feature_flags`, `support_tickets`, and the advanced ERP kinds listed below.

## Advanced ERP Record Kinds (Phase 1-7)

All stored in the `records` collection with kind discriminator:

| Kind | Schema | Phase | Description |
|---|---|---|---|
| `warehouses` | warehouse | 2 | Multi-tier warehouse hierarchy |
| `zones` | zone | 2 | Warehouse zones (storage, picking, quarantine, etc.) |
| `aisles` | aisle | 2 | Aisle locations within zones |
| `bins` | bin | 2 | Individual bins with capacity and barcode |
| `qc_tickets` | qcTicket | 3 | Quality control inspection tickets |
| `cost_layers` | costLayer | 4 | FIFO cost layer tracking for AVCO/FIFO valuation |
| `procurement_proposals` | procurementProposal | 1 | AI-generated predictive procurement proposals |
| `bank_feed_connections` | bankFeedConnection | 5 | Live bank feed connections (MT940, Open Banking, NCHL) |
| `reconciliation_rules` | reconciliationRule | 5 | Fuzzy matching rules for auto-reconciliation |
| `e_invoice_logs` | eInvoiceLog | 6 | E-invoice dispatch queue (Nepal IRD, India GST, UAE VAT) |
| `forex_valuations` | forexValuation | 6 | Unrealized foreign exchange gain/loss valuations |
| `work_order_labors` | workOrderLabor | 7 | Employee time clock entries per work order |
| `machine_run_logs` | machineRunLog | 7 | Machine runtime/downtime logs against work orders |

## Extended Payload Attributes

- **Inventory (extended)**: `movingAverageCost`, `costLayers[]`, `defaultBinId`, `storageType`, `leadTimeDays`, `maxStock`
- **Inventory Movement (extended)**: `fromBinId`, `toBinId`, `costLayerId`, `batchId`
- **Inventory Batch (extended)**: `qcStatus` (quarantined/approved/rejected/partial)
- **GRN (extended)**: `qcStatus`, `quarantineBinId`
- **Work Order (extended)**: `laborEntries[]`, `machineEntries[]`, `actualLaborCost`, `actualOverheadCost`, `totalMachineHours`

## Backend Services (New)

| Service | File | Endpoints |
|---|---|---|
| WMS | `wms_service.py` | `/wms/warehouses`, `/wms/zones`, `/wms/aisles`, `/wms/bins`, `/wms/allocate` |
| QC Gatekeeping | `qc_gate_service.py` | `/qc/tickets`, `/qc/dashboard` |
| Enhanced Costing | `costing_enhanced_service.py` | `/costing/avco/*`, `/costing/fifo/*`, `/costing/summary/*` |
| Procurement Engine | `procurement_engine_service.py` | `/procurement/analyze/*`, `/procurement/generate`, `/procurement/proposals/*` |
| Bank Feeds | `bank_feed_service.py` | `/bank-feeds/connections`, `/bank-feeds/parse-mt940`, `/bank-feeds/auto-reconcile/*` |
| E-Invoice & Forex | `e_invoice_service.py` | `/einvoice/queue`, `/einvoice/logs`, `/forex/calculate`, `/forex/summary` |
| Labor Tracking | `labor_tracking_service.py` | `/labor/clock-in`, `/labor/clock-out/*`, `/labor/machine-runs`, `/labor/work-order-cost/*` |

Run `GET /api/schema/audit` to verify required collections and required payload fields in the active MongoDB database.

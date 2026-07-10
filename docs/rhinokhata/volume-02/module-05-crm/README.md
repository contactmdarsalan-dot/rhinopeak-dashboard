# Module 05: CRM & Customer Management

> **Volume 2:** Complete SRS  
> **Module:** 05 of 35  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 01 (Auth), Module 02 (Multi-tenancy)

---

## 1. Description & Purpose

The CRM module manages customer relationships, sales pipeline, customer segmentation, purchase history, and credit management. It unifies customer and supplier data under a single "Party" concept while providing CRM-specific features for customer engagement.

## 2. Functional Requirements

### 2.1 Customer Profile

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CRM-001 | Create customer with name, phone, email, address, billing/shipping address | P0 |
| RK-REQ-CRM-002 | Customer PAN/VAT number stored for invoicing | P0 |
| RK-REQ-CRM-003 | Customer tags for segmentation and filtering | P1 |
| RK-REQ-CRM-004 | Credit limit per customer (zero = no credit) | P1 |
| RK-REQ-CRM-005 | Customer notes (internal, not visible to customer) | P1 |
| RK-REQ-CRM-006 | Duplicate detection by phone/email on creation | P1 |
| RK-REQ-CRM-007 | Customer status: active, inactive, blocked | P1 |

### 2.2 Customer Segmentation

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CRM-010 | Auto-segmentation: VIP, Regular, Occasional, At-Risk | P1 |
| RK-REQ-CRM-011 | VIP: top 10% by revenue in last 12 months | P1 |
| RK-REQ-CRM-012 | At-Risk: no purchase in 90+ days, previously active | P1 |
| RK-REQ-CRM-013 | Manual override of auto-segmentation | P2 |
| RK-REQ-CRM-014 | Segment-based filtering in customer list | P1 |

### 2.3 Purchase History

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CRM-020 | Customer purchase timeline (all sales, reverse chronological) | P0 |
| RK-REQ-CRM-021 | Lifetime value (LTV) calculation | P1 |
| RK-REQ-CRM-022 | Repeat purchase count and frequency | P1 |
| RK-REQ-CRM-023 | Average order value per customer | P1 |
| RK-REQ-CRM-024 | Last purchase date and amount | P1 |

### 2.4 Credit Management

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CRM-030 | Credit sale creates credit ledger entry | P0 |
| RK-REQ-CRM-031 | Payment received updates credit ledger | P0 |
| RK-REQ-CRM-032 | Credit limit enforcement: warn/block at configurable threshold | P1 |
| RK-REQ-CRM-033 | Credit aging report (0-30, 31-60, 61-90, 90+ days) | P1 |
| RK-REQ-CRM-034 | Credit balance visible on customer profile | P0 |

### 2.5 Unified Party Concept

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-CRM-040 | Party is unified record: Customer, Supplier, or Both | P1 |
| RK-REQ-CRM-041 | Customer records auto-create Party record | P1 |
| RK-REQ-CRM-042 | Supplier records auto-create Party record | P1 |
| RK-REQ-CRM-043 | Party ledger shows transactions from both sales and purchases | P1 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-CRM-001 | Customer creation requires minimum: name + phone or email |
| RK-BR-CRM-002 | Credit limit check runs on every new sale for credit customers |
| RK-BR-CRM-003 | If credit sale exceeds limit, show warning (configurable block) |
| RK-BR-CRM-004 | Segmentation recalculated nightly via scheduled job |
| RK-BR-CRM-005 | Duplicate check on phone number prevents accidental duplicates |

## 4. Data Requirements

### Customer Entity

| Field | Type | Rules |
|-------|------|-------|
| id | string (UUID) | PK |
| workspaceId | string | FK |
| name | string | Required |
| email | string | Optional, unique within workspace |
| phone | string | Required, unique within workspace |
| address | object | Street, city, state, zip |
| billingAddress | object | May differ from address |
| shippingAddress | object | May differ from address |
| pan | string | Optional |
| creditLimit | decimal | 0 = no credit |
| balance | decimal | Current outstanding |
| segment | enum | VIP, Regular, Occasional, At-Risk |
| tags | string[] | Free-form |
| priceLevelId | string | FK to price level |
| totalSpent | decimal | Computed, cached |
| totalOrders | int | Computed, cached |
| lastPurchaseDate | datetime | Computed |
| createdAt | datetime | Auto |

### Party Entity

| Field | Type |
|-------|------|
| id | string (UUID) |
| workspaceId | string |
| name | string |
| type | enum (Customer, Supplier, Both) |
| phone | string |
| email | string |
| pan | string |
| openingBalance | decimal |
| creditLimit | decimal |
| dueDays | int |
| balance | decimal |

## 5. UI Requirements

### Pages

| Page | Route | Description |
|------|-------|-------------|
| Customer List | /customers | Searchable, filterable list with segment badges |
| Customer Detail | /customers/:id | Profile, purchase history, credit ledger |
| Party List | /parties | Unified customer+supplier view |
| Party Ledger | /parties/:id/ledger | Transaction history |

### Customer List UI

```
┌──────────────────────────────────────────────────────────┐
│ 🔍 Search customers...    [Segment ▼] [Export] [+ New]    │
├──────────┬────────┬────────┬──────┬────────┬─────────────┤
│ Name     │ Phone  │ Segment│ Spent│ Balance│ Last Order  │
├──────────┼────────┼────────┼──────┼────────┼─────────────┤
│ Hari     │ 98...  │ 🟢 VIP │₹5.2L │ ₹0    │ 2 days ago  │
│ Sita     │ 97...  │ 🔵 Reg │₹1.8L │₹12K   │ 15 days ago │
│ Ram      │ 98...  │ 🟡 Occ │₹45K  │ ₹0    │ 45 days ago │
│ Gita     │ 98...  │ 🔴 Risk│₹12K  │₹5K    │ 120 days ago│
└──────────┴────────┴────────┴──────┴────────┴─────────────┘
```

## 6. Reports

| Report | Description |
|--------|-------------|
| Customer List | All customers with segment, total spent, balance, last order |
| Credit Aging | Outstanding by age bucket (0-30, 31-60, 61-90, 90+) |
| Customer LTV | Lifetime value ranking |
| Segment Summary | Count and revenue by segment |
| Repeat Customer Rate | Repeat vs. new customer ratio over time |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Sales | Customer selection, credit check, auto-party ledger update |
| Accounting | Customer balance reflected in AR control account |
| Reminders | Customer balance triggers payment reminders |
| Reports | Customer metrics in dashboard KPIs |

---

## Related Documentation
- **API**: [CRM & Customer Management APIs](../../volume-05/04-crm-sales-apis.md)
- **Database**: [Schema Reference](../../volume-04/05-crm-collections.md)
- **UI**: [Screen Designs](../../volume-06/04-module-page-designs.md)
- **SRS**: [Module CRM & Customer Management](./README.md) (this document)

---

---

## Related Documentation
- **API**: [CRM & Customer Management APIs](../../volume-05/04-crm-sales-apis.md)
- **Database**: [Schema Reference](../../volume-04/05-crm-collections.md)
- **UI**: [Screen Designs](../../volume-06/04-module-page-designs.md)
- **SRS**: [Module CRM & Customer Management](./README.md) (this document)

---

*End of Module 05: CRM & Customer Management*

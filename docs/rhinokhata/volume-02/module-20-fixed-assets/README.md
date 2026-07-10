# Module 20: Fixed Assets

> **Volume 2:** Complete SRS  
> **Module:** 20 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 17 (Accounting)

---

## 1. Description & Purpose

The Fixed Assets module manages the full asset lifecycle: acquisition, capitalization, depreciation (multiple methods), revaluation, impairment, disposal, and reporting. Supports asset categorization, location tracking, barcode tagging, and insurance management.

## 2. Functional Requirements

### 2.1 Asset Master

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-FAS-001 | Asset creation: name, code, category, description, location | P0 |
| RK-REQ-FAS-002 | Asset categories: Buildings, Machinery, Vehicles, Furniture, Computers, Land, Leasehold | P0 |
| RK-REQ-FAS-003 | Asset acquisition: purchase date, cost, vendor, PO reference | P0 |
| RK-REQ-FAS-004 | Asset tagging: barcode/QR tag generation | P1 |
| RK-REQ-FAS-005 | Asset location tracking (department, floor, room) | P1 |
| RK-REQ-FAS-006 | Asset custodian assignment (employee responsible) | P1 |

### 2.2 Depreciation

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-FAS-010 | Straight Line Method: (cost - salvage) / useful life | P0 |
| RK-REQ-FAS-011 | Written Down Value (declining balance): fixed % per year | P1 |
| RK-REQ-FAS-012 | Sum of Years Digits method | P2 |
| RK-REQ-FAS-013 | Units of Production method | P2 |
| RK-REQ-FAS-014 | Depreciation schedule: yearly/monthly breakdown | P0 |
| RK-REQ-FAS-015 | Partial year depreciation (pro-rata in acquisition year) | P1 |
| RK-REQ-FAS-016 | Depreciation posting to GL: Dr. Depreciation Expense, Cr. Accum. Depreciation | P0 |
| RK-REQ-FAS-017 | Monthly depreciation batch run | P1 |

### 2.3 Revaluation & Impairment

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-FAS-020 | Asset revaluation: new value with revaluation surplus/deficit | P1 |
| RK-REQ-FAS-021 | Revaluation surplus to Revaluation Reserve (equity) | P1 |
| RK-REQ-FAS-022 | Impairment recognition: carrying value > recoverable amount | P2 |
| RK-REQ-FAS-023 | Revaluation/impairment history log | P1 |

### 2.4 Disposal

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-FAS-030 | Asset disposal: sale, scrapping, donation, theft | P1 |
| RK-REQ-FAS-031 | Disposal proceeds and gain/loss calculation | P1 |
| RK-REQ-FAS-032 | Disposal journal: remove asset, accum. depreciation, record gain/loss | P1 |
| RK-REQ-FAS-033 | Disposal approval workflow | P2 |

### 2.5 Insurance & Maintenance

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-FAS-040 | Insurance policy per asset: insurer, coverage, premium, expiry | P2 |
| RK-REQ-FAS-041 | Maintenance schedule and log per asset | P2 |
| RK-REQ-FAS-042 | Asset warranty tracking | P2 |

### 2.6 Reporting

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-FAS-050 | Fixed Asset Register: all assets with cost, dep, NBV | P0 |
| RK-REQ-FAS-051 | Depreciation Schedule: yearly depreciation per asset | P0 |
| RK-REQ-FAS-052 | Asset Movement Report: additions, disposals, transfers | P1 |
| RK-REQ-FAS-053 | NBV by category/location | P1 |
| RK-REQ-FAS-054 | Asset age analysis | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-FAS-001 | Asset cost capitalized at acquisition; depreciation starts next month |
| RK-BR-FAS-002 | NBV = cost - accumulated depreciation |
| RK-BR-FAS-003 | Asset fully depreciated when NBV = salvage value |
| RK-BR-FAS-004 | Disposal removes asset and accum depreciation; gain/loss to P&L |
| RK-BR-FAS-005 | Revaluation updates asset cost to fair value |
| RK-BR-FAS-006 | Depreciation method change effective from next period |
| RK-BR-FAS-007 | Monthly depreciation batch creates journal entries per asset category |

## 4. Data Requirements

### FixedAsset Entity

| Field | Type |
|-------|------|
| id | string |
| workspaceId | string |
| code | string |
| name | string |
| categoryId | string |
| acquisitionDate | datetime |
| originalCost | decimal |
| salvageValue | decimal |
| usefulLifeYears | int |
| depreciationMethod | enum (SL, WDV, SYD, UnitsProd) |
| depreciationRate | decimal (for WDV) |
| bookValue | decimal (computed) |
| accumulatedDepreciation | decimal (computed) |
| netBookValue | decimal (computed) |
| status | enum (active, disposed, sold, scrapped) |
| location | string |
| custodianId | string |
| glAssetAccountId | string |
| glDepreciationAccountId | string |
| glAccumDepAccountId | string |

### DepreciationScheduleLine

| Field | Type |
|-------|------|
| id | string |
| assetId | string |
| periodYear | int |
| periodMonth | int |
| depreciationAmount | decimal |
| bookValueAtStart | decimal |
| bookValueAtEnd | decimal |
| posted | boolean |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Fixed Assets Dashboard | /fixed-assets |
| Asset List | /fixed-assets/assets |
| Asset Detail | /fixed-assets/assets/:id |
| Asset Categories | /fixed-assets/categories |
| Depreciation Schedule | /fixed-assets/depreciation |
| Revaluation | /fixed-assets/revaluation |
| Disposal | /fixed-assets/disposal |
| Asset Reports | /fixed-assets/reports |
| Asset Settings | /fixed-assets/settings |

## 6. Reports

| Report | Description |
|--------|-------------|
| Fixed Asset Register | All assets with cost, dep, NBV |
| Depreciation Schedule | Per-asset monthly/yearly depreciation |
| Asset Movement | Additions, disposals, transfers |
| NBV by Category | Net book value grouped by category |
| Asset Age Analysis | Asset count by age bracket |
| Depreciation Projection | Future depreciation by year |
| Insurance Due | Assets with expiring insurance |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| Accounting | Depreciation journal, acquisition/disposal entries |
| Purchasing | Asset acquisition from PO |
| Barcode | Asset tag generation and scanning |
| Banking | Asset purchase payment tracking |

---

## Related Documentation
- **API**: [Fixed Assets APIs](../../volume-05/08-hr-payroll-fixed-assets-apis.md)
- **SRS**: [Module Fixed Assets](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Fixed Assets APIs](../../volume-05/08-hr-payroll-fixed-assets-apis.md)
- **SRS**: [Module Fixed Assets](./README.md) (this document)

---

*End of Module 20: Fixed Assets*

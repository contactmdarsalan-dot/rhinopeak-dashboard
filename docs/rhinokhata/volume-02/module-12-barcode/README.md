# Module 12: Barcode

> **Volume 2:** Complete SRS  
> **Module:** 12 of 35  
> **Est. Pages:** 15  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** Module 10 (Inventory)

---

## 1. Description & Purpose

The Barcode module provides barcode generation, scanning, and label printing capabilities across the system. It supports multiple symbologies (Code128, EAN-13, UPC-A, QR), custom label design, and scanner integration for fast data entry.

## 2. Functional Requirements

### 2.1 Barcode Generation

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BAR-001 | Barcode generation for products using internal SKU or GTIN | P0 |
| RK-REQ-BAR-002 | Symbology support: Code128, EAN-13, UPC-A, QR Code | P0 |
| RK-REQ-BAR-003 | Barcode can be regenerated (with audit) | P1 |
| RK-REQ-BAR-004 | GS1-compliant barcode generation | P2 |

### 2.2 Label Printing

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BAR-010 | Print barcode labels from product list | P0 |
| RK-REQ-BAR-011 | Custom label template: fields (name, price, barcode, SKU), size, layout | P1 |
| RK-REQ-BAR-012 | Batch label printing for multiple products | P1 |
| RK-REQ-BAR-013 | Support for thermal label printers (ZPL-compatible) | P1 |
| RK-REQ-BAR-014 | Print QR labels for bins/locations in WMS | P2 |

### 2.3 Barcode Scanning

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BAR-020 | Barcode scan for product lookup | P0 |
| RK-REQ-BAR-021 | Barcode scan for inventory count | P0 |
| RK-REQ-BAR-022 | Barcode scan for bin verification (WMS) | P1 |
| RK-REQ-BAR-023 | Scanner support via keyboard wedge, USB, Bluetooth | P0 |
| RK-REQ-BAR-024 | Mobile camera barcode scanning | P1 |

### 2.4 Barcode in Operations

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BAR-030 | POS: scan product at checkout | P0 |
| RK-REQ-BAR-031 | GRN: scan product on receipt | P0 |
| RK-REQ-BAR-032 | Picking: scan bin + product to confirm pick | P1 |
| RK-REQ-BAR-033 | Transfer: scan product for bin-to-bin move | P1 |
| RK-REQ-BAR-034 | Cycle count: scan product to begin count | P1 |

### 2.5 QR Code

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-BAR-040 | QR code generation for products (linking to product page) | P1 |
| RK-REQ-BAR-041 | QR code for bin locations | P1 |
| RK-REQ-BAR-042 | QR code for batch/lot traceability | P2 |
| RK-REQ-BAR-043 | Custom QR payload (URL, text, vCard) | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-BAR-001 | Barcode unique per product variant |
| RK-BR-BAR-002 | SKU auto-generated if not provided, using product code + attribute logic |
| RK-BR-BAR-003 | GTIN-14 for trade items, GTIN-13 for retail |
| RK-BR-BAR-004 | Barcode format validated in real-time during scan |
| RK-BR-BAR-005 | Multiple barcodes can be associated (old/new, internal/retail) |

## 4. Data Requirements

### ProductBarcode Entity

| Field | Type |
|-------|------|
| id | string |
| productId | string |
| barcode | string (unique) |
| symbology | enum (code128, ean13, upca, qr) |
| type | enum (primary, secondary, retail, internal) |
| isActive | boolean |

### LabelTemplate Entity

| Field | Type |
|-------|------|
| id | string |
| name | string |
| width | decimal (mm) |
| height | decimal (mm) |
| fields | array of LabelField |
| zplTemplate | string (ZPL code) |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Barcode Settings | /barcode/settings |
| Label Templates | /barcode/label-templates |
| Print Labels | /barcode/print |
| Barcode Lookup | /barcode/lookup |
| Scan History | /barcode/scan-history |

## 6. Integration Points

| Module | Integration |
|--------|-------------|
| Inventory | Product barcode generation and scanning |
| POS | Barcode scan at checkout |
| WMS | Bin and product scanning for all operations |
| Purchasing | GRN scanning |
| Manufacturing | BOM component scanning for staging |
| Mobile App | Camera-based barcode scanning |

---

## Related Documentation
- **API**: [Barcode & Scanning APIs](../../volume-05/14-wms-barcode-apis.md)
- **Database**: [Schema Reference](../../volume-04/11-data-dictionary.md)
- **SRS**: [Module Barcode & Scanning](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Barcode & Scanning APIs](../../volume-05/14-wms-barcode-apis.md)
- **Database**: [Schema Reference](../../volume-04/11-data-dictionary.md)
- **SRS**: [Module Barcode & Scanning](./README.md) (this document)

---

*End of Module 12: Barcode*

# Module 12: Barcode & Scanning

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M12 |
| **Status** | Draft v1.0 |
| **Priority** | P1 — High |
| **Dependencies** | [Module 10 — Inventory], [Module 11 — WMS] |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Barcode module provides barcode generation, scanning, and label printing for products, bins, and documents. Scanners (hardware or camera-based) are used across inventory, POS, and warehouse operations.

---

## 2. Functional Requirements

### FR-01: Barcode Generation
- Generate barcodes for: products, bins, batch numbers, POs, GRNs, work orders
- Supported symbologies: EAN-13, Code 128, QR Code
- API endpoint returns barcode image (PNG/SVG)

### FR-02: Barcode Scanning
- Scan by: camera (mobile), USB scanner, Bluetooth scanner
- Actions triggered on scan:
  - **Product scan:** Open product detail, add to cart/shipment
  - **Bin scan:** Show bin contents
  - **PO scan:** Open PO for receiving
  - **Work order scan:** Open work order

### FR-03: Label Printing
- Print product labels (name, SKU, price, barcode)
- Print bin labels (bin code, barcode)
- Configurable label templates
- Multiple label sizes (2×1, 3×2, 4×6 inches)
- Print to Zebra or generic thermal label printers

### FR-04: Scan Events Log
- Log all scan events (who, what, when, where)
- Track scan-based workflows (receiving, picking, shipping, cycle counting)

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Each product has one primary barcode (EAN-13). Additional barcodes allowed as alternates. |
| BR-02 | Barcode uniqueness enforced per workspace. |
| BR-03 | Scan events are logged with user, timestamp, and geo-coordinates (mobile). |

---

## 4. Data Model

### `barcodes` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `barcode` | String (unique) |
| `entityType` | "product" | "bin" | "batch" | "document" |
| `entityId` | ObjectId |

### `scan_events` Collection

| Field | Type |
|---|---|
| `workspaceId` | ObjectId |
| `userId` | ObjectId |
| `barcode` | String |
| `entityType` | String |
| `entityId` | ObjectId |
| `action` | String |
| `location` | GeoJSON (optional) |
| `scannedAt` | DateTime |

---

*End of Module 12 — Barcode & Scanning*

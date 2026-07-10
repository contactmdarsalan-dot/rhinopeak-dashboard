# Chapter 14: WMS & Barcode APIs

> **Volume 5:** API Documentation  
> **Chapter:** 14 of 20  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Warehouse Hierarchy

### GET /api/v1/wms/warehouses

List warehouses with pagination.

**Response (200):**
```json
{
  "data": [
    {
      "id": "WH-001",
      "name": "Main Warehouse",
      "code": "MAIN",
      "address": "New Road, Kathmandu",
      "inCharge": "Ram Sharma",
      "isActive": true,
      "zoneCount": 4,
      "binCount": 120,
      "createdAt": "2026-01-15T00:00:00Z"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 3, "totalPages": 1 }
}
```

### POST /api/v1/wms/warehouses

```json
{
  "name": "Godown 2",
  "code": "GDN2",
  "address": "Ring Road, Lalitpur",
  "inCharge": "Sita Poudel"
}
```

### GET /api/v1/wms/warehouses/{warehouseId}/zones

### POST /api/v1/wms/warehouses/{warehouseId}/zones

```json
{
  "name": "Storage Zone A",
  "code": "STR-A",
  "zoneType": "storage"
}
```

`zoneType` enum: `receiving`, `storage`, `picking`, `shipping`, `quarantine`.

### GET /api/v1/wms/warehouses/{warehouseId}/zones/{zoneId}/aisles

### POST /api/v1/wms/warehouses/{warehouseId}/zones/{zoneId}/aisles/{aisleId}/bins

```json
{
  "name": "A1-Shelf-01",
  "code": "A1-SH-01",
  "binType": "shelf",
  "capacity": { "maxWeight": 500, "maxItems": 50, "unit": "kg" },
  "barcode": "BIN-A1-SH-01"
}
```

---

## 2. Stock at Bin Level

### GET /api/v1/wms/bin-stock

**Query Parameters:** `?warehouseId=WH-001&productId=PROD-001&binId=BIN-001`

```json
{
  "data": [
    {
      "binId": "BIN-001",
      "binCode": "A1-SH-01",
      "productId": "PROD-001",
      "productName": "Steel Pipe 2\"",
      "quantity": 150,
      "reserved": 20,
      "available": 130,
      "batchNo": "BATCH-001",
      "expiryDate": "2027-06-15"
    }
  ]
}
```

### POST /api/v1/wms/bin-transfers

```json
{
  "sourceBinId": "BIN-001",
  "targetBinId": "BIN-002",
  "productId": "PROD-001",
  "quantity": 20,
  "reason": "Reorganize fast-movers near shipping"
}
```

---

## 3. Putaway Strategies

### GET /api/v1/wms/putaway-strategies

### POST /api/v1/wms/putaway-strategies

```json
{
  "name": "Fast Movers Near Shipping",
  "strategyType": "velocity",
  "productCategoryIds": ["CAT-001"],
  "config": {
    "preferredZone": "shipping",
    "fallbackZone": "storage"
  },
  "isDefault": false
}
```

### POST /api/v1/wms/putaway/suggest

Suggest bin for incoming stock based on putaway strategy.

```json
{
  "productId": "PROD-001",
  "quantity": 100,
  "warehouseId": "WH-001"
}
```

**Response:**
```json
{
  "data": {
    "suggestedBinId": "BIN-015",
    "suggestedBinCode": "SHP-A-03",
    "strategy": "velocity",
    "confidence": "high"
  }
}
```

---

## 4. Picking & Packing

### POST /api/v1/wms/pick-lists/generate

Generate pick list from sales orders.

```json
{
  "orderIds": ["SALE-2026-0042", "SALE-2026-0043"],
  "pickType": "batch"
}
```

### GET /api/v1/wms/pick-lists/{pickListId}

### PATCH /api/v1/wms/pick-lists/{pickListId}/items/{itemId}

Confirm picked quantity.

```json
{
  "actualQuantity": 95,
  "binId": "BIN-015"
}
```

---

## 5. Cycle Counting

### POST /api/v1/wms/cycle-counts

```json
{
  "warehouseId": "WH-001",
  "zoneId": "ZONE-001",
  "countType": "bin",
  "binIds": ["BIN-001", "BIN-002"]
}
```

### GET /api/v1/wms/cycle-counts/{countId}

### POST /api/v1/wms/cycle-counts/{countId}/entries

```json
{
  "binId": "BIN-001",
  "productId": "PROD-001",
  "expectedQuantity": 150,
  "actualQuantity": 148
}
```

### POST /api/v1/wms/cycle-counts/{countId}/approve

Approve count and auto-adjust stock.

---

## 6. Barcode Generation

### POST /api/v1/barcodes/generate

```json
{
  "productId": "PROD-001",
  "symbology": "code128",
  "quantity": 100
}
```

**Response:**
```json
{
  "data": {
    "barcode": "SP-2IN-001",
    "symbology": "code128",
    "imageUrl": "https://storage.rhinokhata.com/barcodes/SP-2IN-001.png",
    "format": "png"
  }
}
```

### GET /api/v1/barcodes/labels/print

**Query Parameters:** `?productIds=PROD-001,PROD-002&templateId=TPL-001`

Returns ZPL or PDF label stream.

---

## 7. Barcode Scanning

### POST /api/v1/barcodes/scan

```json
{
  "barcode": "SP-2IN-001",
  "scannerId": "SCN-001",
  "context": { "entityType": "product", "operation": "lookup" }
}
```

**Response:**
```json
{
  "data": {
    "productId": "PROD-001",
    "productName": "Steel Pipe 2\"",
    "sku": "SP-2IN",
    "sellingPrice": 850.00,
    "stockQuantity": 500
  }
}
```

---

*End of Chapter 14: WMS & Barcode APIs*

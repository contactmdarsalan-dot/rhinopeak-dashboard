# Chapter 07: Manufacturing & MRP APIs

> **Volume 5:** API Documentation  
> **Chapter:** 07 of 20  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Bills of Materials (BOM)

### GET /api/v1/manufacturing/boms

### POST /api/v1/manufacturing/boms

```json
{
  "productId": "PROD-001",
  "productName": "Steel Chair",
  "components": [
    { "componentId": "PROD-002", "componentName": "Steel Pipe 2\"", "sku": "SP-2IN", "quantity": 2, "scrapPercent": 2, "unit": "meter" },
    { "componentId": "PROD-003", "componentName": "Chair Foam", "sku": "FOAM-01", "quantity": 1, "scrapPercent": 0, "unit": "piece" },
    { "componentId": "PROD-004", "componentName": "Paint Black", "sku": "PNT-BLK", "quantity": 0.5, "scrapPercent": 5, "unit": "liter" }
  ],
  "notes": "Standard chair configuration"
}
```

### GET /api/v1/manufacturing/boms/{bomId}/cost-rollup

Calculate standard cost from components.

```json
{
  "data": {
    "productName": "Steel Chair",
    "materialCost": 1360.00,
    "laborCost": 450.00,
    "overheadCost": 350.00,
    "totalCost": 2160.00,
    "breakdown": [
      { "component": "Steel Pipe 2\"", "qty": 2, "rate": 580.00, "amount": 1160.00 },
      { "component": "Chair Foam", "qty": 1, "rate": 150.00, "amount": 150.00 },
      { "component": "Paint Black", "qty": 0.5, "rate": 100.00, "amount": 50.00 },
      { "component": "Labor (Cutting)", "hours": 0.5, "rate": 400.00, "amount": 200.00 },
      { "component": "Labor (Welding)", "hours": 0.25, "rate": 600.00, "amount": 150.00 },
      { "component": "Overhead @ 20%", "percent": 20, "amount": 350.00 }
    ]
  }
}
```

---

## 2. Work Centers

### GET /api/v1/manufacturing/work-centers

### POST /api/v1/manufacturing/work-centers

```json
{
  "name": "Cutting Bay",
  "code": "CUT-01",
  "department": "Production",
  "location": "Factory Floor A",
  "capacityPerShift": 500,
  "capacityUnit": "units"
}
```

---

## 3. Routings

### GET /api/v1/manufacturing/routings

### POST /api/v1/manufacturing/routings

```json
{
  "productId": "PROD-001",
  "operations": [
    { "operationNo": 10, "operationName": "Cut to Size", "workCenterId": "WC-001", "setupTime": 30, "runTime": 5, "queueTime": 15 },
    { "operationNo": 20, "operationName": "Weld Frame", "workCenterId": "WC-002", "setupTime": 45, "runTime": 8, "queueTime": 10 },
    { "operationNo": 30, "operationName": "Paint", "workCenterId": "WC-003", "setupTime": 20, "runTime": 3, "queueTime": 30 }
  ]
}
```

---

## 4. Work Orders

### GET /api/v1/manufacturing/work-orders

### POST /api/v1/manufacturing/work-orders

```json
{
  "productId": "PROD-001",
  "productName": "Steel Chair",
  "bomId": "BOM-001",
  "routingId": "RTG-001",
  "quantity": 100,
  "scheduledStart": "2026-07-20T08:00:00Z",
  "scheduledEnd": "2026-07-25T17:00:00Z"
}
```

**Response (201):**
```json
{
  "data": {
    "id": "WO-2026-0042",
    "orderNo": "WO-2026-0042",
    "status": "draft",
    "materialShortages": [],
    "totalSetupTime": 95,
    "totalRunTime": 1600,
    "estimatedCompletion": "2026-07-25T17:00:00Z"
  }
}
```

### POST /api/v1/manufacturing/work-orders/{woId}/confirm

Check material availability and confirm.

### POST /api/v1/manufacturing/work-orders/{woId}/start

Start production.

### PATCH /api/v1/manufacturing/work-orders/{woId}/operations/{opNo}

Update operation status.

```json
{
  "status": "completed",
  "actualSetup": 25,
  "actualRun": 480,
  "operatorId": "EMP-001",
  "qcResult": "pass"
}
```

### POST /api/v1/manufacturing/work-orders/{woId}/complete

Complete work order. Produces finished goods, consumes raw materials.

---

## 5. Batch Records

### GET /api/v1/manufacturing/batch-records

### POST /api/v1/manufacturing/batch-records/{woId}/batch

Create batch manufacturing record from work order.

---

## 6. OEE Dashboard

### GET /api/v1/manufacturing/oee

**Query Parameters:** `?workCenterId=WC-001&from=2026-07-01&to=2026-07-15`

```json
{
  "data": {
    "availability": 0.92,
    "performance": 0.88,
    "quality": 0.97,
    "oee": 0.785,
    "downtime": { "planned": 120, "unplanned": 45, "total": 165 },
    "goodUnits": 9500,
    "defectiveUnits": 300,
    "theoreticalCycleTime": 5.0,
    "actualCycleTime": 5.7
  }
}
```

---

## 7. MRP

### POST /api/v1/mrp/run

Trigger MRP run (async).

```json
{
  "horizonDays": 180,
  "sources": ["sales_orders", "safety_stock"]
}
```

**Response (202):**
```json
{
  "data": {
    "runId": "MRP-2026-0715-001",
    "status": "running",
    "estimatedCompletion": "30s"
  }
}
```

### GET /api/v1/mrp/runs/{runId}

Poll MRP run status.

```json
{
  "data": {
    "status": "completed",
    "productsProcessed": 1240,
    "proposalsGenerated": 87,
    "exceptions": 3,
    "proposals": {
      "purchase": 62,
      "manufacture": 25
    }
  }
}
```

### GET /api/v1/mrp/proposals

List procurement proposals.

```json
{
  "data": [
    {
      "id": "PROP-001",
      "productId": "PROD-002",
      "productName": "Steel Pipe 2\"",
      "proposalType": "purchase",
      "quantity": 6800,
      "requirementDate": "2026-07-25",
      "suggestedOrderDate": "2026-07-18",
      "status": "new",
      "demandSources": [
        { "source": "SO-2026-0050", "requiredQty": 3000 },
        { "source": "SO-2026-0051", "requiredQty": 2500 }
      ]
    }
  ]
}
```

### POST /api/v1/mrp/proposals/{proposalId}/accept

Accept a proposal (creates PO or WO).

---

*End of Chapter 07: Manufacturing & MRP APIs*

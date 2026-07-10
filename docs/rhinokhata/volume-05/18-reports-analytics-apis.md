# Chapter 18: Reports & Analytics APIs

> **Volume 5:** API Documentation  
> **Chapter:** 18 of 20  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Report Builder

### POST /api/v1/reports/build

Execute an ad-hoc report query.

```json
{
  "dataSource": "sales.orders",
  "columns": [
    { "field": "orderNo", "label": "Order #" },
    { "field": "customer.name", "label": "Customer" },
    { "field": "total", "label": "Total", "aggregation": "sum" },
    { "field": "createdAt", "label": "Date" }
  ],
  "filters": [
    { "field": "createdAt", "operator": "gte", "value": "2026-01-01" },
    { "field": "status", "operator": "in", "value": ["confirmed", "invoiced"] }
  ],
  "sort": [{ "field": "createdAt", "direction": "desc" }],
  "groupBy": ["customer.name"],
  "limit": 100
}
```

**Response:**
```json
{
  "data": {
    "columns": ["Order #", "Customer", "Total", "Date"],
    "rows": [
      ["INV-2026-0042", "Ram Steel Traders", 91247.50, "2026-07-15"],
      ["INV-2026-0043", "Hari Construction", 150000.00, "2026-07-16"]
    ],
    "totals": { "Total": 241247.50 },
    "rowCount": 2
  }
}
```

### POST /api/v1/reports/build/pivot

```json
{
  "dataSource": "sales.orders",
  "rows": ["customer.segment"],
  "columns": ["status"],
  "values": [{ "field": "total", "aggregation": "sum" }]
}
```

---

## 2. Pre-built Reports

### GET /api/v1/reports/prebuilt

List all pre-built reports.

### GET /api/v1/reports/prebuilt/{reportSlug}

Run a pre-built report.

**Query Parameters:** `?from=2026-01-01&to=2026-12-31&customerId=CUS-001`

**Example slugs:** `sales-summary`, `purchase-register`, `stock-valuation`, `profit-loss`, `balance-sheet`, `cash-flow`, `vat-return`, `party-aging`, `inventory-valuation`

---

## 3. Dashboards

### GET /api/v1/reports/dashboards

### POST /api/v1/reports/dashboards

```json
{
  "name": "Executive Dashboard",
  "description": "KPIs for management team",
  "widgets": [
    {
      "type": "kpi",
      "title": "Today Sales",
      "dataSource": "sales.orders",
      "aggregation": { "field": "total", "function": "sum" },
      "filter": { "field": "createdAt", "operator": "today" }
    },
    {
      "type": "bar_chart",
      "title": "Sales by Month",
      "dataSource": "sales.orders",
      "dimension": { "field": "createdAt", "bucket": "month" },
      "measure": { "field": "total", "aggregation": "sum" }
    },
    {
      "type": "pie_chart",
      "title": "Sales by Segment",
      "dataSource": "sales.orders",
      "dimension": "customer.segment",
      "measure": { "field": "total", "aggregation": "sum" }
    }
  ],
  "layout": { "columns": 3 },
  "autoRefreshInterval": 300
}
```

### GET /api/v1/reports/dashboards/{dashboardId}

### PATCH /api/v1/reports/dashboards/{dashboardId}

### DELETE /api/v1/reports/dashboards/{dashboardId}

---

## 4. Export

### POST /api/v1/reports/export

```json
{
  "reportConfig": {
    "dataSource": "sales.orders",
    "columns": [{ "field": "orderNo" }, { "field": "total" }]
  },
  "format": "excel",
  "filters": [{ "field": "createdAt", "operator": "gte", "value": "2026-01-01" }]
}
```

**Response:**
```json
{
  "data": {
    "exportId": "EXP-001",
    "status": "processing",
    "downloadUrl": null,
    "estimatedSize": "2.5 MB"
  }
}
```

### GET /api/v1/reports/exports/{exportId}

Poll until `status: "ready"`, then download.

---

## 5. Scheduled Reports

### GET /api/v1/reports/schedules

### POST /api/v1/reports/schedules

```json
{
  "name": "Weekly Sales Report",
  "reportConfig": { "dataSource": "sales.orders", "columns": [...] },
  "format": "pdf",
  "schedule": { "frequency": "weekly", "day": "monday", "time": "08:00", "timezone": "Asia/Kathmandu" },
  "recipients": [{ "email": "manager@example.com" }],
  "isActive": true
}
```

---

## 6. KPI Library

### GET /api/v1/reports/kpis

### POST /api/v1/reports/kpis

```json
{
  "name": "Monthly Revenue Target",
  "module": "sales",
  "metric": "total_revenue",
  "target": 5000000.00,
  "period": "monthly",
  "unit": "NPR",
  "isActive": true
}
```

### GET /api/v1/reports/kpis/overview

```json
{
  "data": [
    {
      "kpiId": "KPI-001",
      "name": "Monthly Revenue Target",
      "actual": 4250000.00,
      "target": 5000000.00,
      "percentage": 85.0,
      "trend": "up",
      "status": "warning"
    }
  ]
}
```

---

*End of Chapter 18: Reports & Analytics APIs*

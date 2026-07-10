# Chapter 8: Dashboard & Reports

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH08 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Dashboard Widget Registration

Plugins register dashboard widgets in `plugin.json`. The platform dynamically adds them to the user's dashboard.

### Widget Manifest Fields

```json
{
  "dashboardWidgets": [
    {
      "id": "inventory-low-stock",
      "title": "Low Stock Alerts",
      "description": "Products below minimum stock level",
      "size": "medium",
      "type": "list",
      "icon": "alert-triangle",
      "permission": "inventory.stock.view",
      "refreshInterval": 300,
      "defaultOrder": 1
    },
    {
      "id": "inventory-stock-value",
      "title": "Total Stock Value",
      "description": "Current inventory valuation",
      "size": "small",
      "type": "kpi",
      "icon": "dollar-sign",
      "permission": "inventory.stock.view",
      "refreshInterval": 600,
      "defaultOrder": 2
    },
    {
      "id": "inventory-top-products",
      "title": "Top Products by Value",
      "size": "large",
      "type": "chart",
      "chartType": "bar",
      "permission": "inventory.stock.view",
      "defaultOrder": 3
    }
  ]
}
```

### Widget Types

| Type | Size Options | Description |
|---|---|---|
| `kpi` | small | Single metric with label (e.g., "NPR 2.5M") |
| `chart` | medium, large | Chart (bar, line, pie, area) |
| `list` | medium, large | Item list with status indicators |
| `table` | large | Data table with columns |
| `metric` | small | Single number with trend arrow |

### Widget Data API

Each widget type expects a specific API response format:

**KPI Widget:**
```json
{
  "value": "NPR 2,450,000",
  "label": "Total Stock Value",
  "trend": "+5.2%",
  "trendDirection": "up",
  "icon": "package"
}
```

**List Widget:**
```json
{
  "items": [
    {"label": "Steel Rod 12mm", "value": "3 units", "status": "critical"},
    {"label": "PVC Pipe 2inch", "value": "12 units", "status": "warning"},
    {"label": "Brass Fitting", "value": "8 units", "status": "warning"}
  ],
  "total": 8
}
```

---

## 2. Report Registration

Reports are declared in the manifest and rendered by the platform's Report Engine.

### Report Manifest Fields

```json
{
  "reports": [
    {
      "id": "stock-valuation",
      "title": "Stock Valuation Report",
      "description": "Current stock levels with valuation at cost and selling price",
      "type": "financial",
      "icon": "file-text",
      "formats": ["pdf", "csv", "xlsx"],
      "permission": "inventory.report.view",
      "parameters": [
        {
          "id": "warehouse",
          "label": "Warehouse",
          "type": "select",
          "required": false
        },
        {
          "id": "category",
          "label": "Category",
          "type": "select",
          "required": false
        },
        {
          "id": "as_of_date",
          "label": "As of Date",
          "type": "date",
          "required": false,
          "default": "today"
        }
      ]
    },
    {
      "id": "movement-summary",
      "title": "Stock Movement Summary",
      "type": "operational",
      "formats": ["pdf", "csv"],
      "permission": "inventory.report.view",
      "parameters": [
        {
          "id": "from_date",
          "label": "From Date",
          "type": "date",
          "required": true
        },
        {
          "id": "to_date",
          "label": "To Date",
          "type": "date",
          "required": true
        }
      ]
    }
  ]
}
```

### Report Types

| Type | Color | Icon | Use Case |
|---|---|---|---|
| `financial` | Blue | dollar-sign | P&L, Balance Sheet, Valuation |
| `operational` | Green | bar-chart | Stock movements, production summary |
| `custom` | Gray | file-text | User-defined reports |

### Implementing Report Data Sources

Reports generate data via Python functions in `reports.py`:

```python
# plugins/inventory/reports.py
from rhinokhata.sdk import report

@report.data_source("stock-valuation")
def stock_valuation_report(workspace_id, parameters):
    """Generate stock valuation data."""
    products = Product.find_all_active(workspace_id)
    
    rows = []
    for p in products:
        rows.append({
            "sku": p.sku,
            "name": p.name,
            "category": p.category,
            "quantity": p.current_stock,
            "unit_cost": p.purchase_price,
            "total_cost": p.current_stock * p.purchase_price,
            "selling_price": p.selling_price,
            "total_value": p.current_stock * p.selling_price,
        })
    
    return {
        "title": "Stock Valuation Report",
        "generated_at": datetime.now(),
        "workspace_id": workspace_id,
        "summary": {
            "total_products": len(rows),
            "total_cost_value": sum(r["total_cost"] for r in rows),
            "total_sale_value": sum(r["total_value"] for r in rows),
        },
        "rows": rows,
    }


@report.data_source("movement-summary")
def movement_summary_report(workspace_id, parameters):
    """Generate stock movement summary for a date range."""
    from_date = parameters.get("from_date")
    to_date = parameters.get("to_date")
    
    movements = StockMovement.find_by_date_range(
        workspace_id, from_date, to_date
    )
    
    return {
        "title": f"Stock Movement Summary ({from_date} to {to_date})",
        "movements": [m.to_dict() for m in movements],
        "total_movements": len(movements),
    }
```

---

## 3. Scheduled Reports

Reports can be scheduled for automatic generation:

```json
{
  "cron": [
    {
      "id": "weekly-stock-report",
      "schedule": "0 8 * * 1",
      "task": "inventory.reports.weekly_stock_summary",
      "description": "Weekly stock valuation report"
    }
  ]
}
```

---

*End of Chapter 8 — Dashboard & Reports*

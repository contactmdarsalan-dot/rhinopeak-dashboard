# Chapter 9: Event System

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH09 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Event System enables inter-plugin communication via publish/subscribe. Plugins publish events when something happens, and other plugins subscribe to react. This decouples plugins — Inventory doesn't need to import Sales; it just listens for `sales.invoice.confirmed`.

---

## 2. Declaring Events in Manifest

```json
{
  "events": {
    "publishes": [
      "inventory.stock.updated",
      "inventory.product.created",
      "inventory.low_stock"
    ],
    "subscribes": [
      "purchasing.grn.confirmed",
      "sales.invoice.confirmed",
      "manufacturing.wo.completed"
    ]
  }
}
```

---

## 3. Publishing Events

```python
from rhinokhata.sdk import event

# Publish a simple event
event.publish("inventory.stock.updated", {
    "product_id": "prod_abc123",
    "new_quantity": 45,
    "warehouse_id": "wh_001",
})

# Publish with source reference
event.publish("inventory.low_stock", {
    "product_id": "prod_xyz",
    "product_name": "Steel Rod 12mm",
    "current_stock": 3,
    "min_stock": 10,
    "workspace_id": "ws_123",
}, source="inventory.tasks.check_low_stock")
```

### Event Payload Convention

```python
{
    # Always include:
    "workspace_id": "required",
    
    # Entity identifiers:
    "product_id": "...",       # Primary entity
    "customer_id": "...",      # Related entity
    
    # Business data:
    "quantity": 45,
    "amount": 15000.00,
    "status": "confirmed",
    
    # Metadata:
    "triggered_by": "user_abc",  # Who triggered it
    "source": "plugin.api"       # Which module published it
}
```

---

## 4. Subscribing to Events

### In `signals.py`:

```python
# plugins/inventory/signals.py
from rhinokhata.sdk import subscribe


@subscribe("sales.invoice.confirmed")
def on_sale_confirmed(data):
    """Deduct inventory when a sale is confirmed."""
    product_id = data["product_id"]
    quantity = data["quantity"]
    warehouse_id = data.get("warehouse_id")
    
    product = Product.find_by_id(data["workspace_id"], product_id)
    if product:
        product.current_stock -= quantity
        product.save()
        
        # Record movement
        StockMovement.create(
            workspace_id=data["workspace_id"],
            product_id=product_id,
            warehouse_id=warehouse_id,
            quantity=-quantity,
            type="sale",
            reference_type="sale",
            reference_id=data.get("invoice_id"),
        )
        
        # Check if we hit low stock
        if product.current_stock <= product.min_stock_level:
            event.publish("inventory.low_stock", {
                "product_id": product_id,
                "product_name": product.name,
                "current_stock": product.current_stock,
                "min_stock": product.min_stock_level,
                "workspace_id": data["workspace_id"],
            })


@subscribe("purchasing.grn.confirmed")
def on_grn_confirmed(data):
    """Add inventory when goods are received."""
    product_id = data["product_id"]
    quantity = data["accepted_quantity"]
    warehouse_id = data["warehouse_id"]
    
    product = Product.find_by_id(data["workspace_id"], product_id)
    if product:
        product.current_stock += quantity
        product.save()
        
        StockMovement.create(
            workspace_id=data["workspace_id"],
            product_id=product_id,
            warehouse_id=warehouse_id,
            quantity=quantity,
            type="purchase_receipt",
            reference_type="grn",
            reference_id=data.get("grn_id"),
            unit_cost=data.get("unit_cost", product.purchase_price),
        )
```

### Multiple Handlers

Multiple plugins can subscribe to the same event:

```
Event: sales.invoice.confirmed
  ├── Inventory Plugin → Deduct stock
  ├── Accounting Plugin → Post journal entry
  ├── Analytics Plugin → Update sales metrics
  └── Notification Plugin → Send confirmation email
```

---

## 5. Event Delivery Guarantees

| Guarantee | Current (Redis Pub/Sub) | Future (RabbitMQ) |
|---|---|---|
| **At-most-once** | ✅ Default | ❌ |
| **At-least-once** | ❌ | ✅ Planned |
| **Exactly-once** | ❌ | ❌ (not planned) |
| **Ordering** | Per-event type | Per-partition |
| **Retry on failure** | ❌ | ✅ + dead letter queue |
| **Persistence** | ❌ (lost on restart) | ✅ |

---

## 6. Event Catalog (Platform)

The platform itself publishes these events:

| Event | Triggered When |
|---|---|
| `platform.workspace.created` | New workspace registered |
| `platform.workspace.suspended` | Workspace past due |
| `platform.workspace.deleted` | Workspace removed |
| `platform.plugin.installed` | Plugin installed |
| `platform.plugin.upgraded` | Plugin version changed |
| `platform.plugin.uninstalled` | Plugin removed |

---

*End of Chapter 9 — Event System*

# Chapter 11: Data & Models

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH11 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

Plugins define their own data models using the SDK's base model class. Each plugin gets isolated database tables with automatic workspace scoping, audit trails, and migration support.

---

## 2. SDK Model Base

```python
from rhinokhata.sdk import Model, Field
from rhinokhata.sdk.fields import (
    CharField, IntegerField, FloatField, BooleanField,
    DateField, DateTimeField, JSONField, ForeignKey,
    ManyToManyField, ChoiceField,
)


class Product(Model):
    """Example model using SDK base class."""
    
    __tablename__ = "inventory_products"
    __plugin__ = "inventory"
    __audit_enabled__ = True
    __versioned__ = True
    
    sku = CharField(max_length=50, required=True, unique=True, index=True)
    name = CharField(max_length=255, required=True)
    description = TextField(required=False)
    category_id = ForeignKey("inventory_categories", required=False)
    purchase_price = FloatField(required=True, min=0)
    selling_price = FloatField(required=True, min=0)
    current_stock = IntegerField(default=0, min=0)
    min_stock_level = IntegerField(default=10, min=0)
    max_stock_level = IntegerField(required=False)
    unit = ChoiceField(choices=["piece", "kg", "meter", "liter", "box", "set"])
    is_active = BooleanField(default=True)
    barcode = CharField(max_length=100, required=False)
    attributes = JSONField(required=False, default=dict)
    created_at = DateTimeField(auto_now_add=True)
    updated_at = DateTimeField(auto_now=True)
```

### Field Reference

| Field | Python Type | DB Type |
|---|---|---|
| `CharField` | `str` | `VARCHAR` |
| `TextField` | `str` | `TEXT` |
| `IntegerField` | `int` | `INTEGER` |
| `FloatField` | `float` | `NUMERIC` |
| `BooleanField` | `bool` | `BOOLEAN` |
| `DateField` | `date` | `DATE` |
| `DateTimeField` | `datetime` | `TIMESTAMP` |
| `JSONField` | `dict/list` | `JSONB` |
| `ForeignKey` | `str` | `VARCHAR` (references) |
| `ManyToManyField` | `list[str]` | Junction table |
| `ChoiceField` | `str` | `VARCHAR` + CHECK |

---

## 3. Automatic Fields

Every model automatically inherits:

```python
class Model:
    id = CharField(primary_key=True, auto_generated=True)  # ULID
    workspace_id = CharField(required=True, indexed=True)
    created_by = CharField(required=True)
    updated_by = CharField(required=False)
    created_at = DateTimeField(auto_now_add=True)
    updated_at = DateTimeField(auto_now=True)
    is_deleted = BooleanField(default=False)
    deleted_at = DateTimeField(required=False)
```

- **Workspace isolation**: All queries are automatically scoped to `workspace_id`
- **Soft delete**: `delete()` sets `is_deleted = True` instead of removing rows
- **Audit trail**: `created_by`, `updated_by` tracked on every write

---

## 4. Query API

```python
# Find by ID
product = Product.find_by_id(workspace_id, "prod_abc123")

# Find with filters
products = Product.find(workspace_id, category="raw_material", is_active=True)

# Find with custom filter
products = Product.find(workspace_id, current_stock__lte=10, is_active=True)

# Get all
all_products = Product.find_all_active(workspace_id)

# Search
results = Product.search(workspace_id, "steel")

# Count
count = Product.count(workspace_id, category="finished_good")

# Aggregation
total_value = Product.aggregate(workspace_id, sum="current_stock * selling_price")

# Pagination
page = Product.paginate(workspace_id, page=1, per_page=25, order_by="name")
```

### Filter Operators

| Operator | Meaning |
|---|---|
| `__eq` | Equal (default) |
| `__ne` | Not equal |
| `__lt` | Less than |
| `__lte` | Less than or equal |
| `__gt` | Greater than |
| `__gte` | Greater than or equal |
| `__in` | In list |
| `__contains` | String contains (ILIKE) |
| `__startswith` | Starts with |
| `__endswith` | Ends with |

---

## 5. Migrations

Plugin migrations live in `migrations/` and run automatically on install/upgrade:

```
plugins/inventory/
└── migrations/
    ├── 0001_initial.py
    ├── 0002_add_batch_number.py
    └── 0003_add_price_history.py
```

Migration format:

```python
# migrations/0002_add_batch_number.py
from rhinokhata.sdk import Migration

class Migration0002(Migration):
    version = "0002"
    description = "Add batch number and expiry date to Product"
    dependencies = ["0001"]
    
    def up(self):
        self.add_column("inventory_products", "batch_number",
                        "VARCHAR(100)", nullable=True)
        self.add_column("inventory_products", "expiry_date",
                        "DATE", nullable=True)
        
        self.create_table("inventory_batches", {
            "id": "VARCHAR(26) PRIMARY KEY",
            "workspace_id": "VARCHAR(26) NOT NULL",
            "product_id": "VARCHAR(26) NOT NULL",
            "batch_number": "VARCHAR(100) NOT NULL",
            "quantity": "NUMERIC NOT NULL DEFAULT 0",
            "manufacturing_date": "DATE",
            "expiry_date": "DATE",
            "created_at": "TIMESTAMP DEFAULT NOW()",
        })
        self.add_index("inventory_batches",
                       ["workspace_id", "product_id"])
    
    def down(self):
        self.drop_column("inventory_products", "batch_number")
        self.drop_column("inventory_products", "expiry_date")
        self.drop_table("inventory_batches")
```

---

## 6. Model Relationships

```python
class Product(Model):
    """Product with relationships."""
    
    __tablename__ = "inventory_products"
    
    batch = ManyToManyField("inventory_batches")
    
    @property
    def category(self):
        """Lazy-load category."""
        if self.category_id:
            return ProductCategory.find_by_id(
                self.workspace_id, self.category_id
            )
        return None
    
    @property
    def movements(self):
        """Fetch related stock movements."""
        return StockMovement.find(
            self.workspace_id,
            product_id=self.id,
            order_by="-created_at",
            limit=50,
        )


class StockMovement(Model):
    __tablename__ = "inventory_stock_movements"
    __plugin__ = "inventory"
    
    product_id = ForeignKey("inventory_products", required=True)
    warehouse_id = ForeignKey("inventory_warehouses", required=True)
    quantity = FloatField(required=True)
    type = ChoiceField(choices=["purchase_receipt", "sale", "adjustment",
                                "transfer_in", "transfer_out", "production"])
    reference_type = CharField(max_length=50)
    reference_id = CharField(max_length=26, required=False)
    unit_cost = FloatField(required=True)
    notes = TextField(required=False)
```

---

## 7. Querying Across Plugins

Plugins access other plugins' data through the SDK query API:

```python
from rhinokhata.sdk import query

# Query from another plugin
invoices = query("accounting", "invoices").find(
    workspace_id,
    status="confirmed",
    date__gte="2026-01-01",
)

# Join across plugins
results = query("inventory", "products").join(
    query("accounting", "invoice_lines"),
    on="product_id",
).find(workspace_id, invoice__status="confirmed")
```

Cross-plugin queries require the other plugin to be installed and enabled.

---

*End of Chapter 11 — Data & Models*

# Chapter 12: Testing Plugins

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH12 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

Every plugin must include automated tests. The SDK provides a test harness for unit, integration, and end-to-end testing within the platform context.

---

## 2. Test Harness

```python
# plugins/inventory/tests/test_models.py
from rhinokhata.sdk.test import PluginTestCase


class ProductModelTest(PluginTestCase):
    plugin_id = "inventory"
    
    def setUp(self):
        self.workspace_id = self.create_workspace()
        self.category = self.create_model("inventory_categories", {
            "name": "Raw Material",
            "code": "RM",
        })
    
    def test_create_product(self):
        product = self.create_model("inventory_products", {
            "sku": "RM-STEEL-001",
            "name": "Steel Rod 12mm",
            "category_id": self.category.id,
            "purchase_price": 500.00,
            "selling_price": 650.00,
            "current_stock": 100,
            "min_stock_level": 20,
            "unit": "piece",
        })
        
        self.assertIsNotNone(product.id)
        self.assertEqual(product.sku, "RM-STEEL-001")
        self.assertEqual(product.current_stock, 100)
    
    def test_low_stock_detection(self):
        product = self.create_model("inventory_products", {
            "sku": "TEST-LOW-001",
            "name": "Test Low Stock Item",
            "purchase_price": 100.00,
            "selling_price": 150.00,
            "current_stock": 5,
            "min_stock_level": 10,
            "unit": "piece",
        })
        
        # Product with stock below min should be detected
        low_stock = Product.find_low_stock(self.workspace_id)
        self.assertIn(product.id, [p.id for p in low_stock])
    
    def test_product_deactivation(self):
        product = self.create_model("inventory_products", {
            "sku": "TEST-DEACTIVATE",
            "name": "To Deactivate",
            "purchase_price": 100.00,
            "selling_price": 150.00,
            "current_stock": 0,
            "unit": "piece",
            "is_active": True,
        })
        
        product.is_active = False
        product.save()
        
        active = Product.find_all_active(self.workspace_id)
        self.assertNotIn(product.id, [p.id for p in active])


class StockMovementTest(PluginTestCase):
    plugin_id = "inventory"
    
    def setUp(self):
        self.workspace_id = self.create_workspace()
        self.product = self.create_model("inventory_products", {
            "sku": "MOVEMENT-TEST",
            "name": "Movement Test",
            "purchase_price": 500.00,
            "selling_price": 650.00,
            "current_stock": 100,
            "unit": "piece",
        })
    
    def test_stock_movement_reduces_quantity(self):
        StockMovement.create(
            workspace_id=self.workspace_id,
            product_id=self.product.id,
            quantity=-10,
            type="sale",
            unit_cost=500.00,
        )
        
        self.product.refresh()
        self.assertEqual(self.product.current_stock, 90)
    
    def test_stock_movement_increases_quantity(self):
        StockMovement.create(
            workspace_id=self.workspace_id,
            product_id=self.product.id,
            quantity=50,
            type="purchase_receipt",
            unit_cost=520.00,
        )
        
        self.product.refresh()
        self.assertEqual(self.product.current_stock, 150)
```

---

## 3. Testing API Endpoints

```python
# plugins/inventory/tests/test_api.py
from rhinokhata.sdk.test import PluginAPITestCase


class ProductAPITest(PluginAPITestCase):
    plugin_id = "inventory"
    
    def setUp(self):
        self.workspace_id = self.create_workspace()
        self.authenticate()
    
    def test_list_products(self):
        self.create_model("inventory_products", {
            "sku": "API-TEST-1",
            "name": "API Test Product 1",
            "purchase_price": 100.00,
            "selling_price": 150.00,
            "current_stock": 10,
            "unit": "piece",
        })
        self.create_model("inventory_products", {
            "sku": "API-TEST-2",
            "name": "API Test Product 2",
            "purchase_price": 200.00,
            "selling_price": 300.00,
            "current_stock": 20,
            "unit": "piece",
        })
        
        response = self.client.get(f"/api/inventory/products",
                                   workspace_id=self.workspace_id)
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)
    
    def test_create_product(self):
        payload = {
            "sku": "NEW-PRODUCT",
            "name": "New Product",
            "purchase_price": 750.00,
            "selling_price": 999.00,
            "current_stock": 50,
            "unit": "piece",
        }
        
        response = self.client.post("/api/inventory/products",
                                    data=payload,
                                    workspace_id=self.workspace_id)
        
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["sku"], "NEW-PRODUCT")
    
    def test_permission_denied(self):
        """User without product.view permission gets 403."""
        self.authenticate(permissions=[])
        
        response = self.client.get(f"/api/inventory/products",
                                   workspace_id=self.workspace_id)
        
        self.assertEqual(response.status_code, 403)
```

---

## 4. Testing Events

```python
# plugins/inventory/tests/test_events.py
from rhinokhata.sdk.test import PluginTestCase
from unittest.mock import patch


class EventTest(PluginTestCase):
    plugin_id = "inventory"
    
    def setUp(self):
        self.workspace_id = self.create_workspace()
        self.product = self.create_model("inventory_products", {
            "sku": "EVENT-TEST",
            "name": "Event Test",
            "purchase_price": 100.00,
            "selling_price": 150.00,
            "current_stock": 5,
            "min_stock_level": 10,
            "unit": "piece",
        })
    
    @patch("rhinokhata.sdk.event.publish")
    def test_low_stock_event_published(self, mock_publish):
        """When stock drops below minimum, an event should fire."""
        StockMovement.create(
            workspace_id=self.workspace_id,
            product_id=self.product.id,
            quantity=-3,
            type="sale",
            unit_cost=100.00,
        )
        
        # Auto-check after save triggers low stock event
        mock_publish.assert_called_with(
            "inventory.low_stock",
            {
                "product_id": self.product.id,
                "product_name": self.product.name,
                "current_stock": 2,
                "min_stock": 10,
                "workspace_id": self.workspace_id,
            },
        )
    
    def test_event_subscriber_processes_correctly(self):
        """Simulate a sales.invoice.confirmed event."""
        from plugins.inventory.signals import on_sale_confirmed
        
        sale_data = {
            "product_id": self.product.id,
            "quantity": 5,
            "workspace_id": self.workspace_id,
            "invoice_id": "inv_123",
        }
        
        on_sale_confirmed(sale_data)
        
        self.product.refresh()
        self.assertEqual(self.product.current_stock, 0)
```

---

## 5. Testing Permissions

```python
# plugins/inventory/tests/test_permissions.py
from rhinokhata.sdk.test import PluginAPITestCase


class PermissionTest(PluginAPITestCase):
    plugin_id = "inventory"
    
    def test_required_permission_for_api(self):
        """Verify API endpoints require the declared permission."""
        endpoints = [
            ("GET", "/api/inventory/products", "inventory.product.view"),
            ("POST", "/api/inventory/products", "inventory.product.create"),
            ("PUT", "/api/inventory/products/{id}", "inventory.product.edit"),
            ("DELETE", "/api/inventory/products/{id}", "inventory.product.delete"),
            ("POST", "/api/inventory/stock/adjust", "inventory.stock.adjust"),
        ]
        
        for method, path, expected_perm in endpoints:
            perm = self.get_required_permission(method, path)
            self.assertEqual(perm, expected_perm,
                             f"{method} {path} requires {expected_perm}")
```

---

## 6. Running Tests

```bash
# Run all plugin tests
rhino test inventory

# Run specific test file
rhino test inventory --file test_models

# Run with coverage
rhino test inventory --coverage

# Run all plugins' tests
rhino test --all
```

---

## 7. Test Database Isolation

Each test case runs in a transaction that is rolled back after the test:

```python
class PluginTestCase:
    """Base test case for plugin tests."""
    
    def setUp(self):
        # Create isolated test database
        self.db = self.create_test_database()
        
        # Install plugin if needed
        if getattr(self, "install_plugin", True):
            self.install_plugin(self.plugin_id)
        
        # Start transaction
        self.transaction = self.db.begin()
    
    def tearDown(self):
        # Rollback all changes
        self.transaction.rollback()
        self.db.close()
```

---

## 8. Test Coverage Requirements

| Metric | Minimum | Target |
|---|---|---|
| Model methods | 90% | 95% |
| API endpoints | 80% | 90% |
| Lifecycle hooks | 100% | 100% |
| Subscribers | 80% | 90% |
| Overall | 80% | 90% |

---

*End of Chapter 12 — Testing Plugins*

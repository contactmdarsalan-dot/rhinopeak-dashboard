# Chapter 5: API Registration

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH05 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

Plugins register REST API routes using decorators from the SDK. Routes are automatically mounted at `/api/{workspace_id}/{plugin_id}/...` and inherit platform-level middleware (auth, rate limiting, audit logging, multi-tenancy).

---

## 2. Basic Route Registration

Routes are defined in `api.py` using decorators:

```python
# plugins/inventory/api.py
from rhinokhata.sdk import api, response


@api.get("/products", permission="inventory.product.view")
def list_products(request):
    """List all products for the current workspace."""
    page = int(request.query.get("page", 1))
    limit = min(int(request.query.get("limit", 50)), 100)
    products = Product.find(workspace_id=request.workspace_id)
    return response.paginated(products, page, limit, total=len(products))


@api.post("/products", permission="inventory.product.create")
def create_product(request):
    """Create a new product."""
    data = request.json
    product = Product(
        workspace_id=request.workspace_id,
        name=data["name"],
        sku=data.get("sku"),
        selling_price=data.get("selling_price", 0),
    )
    product.save()
    return response.created(product.to_dict())
```

### Route URL Structure

| Part | Example | Source |
|---|---|---|
| Base | `/api/` | Platform |
| Workspace | `{workspace_id}/` | Auth middleware |
| Plugin | `inventory/` | Plugin ID from manifest |
| Route | `products/` | Decorator path |
| **Full** | `/api/ws_abc123/inventory/products/` | |

### HTTP Methods

| Decorator | HTTP Method | Use Case |
|---|---|---|
| `@api.get(path)` | GET | Read/list resources |
| `@api.post(path)` | POST | Create resources |
| `@api.put(path)` | PUT | Full update |
| `@api.patch(path)` | PATCH | Partial update |
| `@api.delete(path)` | DELETE | Remove resources |

---

## 3. Route Parameters

URL path parameters use curly brace syntax:

```python
@api.get("/products/{product_id}", permission="inventory.product.view")
def get_product(request, product_id: str):
    product = Product.find_by_id(request.workspace_id, product_id)
    if not product:
        return response.not_found("Product not found")
    return response.ok(product.to_dict())


@api.get("/products/{product_id}/movements")
def list_product_movements(request, product_id: str):
    movements = StockMovement.find(product_id=product_id)
    return response.ok([m.to_dict() for m in movements])


@api.get("/warehouses/{warehouse_id}/stock")
def list_warehouse_stock(request, warehouse_id: str):
    items = StockLevel.find(warehouse_id=warehouse_id)
    return response.ok(items)
```

### Parameter Types

Parameters are extracted as strings by default. Type annotations are supported for basic types:

| Annotation | Behavior |
|---|---|
| `str` | Raw string (default) |
| `int` | Cast to integer (400 if invalid) |
| `float` | Cast to float (400 if invalid) |
| `bool` | `"true"`/`"1"` → True, `"false"`/`"0"` → False |

```python
@api.get("/products")
def list_products(request, page: int = 1, limit: int = 50):
    pass
```

---

## 4. Permission-Protected Routes

Routes can require specific permissions:

```python
# Any authenticated user
@api.get("/public-info")
def public_info(request):
    pass

# Requires specific permission
@api.get("/products", permission="inventory.product.view")
def list_products(request):
    pass

# Requires admin-level permission
@api.delete("/products/{id}", permission="inventory.product.delete")
def delete_product(request, id):
    pass
```

When a user lacks the required permission, the API returns:
```json
{
  "success": false,
  "error": "Permission denied",
  "code": "FORBIDDEN",
  "required_permission": "inventory.product.delete"
}
```

---

## 5. Request Object

The `request` object passed to every handler contains:

| Attribute | Type | Description |
|---|---|---|
| `method` | str | HTTP method |
| `path` | str | Request path |
| `query` | dict | Query parameters |
| `json` | dict | Parsed JSON body |
| `files` | dict | Uploaded files |
| `headers` | dict | Request headers |
| `workspace_id` | str | Current workspace |
| `user_id` | str | Current user ID |
| `user` | object | Current user (with role, permissions) |
| `role` | object | Current user's role |
| `ip_address` | str | Client IP |
| `user_agent` | str | User-Agent header |
| `correlation_id` | str | Request tracing ID |

---

## 6. Response Helpers

```python
# Success response
response.ok({"key": "value"})
# → {"success": true, "data": {"key": "value"}, "meta": {}}

# Created response
response.created({"id": "abc123"})
# → 201 {"success": true, "data": {"id": "abc123"}}

# Paginated response
response.paginated(items, page=1, limit=50, total=120)
# → {"success": true, "data": [...], "meta": {"page": 1, "limit": 50, "total": 120, "pages": 3}}

# Error response
response.error("Invalid SKU", code="INVALID_SKU")
# → 400 {"success": false, "error": "Invalid SKU", "code": "INVALID_SKU"}

# Not found response
response.not_found("Product not found")
# → 404 {"success": false, "error": "Product not found"}
```

---

## 7. Common Route Patterns

### CRUD Pattern

```python
@api.get("/products", permission="inventory.product.view")       # List
@api.post("/products", permission="inventory.product.create")    # Create
@api.get("/products/{id}", permission="inventory.product.view")  # Read
@api.put("/products/{id}", permission="inventory.product.edit")  # Update
@api.delete("/products/{id}", permission="inventory.product.delete")  # Delete
```

### Search & Filter

```python
@api.get("/products")
def list_products(request):
    filters = {}
    if request.query.get("category"):
        filters["category"] = request.query["category"]
    if request.query.get("search"):
        filters["$text"] = {"$search": request.query["search"]}
    if request.query.get("status"):
        filters["is_active"] = request.query["status"] == "active"
    # ...
```

### Bulk Operations

```python
@api.post("/products/bulk")
def bulk_create_products(request):
    results = {"created": 0, "errors": []}
    for item in request.json["items"]:
        try:
            Product.create(workspace_id=request.workspace_id, **item)
            results["created"] += 1
        except Exception as e:
            results["errors"].append({"item": item, "error": str(e)})
    return response.ok(results)


@api.post("/products/bulk-delete")
def bulk_delete_products(request):
    ids = request.json["ids"]
    Product.delete_many(workspace_id=request.workspace_id, ids=ids)
    return response.ok({"deleted": len(ids)})
```

---

*End of Chapter 5 — API Registration*

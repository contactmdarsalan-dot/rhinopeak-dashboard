"""Inventory plugin API routes."""

from rhinokhata.plugin_manager.sdk import api, response


@api.get("/products", permission="inventory.product.view")
def list_products(request):
    """List all products for the current workspace."""
    page = int(request.query.get("page", 1))
    limit = min(int(request.query.get("limit", 50)), 100)
    search = request.query.get("search", "")

    products = Product.find(
        workspace_id=request.workspace_id,
        search=search,
        page=page,
        limit=limit,
    )

    return response.paginated(
        items=[p.to_dict() for p in products["items"]],
        page=page,
        limit=limit,
        total=products["total"],
    )


@api.get("/products/{product_id}", permission="inventory.product.view")
def get_product(request, product_id: str):
    """Get a single product by ID."""
    product = Product.find_by_id(request.workspace_id, product_id)
    if not product:
        return response.not_found("Product not found")
    return response.ok(product.to_dict())


@api.post("/products", permission="inventory.product.create")
def create_product(request):
    """Create a new product."""
    data = request.json
    product = Product(
        workspace_id=request.workspace_id,
        name=data["name"],
        sku=data.get("sku"),
        category=data.get("category"),
        selling_price=data.get("selling_price", 0),
        purchase_price=data.get("purchase_price", 0),
        unit=data.get("unit", "pcs"),
        min_stock_level=data.get("min_stock_level", 0),
    )
    product.save()
    return response.created(product.to_dict())


@api.put("/products/{product_id}", permission="inventory.product.edit")
def update_product(request, product_id: str):
    """Update an existing product."""
    data = request.json
    product = Product.find_by_id(request.workspace_id, product_id)
    if not product:
        return response.not_found("Product not found")

    for key, value in data.items():
        if hasattr(product, key):
            setattr(product, key, value)

    product.save()
    return response.ok(product.to_dict())


@api.delete("/products/{product_id}", permission="inventory.product.delete")
def delete_product(request, product_id: str):
    """Soft-delete a product."""
    product = Product.find_by_id(request.workspace_id, product_id)
    if not product:
        return response.not_found("Product not found")

    if product.current_stock > 0:
        return response.error("Cannot delete product with positive stock", "STOCK_EXISTS")

    product.soft_delete()
    return response.ok({"deleted": True})


@api.get("/stock", permission="inventory.stock.view")
def get_stock_levels(request):
    """Get current stock levels for all products."""
    products = Product.find_all_active(request.workspace_id)
    stock_data = []

    for p in products:
        stock_data.append({
            "product_id": str(p.id),
            "name": p.name,
            "sku": p.sku,
            "current_stock": p.current_stock,
            "min_stock_level": p.min_stock_level,
            "status": "low" if p.current_stock <= p.min_stock_level else "ok",
        })

    return response.ok(stock_data)


@api.post("/stock/adjust", permission="inventory.stock.adjust")
def adjust_stock(request):
    """Manually adjust stock level for a product."""
    data = request.json
    product_id = data["product_id"]
    quantity = data["quantity"]  # Positive = increase, Negative = decrease
    reason = data.get("reason", "manual_adjustment")

    product = Product.find_by_id(request.workspace_id, product_id)
    if not product:
        return response.not_found("Product not found")

    product.current_stock += quantity
    product.save()

    # Record movement
    StockMovement.create(
        workspace_id=request.workspace_id,
        product_id=product_id,
        quantity=quantity,
        type="adjustment",
        reason=reason,
    )

    # Publish event
    from rhinokhata.plugin_manager.sdk import event
    event.publish("inventory.stock.updated", {
        "product_id": product_id,
        "new_stock": product.current_stock,
        "adjustment": quantity,
    })

    return response.ok(product.to_dict())


@api.get("/stock/movements", permission="inventory.stock.view")
def list_movements(request):
    """List stock movements with filtering."""
    page = int(request.query.get("page", 1))
    limit = min(int(request.query.get("limit", 50)), 100)
    product_id = request.query.get("product_id")

    movements = StockMovement.find(
        workspace_id=request.workspace_id,
        product_id=product_id,
        page=page,
        limit=limit,
    )

    return response.paginated(
        items=[m.to_dict() for m in movements["items"]],
        page=page,
        limit=limit,
        total=movements["total"],
    )


@api.get("/stock/low-stock", permission="inventory.stock.view")
def get_low_stock(request):
    """Get products below minimum stock level."""
    products = Product.find_low_stock(request.workspace_id)
    return response.ok([p.to_dict() for p in products])

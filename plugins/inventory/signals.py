"""Inventory plugin event handlers."""

from apps.rhinokhata.plugin_manager.sdk import event


def on_purchase_received(data: dict):
    """Handle purchasing.grn.confirmed — increase stock."""
    from .models import Product, StockMovement

    product = Product.find_by_id(data.get("product_id"))
    if product:
        quantity = data.get("quantity", 0)
        product.current_stock += quantity
        product.save()

        StockMovement.create(
            workspace_id=data.get("workspace_id"),
            product_id=product._id,
            quantity=quantity,
            type="purchase_receipt",
            reason=f"GRN confirmed: {data.get('grn_id', '')}",
            reference_type="grn",
            reference_id=data.get("grn_id"),
        )


def on_invoice_confirmed(data: dict):
    """Handle sales.invoice.confirmed — decrease stock."""
    from .models import Product, StockMovement

    product = Product.find_by_id(data.get("product_id"))
    if product:
        quantity = data.get("quantity", 0)
        product.current_stock -= quantity
        product.save()

        StockMovement.create(
            workspace_id=data.get("workspace_id"),
            product_id=product._id,
            quantity=-quantity,
            type="sale",
            reason=f"Invoice confirmed: {data.get('invoice_id', '')}",
            reference_type="invoice",
            reference_id=data.get("invoice_id"),
        )


def on_wo_completed(data: dict):
    """Handle manufacturing.wo.completed — add finished goods, consume raw materials."""
    from .models import Product, StockMovement

    workspace_id = data.get("workspace_id")
    produced_item = data.get("produced_item_id")
    produced_qty = data.get("produced_quantity", 0)
    consumed = data.get("consumed_materials", [])

    if produced_item:
        product = Product.find_by_id(produced_item)
        if product:
            product.current_stock += produced_qty
            product.save()

            StockMovement.create(
                workspace_id=workspace_id,
                product_id=product._id,
                quantity=produced_qty,
                type="manufacturing_output",
                reason=f"WO completed: {data.get('wo_id', '')}",
                reference_type="work_order",
                reference_id=data.get("wo_id"),
            )

    for mat in consumed:
        mat_id = mat.get("product_id")
        mat_qty = mat.get("quantity", 0)
        if mat_id:
            mat_product = Product.find_by_id(mat_id)
            if mat_product:
                mat_product.current_stock -= mat_qty
                mat_product.save()

                StockMovement.create(
                    workspace_id=workspace_id,
                    product_id=mat_product._id,
                    quantity=-mat_qty,
                    type="manufacturing_consumption",
                    reason=f"WO completed: {data.get('wo_id', '')}",
                    reference_type="work_order",
                    reference_id=data.get("wo_id"),
                )


def register_handlers():
    """Register event handlers for subscribed events."""
    from .plugin import PLUGIN_ID

    event.subscribe("purchasing.grn.confirmed", {
        "plugin_id": PLUGIN_ID,
        "handler": on_purchase_received,
    })
    event.subscribe("sales.invoice.confirmed", {
        "plugin_id": PLUGIN_ID,
        "handler": on_invoice_confirmed,
    })
    event.subscribe("manufacturing.wo.completed", {
        "plugin_id": PLUGIN_ID,
        "handler": on_wo_completed,
    })

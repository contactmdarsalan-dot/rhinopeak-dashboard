"""Inventory plugin data models."""

from datetime import datetime
from rhinokhata.plugin_manager.sdk import Model, Field


class Product(Model):
    """Product master record."""

    __collection__ = "inventory_products"

    workspace_id: str = Field(str, required=True, index=True)
    name: str = Field(str, required=True)
    sku: str = Field(str, index=True)
    barcode: str = Field(str, index=True, sparse=True)
    category: str = Field(str)
    description: str = Field(str)
    selling_price: float = Field(float, default=0)
    purchase_price: float = Field(float, default=0)
    wholesale_price: float = Field(float, default=0)
    unit: str = Field(str, default="pcs")
    current_stock: float = Field(float, default=0)
    min_stock_level: float = Field(float, default=0)
    max_stock_level: float = Field(float, default=0)
    reorder_point: float = Field(float, default=0)
    tax_rate: float = Field(float, default=13.0)
    hsn_code: str = Field(str)
    has_batch: bool = Field(bool, default=False)
    has_serial: bool = Field(bool, default=False)
    is_active: bool = Field(bool, default=True)
    image_url: str = Field(str)
    tags: list = Field(list, default=[])
    created_at: datetime = Field(datetime, auto_now_add=True)
    updated_at: datetime = Field(datetime, auto_now=True)
    created_by: str = Field(str)
    updated_by: str = Field(str)

    def to_dict(self):
        data = super().to_dict()
        data["stock_status"] = self._get_stock_status()
        data["stock_value"] = self.current_stock * self.purchase_price
        return data

    def _get_stock_status(self) -> str:
        if self.current_stock <= 0:
            return "out_of_stock"
        if self.current_stock <= self.min_stock_level:
            return "low"
        return "in_stock"


class StockMovement(Model):
    """Record of every stock change (event sourcing)."""

    __collection__ = "inventory_movements"

    workspace_id: str = Field(str, required=True, index=True)
    product_id: str = Field(str, required=True, index=True)
    warehouse_id: str = Field(str)
    quantity: float = Field(float, required=True)
    type: str = Field(str, required=True)
    reason: str = Field(str)
    reference_type: str = Field(str)
    reference_id: str = Field(str)
    batch_number: str = Field(str)
    unit_cost: float = Field(float, default=0)
    notes: str = Field(str)
    created_by: str = Field(str)
    created_at: datetime = Field(datetime, auto_now_add=True)


class ProductCategory(Model):
    """Hierarchical product categories."""

    __collection__ = "inventory_categories"

    workspace_id: str = Field(str, required=True, index=True)
    name: str = Field(str, required=True)
    parent_id: str = Field(str)
    description: str = Field(str)
    is_active: bool = Field(bool, default=True)
    order: int = Field(int, default=0)


class Batch(Model):
    """Batch/lot tracking for batch-tracked products."""

    __collection__ = "inventory_batches"

    workspace_id: str = Field(str, required=True, index=True)
    product_id: str = Field(str, required=True, index=True)
    batch_number: str = Field(str, required=True)
    manufacture_date: datetime = Field(datetime)
    expiry_date: datetime = Field(datetime)
    initial_quantity: float = Field(float, default=0)
    current_quantity: float = Field(float, default=0)
    purchase_price: float = Field(float, default=0)
    is_active: bool = Field(bool, default=True)
    created_at: datetime = Field(datetime, auto_now_add=True)

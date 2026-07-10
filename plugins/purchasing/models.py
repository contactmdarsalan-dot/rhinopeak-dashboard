"""
Purchasing — Data Models
==========================
Supplier:       Supplier/vendor master (wraps monolith create_supplier)
PurchaseOrder:  Purchase order with status workflow
Bill:           Supplier invoice / bill received
GRN:            Goods receipt note for receiving stock
PurchaseReturn: Debit note / purchase return to supplier
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model


# ── Supplier ─────────────────────────────────────────────

class Supplier(Model):
    """Supplier/vendor master record.

    Wraps the monolith create_supplier/update_supplier/delete_supplier
    services for synchronization.
    """

    __collection__ = "purchasing_suppliers"
    __search_fields__ = ["name", "email", "phone", "gstin", "contact_person"]

    name: str = Field(str, required=True)
    email: str = Field(str, default="")
    phone: str = Field(str, default="")
    alternate_phone: str = Field(str, default="")
    gstin: str = Field(str, default="")
    pan: str = Field(str, default="")
    contact_person: str = Field(str, default="")
    company: str = Field(str, default="")
    billing_address: str = Field(str, default="")
    shipping_address: str = Field(str, default="")
    city: str = Field(str, default="")
    state: str = Field(str, default="")
    pincode: str = Field(str, default="")
    country: str = Field(str, default="")
    payment_terms: str = Field(str, default="")  # immediate, net15, net30, net60
    credit_limit: float = Field(float, default=0.0)
    opening_balance: float = Field(float, default=0.0)
    current_balance: float = Field(float, default=0.0)
    tax_rate: float = Field(float, default=13.0)
    is_active: bool = Field(bool, default=True)
    tags: list = Field(list, default=[])
    notes: str = Field(str, default="")
    monolith_supplier_id: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Purchase Order ───────────────────────────────────────

class PurchaseOrder(Model):
    """Purchase order document.

    Status workflow: draft → sent → confirmed → partially_received → received → cancelled
    """

    __collection__ = "purchasing_orders"
    __search_fields__ = ["po_number", "supplier_name", "supplier_phone"]

    po_number: str = Field(str, default="")
    status: str = Field(str, default="draft")
    supplier_id: str = Field(str, default="")
    supplier_name: str = Field(str, default="")
    supplier_phone: str = Field(str, default="")
    supplier_gstin: str = Field(str, default="")
    order_date: str = Field(str, required=True)
    expected_delivery_date: str = Field(str, default="")
    items: list = Field(list, default=[])  # list of purchase line item dicts
    subtotal: float = Field(float, default=0.0)
    discount_amount: float = Field(float, default=0.0)
    tax_amount: float = Field(float, default=0.0)
    tax_rate: float = Field(float, default=13.0)
    shipping_charge: float = Field(float, default=0.0)
    total_amount: float = Field(float, default=0.0)
    received_amount: float = Field(float, default=0.0)
    billed_amount: float = Field(float, default=0.0)
    payment_status: str = Field(str, default="unpaid")  # unpaid, partial, paid
    notes: str = Field(str, default="")
    terms: str = Field(str, default="")
    shipping_address: str = Field(str, default="")
    delivery_instructions: str = Field(str, default="")
    monolith_purchase_id: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Bill / Supplier Invoice ─────────────────────────────

class Bill(Model):
    """Bill / supplier invoice received from a vendor.

    Linked to a purchase order (optional) or created directly.
    """

    __collection__ = "purchasing_bills"
    __search_fields__ = ["bill_number", "supplier_name", "supplier_gstin"]

    bill_number: str = Field(str, default="")
    status: str = Field(str, default="draft")  # draft, confirmed, paid, overdue, cancelled
    bill_date: str = Field(str, required=True)
    due_date: str = Field(str, default="")
    supplier_id: str = Field(str, required=True)
    supplier_name: str = Field(str, default="")
    supplier_gstin: str = Field(str, default="")
    purchase_order_id: str = Field(str, default="")
    purchase_order_number: str = Field(str, default="")
    items: list = Field(list, default=[])
    subtotal: float = Field(float, default=0.0)
    discount_amount: float = Field(float, default=0.0)
    tax_amount: float = Field(float, default=0.0)
    tax_rate: float = Field(float, default=13.0)
    shipping_charge: float = Field(float, default=0.0)
    total_amount: float = Field(float, default=0.0)
    amount_paid: float = Field(float, default=0.0)
    balance_due: float = Field(float, default=0.0)
    payment_method: str = Field(str, default="")
    payment_status: str = Field(str, default="unpaid")  # unpaid, partial, paid
    reference: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Goods Receipt Note (GRN) ────────────────────────────

class GRN(Model):
    """Goods receipt note.

    Documents the receipt of goods from a supplier against a purchase order.
    When confirmed, triggers stock updates in the inventory module.
    """

    __collection__ = "purchasing_grns"
    __search_fields__ = ["grn_number", "supplier_name", "po_number"]

    grn_number: str = Field(str, default="")
    status: str = Field(str, default="draft")  # draft, confirmed, cancelled
    grn_date: str = Field(str, required=True)
    supplier_id: str = Field(str, default="")
    supplier_name: str = Field(str, default="")
    purchase_order_id: str = Field(str, default="")
    po_number: str = Field(str, default="")
    warehouse_id: str = Field(str, default="")
    warehouse_name: str = Field(str, default="")
    items: list = Field(list, default=[])  # list of received items
    received_by: str = Field(str, default="")
    vehicle_number: str = Field(str, default="")
    delivery_challan_number: str = Field(str, default="")
    delivery_challan_date: str = Field(str, default="")
    notes: str = Field(str, default="")
    total_items_received: int = Field(int, default=0)
    total_quantity_received: float = Field(float, default=0.0)
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Purchase Return / Debit Note ────────────────────────

class PurchaseReturn(Model):
    """Purchase return / debit note sent to supplier."""

    __collection__ = "purchasing_returns"
    __search_fields__ = ["return_number", "supplier_name", "bill_number"]

    return_number: str = Field(str, default="")
    bill_id: str = Field(str, default="")
    bill_number: str = Field(str, default="")
    supplier_id: str = Field(str, default="")
    supplier_name: str = Field(str, default="")
    return_date: str = Field(str, required=True)
    reason: str = Field(str, default="")
    items: list = Field(list, default=[])
    subtotal: float = Field(float, default=0.0)
    tax_adjustment: float = Field(float, default=0.0)
    total_refund: float = Field(float, default=0.0)
    refund_method: str = Field(str, default="")  # credit_note, cash, bank_transfer
    status: str = Field(str, default="draft")  # draft, processed, completed
    notes: str = Field(str, default="")
    warehouse_id: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    processed_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)

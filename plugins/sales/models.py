"""
Sales & POS — Data Models
===========================
Sale:          Sales invoice/order (wraps monolith create_sale)
SaleItem:      Line item within a sale
Quotation:     Customer quotation/estimate
POSRegister:   Point-of-sale register session
Payment:       Payment received against an invoice
SalesReturn:   Sales return / credit note
"""

from apps.rhinokhata.plugin_manager.sdk import Field, Model

SALE_STATUSES = ["draft", "confirmed", "shipped", "delivered", "cancelled"]


# ── Sale / Invoice ───────────────────────────────────────

class Sale(Model):
    """Sales invoice / order record.

    Wraps the monolith create_sale service for synchronization.
    """

    __collection__ = "sales_invoices"
    __search_fields__ = ["invoice_number", "customer_name", "customer_phone"]

    invoice_number: str = Field(str, default="")
    invoice_type: str = Field(str, default="retail")
    status: str = Field(str, default="draft")
    customer_id: str = Field(str, default="")
    customer_name: str = Field(str, default="")
    customer_phone: str = Field(str, default="")
    customer_email: str = Field(str, default="")
    customer_gstin: str = Field(str, default="")
    invoice_date: str = Field(str, required=True)
    due_date: str = Field(str, default="")
    items: list = Field(list, default=[])  # list of sale item dicts
    subtotal: float = Field(float, default=0.0)
    discount_percent: float = Field(float, default=0.0)
    discount_amount: float = Field(float, default=0.0)
    tax_amount: float = Field(float, default=0.0)
    tax_rate: float = Field(float, default=13.0)
    shipping_charge: float = Field(float, default=0.0)
    total_amount: float = Field(float, default=0.0)
    amount_paid: float = Field(float, default=0.0)
    balance_due: float = Field(float, default=0.0)
    payment_method: str = Field(str, default="")
    payment_status: str = Field(str, default="unpaid")  # unpaid, partial, paid
    notes: str = Field(str, default="")
    terms: str = Field(str, default="")
    pos_register_id: str = Field(str, default="")
    monolith_sale_id: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Quotation ────────────────────────────────────────────

class Quotation(Model):
    """Customer quotation / estimate."""

    __collection__ = "sales_quotations"
    __search_fields__ = ["quotation_number", "customer_name", "customer_phone"]

    quotation_number: str = Field(str, default="")
    status: str = Field(str, default="draft")  # draft, sent, accepted, rejected, expired
    customer_id: str = Field(str, default="")
    customer_name: str = Field(str, default="")
    customer_phone: str = Field(str, default="")
    customer_email: str = Field(str, default="")
    quotation_date: str = Field(str, required=True)
    valid_until: str = Field(str, default="")
    items: list = Field(list, default=[])
    subtotal: float = Field(float, default=0.0)
    discount_amount: float = Field(float, default=0.0)
    tax_amount: float = Field(float, default=0.0)
    total_amount: float = Field(float, default=0.0)
    notes: str = Field(str, default="")
    terms: str = Field(str, default="")
    converted_to_invoice: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── POS Register ─────────────────────────────────────────

class POSRegister(Model):
    """Point-of-sale register session."""

    __collection__ = "sales_pos_registers"
    __search_fields__ = ["name"]

    name: str = Field(str, default="")
    status: str = Field(str, default="open")  # open, closed, suspended
    opened_at: str = Field(str, default="")
    closed_at: str = Field(str, default="")
    opened_by: str = Field(str, default="")
    closed_by: str = Field(str, default="")
    opening_balance: float = Field(float, default=0.0)
    closing_balance: float = Field(float, default=0.0)
    expected_balance: float = Field(float, default=0.0)
    cash_sales: float = Field(float, default=0.0)
    card_sales: float = Field(float, default=0.0)
    upi_sales: float = Field(float, default=0.0)
    total_sales: float = Field(float, default=0.0)
    transaction_count: int = Field(int, default=0)
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


# ── Payment ──────────────────────────────────────────────

class Payment(Model):
    """Payment received against an invoice."""

    __collection__ = "sales_payments"
    __search_fields__ = ["invoice_number", "customer_name", "reference"]

    invoice_id: str = Field(str, required=True)
    invoice_number: str = Field(str, default="")
    customer_id: str = Field(str, default="")
    customer_name: str = Field(str, default="")
    amount: float = Field(float, required=True)
    payment_method: str = Field(str, default="cash")
    payment_date: str = Field(str, default="")
    reference: str = Field(str, default="")
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    received_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)


# ── Sales Return / Credit Note ───────────────────────────

class SalesReturn(Model):
    """Sales return / credit note."""

    __collection__ = "sales_returns"
    __search_fields__ = ["return_number", "invoice_number", "customer_name"]

    return_number: str = Field(str, default="")
    invoice_id: str = Field(str, required=True)
    invoice_number: str = Field(str, default="")
    customer_id: str = Field(str, default="")
    customer_name: str = Field(str, default="")
    return_date: str = Field(str, required=True)
    reason: str = Field(str, default="")
    items: list = Field(list, default=[])
    subtotal: float = Field(float, default=0.0)
    tax_adjustment: float = Field(float, default=0.0)
    total_refund: float = Field(float, default=0.0)
    refund_method: str = Field(str, default="")  # cash, bank_transfer, credit_note
    status: str = Field(str, default="draft")  # draft, processed, completed
    notes: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    processed_by: str = Field(str, default="")
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)

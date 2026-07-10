"""
Sales & POS — REST API
=======================
Invoices, quotations, POS register, payments, returns, credit notes.
Wraps monolith create_sale/patch_sale/delete_sale services.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response
from apps.rhinokhata.services.mongo_service import (
    create_sale as _create_sale,
    authenticate_access_token as _authenticate_access_token,
)

from .models import Payment, POSRegister, Quotation, Sale, SalesReturn


# ── Invoices ─────────────────────────────────────────────

@api.get("/sales/invoices", permission="sales.invoice.view")
def list_invoices(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")
    payment_status = request.GET.get("payment_status")
    search = request.GET.get("search", "")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status
    if payment_status:
        kwargs["payment_status"] = payment_status
    if search:
        kwargs["search"] = search

    result = Sale.find(**kwargs)
    return response.ok(
        [s.to_dict() for s in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/sales/invoices/{invoice_id}", permission="sales.invoice.view")
def get_invoice(request, invoice_id):
    sale = Sale.find_by_id(invoice_id)
    if not sale:
        return response.not_found("Invoice not found")
    return response.ok(sale.to_dict())


@api.post("/sales/invoices", permission="sales.invoice.create")
def create_invoice(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    # Auto-calculate totals from items
    items = data.get("items", [])
    subtotal = sum((i.get("rate", 0) * i.get("quantity", 0)) for i in items)
    discount = data.get("discount_amount", 0)
    tax_rate = data.get("tax_rate", 13.0)
    taxable = subtotal - discount
    tax_amount = taxable * (tax_rate / 100)
    shipping = data.get("shipping_charge", 0)
    total = taxable + tax_amount + shipping

    sale = Sale.create(
        invoice_number=data.get("invoice_number", ""),
        invoice_type=data.get("invoice_type", "retail"),
        status="confirmed",
        customer_id=data.get("customer_id", ""),
        customer_name=data.get("customer_name", ""),
        customer_phone=data.get("customer_phone", ""),
        customer_email=data.get("customer_email", ""),
        customer_gstin=data.get("customer_gstin", ""),
        invoice_date=data.get("invoice_date", ""),
        due_date=data.get("due_date", ""),
        items=items,
        subtotal=subtotal,
        discount_percent=data.get("discount_percent", 0),
        discount_amount=discount,
        tax_amount=tax_amount,
        tax_rate=tax_rate,
        shipping_charge=shipping,
        total_amount=total,
        amount_paid=data.get("amount_paid", 0),
        balance_due=total - data.get("amount_paid", 0),
        payment_method=data.get("payment_method", ""),
        payment_status="paid" if data.get("amount_paid", 0) >= total else "unpaid",
        notes=data.get("notes", ""),
        terms=data.get("terms", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Sync to monolith
    try:
        token = data.get("accessToken", "")
        user = _authenticate_access_token(token)
        monolith = _create_sale(user, {
            "customerName": data.get("customer_name", ""),
            "items": items,
            "total": total,
            "paymentMode": data.get("payment_method", ""),
        })
        if monolith and monolith.get("id"):
            sale.monolith_sale_id = monolith["id"]
            sale.save()
    except Exception:
        pass

    event.publish("sales.invoice.created", {
        "invoice_id": sale._id,
        "invoice_number": sale.invoice_number,
        "total": total,
        "workspace_id": ws,
    })
    event.publish("sales.invoice.confirmed", {
        "invoice_id": sale._id,
        "total": total,
        "contact_id": sale.customer_id,
        "workspace_id": ws,
    })
    return response.created(sale.to_dict())


@api.put("/sales/invoices/{invoice_id}", permission="sales.invoice.edit")
def update_invoice(request, invoice_id):
    data = json.loads(request.body)
    sale = Sale.find_by_id(invoice_id)
    if not sale:
        return response.not_found("Invoice not found")
    if sale.status == "cancelled":
        return response.error("Cannot modify cancelled invoice", code="CANCELLED")

    for key in ("customer_name", "customer_phone", "customer_email", "customer_gstin",
                 "due_date", "items", "subtotal", "discount_percent", "discount_amount",
                 "tax_amount", "tax_rate", "shipping_charge", "total_amount",
                 "amount_paid", "balance_due", "payment_method", "payment_status",
                 "notes", "terms", "status", "invoice_type"):
        if key in data:
            setattr(sale, key, data[key])
    sale.save()
    return response.ok(sale.to_dict())


@api.post("/sales/invoices/{invoice_id}/cancel", permission="sales.invoice.delete")
def cancel_invoice(request, invoice_id):
    sale = Sale.find_by_id(invoice_id)
    if not sale:
        return response.not_found("Invoice not found")
    sale.status = "cancelled"
    sale.save()

    event.publish("sales.invoice.cancelled", {
        "invoice_id": invoice_id,
        "workspace_id": sale.workspace_id,
    })
    return response.ok(sale.to_dict())


# ── Quotations ───────────────────────────────────────────

@api.get("/sales/quotations", permission="sales.quotation.view")
def list_quotations(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")
    search = request.GET.get("search", "")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status
    if search:
        kwargs["search"] = search

    result = Quotation.find(**kwargs)
    return response.ok(
        [q.to_dict() for q in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/sales/quotations/{quotation_id}", permission="sales.quotation.view")
def get_quotation(request, quotation_id):
    q = Quotation.find_by_id(quotation_id)
    if not q:
        return response.not_found("Quotation not found")
    return response.ok(q.to_dict())


@api.post("/sales/quotations", permission="sales.quotation.create")
def create_quotation(request):
    data = json.loads(request.body)
    items = data.get("items", [])
    subtotal = sum((i.get("rate", 0) * i.get("quantity", 0)) for i in items)
    tax_amount = (subtotal - data.get("discount_amount", 0)) * (data.get("tax_rate", 13) / 100)
    total = subtotal - data.get("discount_amount", 0) + tax_amount

    q = Quotation.create(
        quotation_number=data.get("quotation_number", ""),
        customer_id=data.get("customer_id", ""),
        customer_name=data.get("customer_name", ""),
        customer_phone=data.get("customer_phone", ""),
        customer_email=data.get("customer_email", ""),
        quotation_date=data.get("quotation_date", ""),
        valid_until=data.get("valid_until", ""),
        items=items,
        subtotal=subtotal,
        discount_amount=data.get("discount_amount", 0),
        tax_amount=tax_amount,
        total_amount=total,
        notes=data.get("notes", ""),
        terms=data.get("terms", ""),
        workspace_id=data.get("workspace_id", ""),
        created_by=data.get("created_by", ""),
    )

    event.publish("sales.quotation.created", {
        "quotation_id": q._id,
        "customer_name": q.customer_name,
        "total": total,
        "workspace_id": data.get("workspace_id"),
    })
    return response.created(q.to_dict())


@api.put("/sales/quotations/{quotation_id}", permission="sales.quotation.edit")
def update_quotation(request, quotation_id):
    data = json.loads(request.body)
    q = Quotation.find_by_id(quotation_id)
    if not q:
        return response.not_found("Quotation not found")

    for key in ("customer_name", "customer_phone", "customer_email", "quotation_date",
                 "valid_until", "items", "subtotal", "discount_amount", "tax_amount",
                 "total_amount", "notes", "terms", "status"):
        if key in data:
            setattr(q, key, data[key])
    q.save()
    return response.ok(q.to_dict())


@api.post("/sales/quotations/{quotation_id}/accept", permission="sales.quotation.edit")
def accept_quotation(request, quotation_id):
    q = Quotation.find_by_id(quotation_id)
    if not q:
        return response.not_found("Quotation not found")
    q.status = "accepted"
    q.save()

    event.publish("sales.quotation.accepted", {
        "quotation_id": quotation_id,
        "workspace_id": q.workspace_id,
    })
    return response.ok(q.to_dict())


# ── POS Register ─────────────────────────────────────────

@api.get("/sales/pos-registers", permission="sales.pos.manage")
def list_pos_registers(request):
    workspace_id = request.GET.get("workspace_id", "")
    result = POSRegister.find(workspace_id=workspace_id, limit=50)
    return response.ok([r.to_dict() for r in result.get("items", [])])


@api.post("/sales/pos-registers", permission="sales.pos.manage")
def open_pos_register(request):
    """Open a new POS register session."""
    data = json.loads(request.body)
    register = POSRegister.create(
        name=data.get("name", "POS Register"),
        status="open",
        opened_at=data.get("opened_at", ""),
        opened_by=data.get("opened_by", ""),
        opening_balance=data.get("opening_balance", 0),
        workspace_id=data.get("workspace_id", ""),
    )
    return response.created(register.to_dict())


@api.post("/sales/pos-registers/{register_id}/close", permission="sales.pos.manage")
def close_pos_register(request, register_id):
    """Close a POS register session with reconciliation."""
    data = json.loads(request.body)
    register = POSRegister.find_by_id(register_id)
    if not register:
        return response.not_found("POS register not found")

    from apps.rhinokhata.services.normalization_service import iso_now
    register.status = "closed"
    register.closed_at = data.get("closed_at", "") or iso_now()
    register.closed_by = data.get("closed_by", "")
    register.closing_balance = data.get("closing_balance", register.closing_balance)
    register.expected_balance = register.opening_balance + register.total_sales
    register.notes = data.get("notes", register.notes)
    register.save()
    return response.ok(register.to_dict())


# ── Payments ─────────────────────────────────────────────

@api.get("/sales/payments", permission="sales.payment.view")
def list_payments(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    method = request.GET.get("payment_method")
    invoice_id = request.GET.get("invoice_id")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if method:
        kwargs["payment_method"] = method
    if invoice_id:
        kwargs["invoice_id"] = invoice_id

    result = Payment.find(**kwargs)
    return response.ok(
        [p.to_dict() for p in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.post("/sales/payments", permission="sales.payment.create")
def record_payment(request):
    data = json.loads(request.body)
    inv_id = data.get("invoice_id", "")

    payment = Payment.create(**data)

    # Update invoice payment status
    if inv_id:
        sale = Sale.find_by_id(inv_id)
        if sale:
            sale.amount_paid = (sale.amount_paid or 0) + data.get("amount", 0)
            sale.balance_due = sale.total_amount - sale.amount_paid
            sale.payment_status = "paid" if sale.balance_due <= 0 else "partial"
            sale.save()

            # Update POS register if linked
            if sale.pos_register_id:
                register = POSRegister.find_by_id(sale.pos_register_id)
                if register:
                    register.total_sales += data.get("amount", 0)
                    register.transaction_count += 1
                    method = data.get("payment_method", "")
                    if method == "cash":
                        register.cash_sales += data.get("amount", 0)
                    elif method == "card":
                        register.card_sales += data.get("amount", 0)
                    elif method == "upi":
                        register.upi_sales += data.get("amount", 0)
                    register.save()

    event.publish("sales.payment.received", {
        "payment_id": payment._id,
        "invoice_id": inv_id,
        "amount": data.get("amount", 0),
        "method": data.get("payment_method", ""),
        "workspace_id": data.get("workspace_id"),
    })
    return response.created(payment.to_dict())


# ── Sales Returns ────────────────────────────────────────

@api.get("/sales/returns", permission="sales.return.manage")
def list_returns(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status

    result = SalesReturn.find(**kwargs)
    return response.ok(
        [r.to_dict() for r in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.post("/sales/returns", permission="sales.return.manage")
def create_return(request):
    """Create a sales return / credit note."""
    data = json.loads(request.body)
    ret = SalesReturn.create(**data)

    event.publish("sales.return.processed", {
        "return_id": ret._id,
        "invoice_id": data.get("invoice_id"),
        "total_refund": data.get("total_refund", 0),
        "workspace_id": data.get("workspace_id"),
    })
    return response.created(ret.to_dict())


# ── Dashboard Summary ────────────────────────────────────

@api.get("/sales/summary", permission="sales.invoice.view")
def sales_summary(request):
    """Get sales dashboard summary."""
    workspace_id = request.GET.get("workspace_id", "")
    invoices = Sale.find(workspace_id=workspace_id, limit=1).get("total", 0)
    overdue = len([s for s in Sale.find(workspace_id=workspace_id,
                  limit=500).get("items", [])
                  if s.payment_status in ("unpaid", "partial")])
    open_registers = POSRegister.find(workspace_id=workspace_id,
                                       status="open", limit=1).get("total", 0)
    returns = SalesReturn.find(workspace_id=workspace_id, limit=1).get("total", 0)

    return response.ok({
        "total_invoices": invoices,
        "outstanding": overdue,
        "open_registers": open_registers,
        "returns": returns,
    })

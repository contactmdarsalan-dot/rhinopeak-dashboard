"""
Purchasing — REST API
======================
Purchase orders, bills/GRNs, supplier management, purchase returns.
Wraps monolith create_purchase / create_supplier services.
"""

import json

from apps.rhinokhata.plugin_manager.sdk import api, event, response
from apps.rhinokhata.services.mongo_service import (
    create_purchase as _create_purchase,
    create_supplier as _create_supplier,
    authenticate_access_token as _authenticate_access_token,
)

from .models import Bill, GRN, PurchaseOrder, PurchaseReturn, Supplier


# ═══════════════════════════════════════════════════════════
# Suppliers
# ═══════════════════════════════════════════════════════════

@api.get("/purchasing/suppliers", permission="purchasing.supplier.view")
def list_suppliers(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    search = request.GET.get("search", "")
    is_active = request.GET.get("is_active")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if search:
        kwargs["search"] = search
    if is_active is not None:
        kwargs["is_active"] = is_active.lower() == "true"

    result = Supplier.find(**kwargs)
    return response.ok(
        [s.to_dict() for s in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/purchasing/suppliers/{supplier_id}", permission="purchasing.supplier.view")
def get_supplier(request, supplier_id):
    supplier = Supplier.find_by_id(supplier_id)
    if not supplier:
        return response.not_found("Supplier not found")
    return response.ok(supplier.to_dict())


@api.post("/purchasing/suppliers", permission="purchasing.supplier.create")
def create_supplier(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")

    supplier = Supplier.create(
        name=data.get("name", ""),
        email=data.get("email", ""),
        phone=data.get("phone", ""),
        alternate_phone=data.get("alternate_phone", ""),
        gstin=data.get("gstin", ""),
        pan=data.get("pan", ""),
        contact_person=data.get("contact_person", ""),
        company=data.get("company", ""),
        billing_address=data.get("billing_address", ""),
        shipping_address=data.get("shipping_address", ""),
        city=data.get("city", ""),
        state=data.get("state", ""),
        pincode=data.get("pincode", ""),
        country=data.get("country", ""),
        payment_terms=data.get("payment_terms", ""),
        credit_limit=data.get("credit_limit", 0.0),
        opening_balance=data.get("opening_balance", 0.0),
        tax_rate=data.get("tax_rate", 13.0),
        is_active=data.get("is_active", True),
        tags=data.get("tags", []),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Sync to monolith
    try:
        token = data.get("accessToken", "")
        user = _authenticate_access_token(token)
        monolith = _create_supplier(user, {
            "name": data.get("name", ""),
            "contact": data.get("phone", ""),
            "email": data.get("email", ""),
            "gstin": data.get("gstin", ""),
        })
        if monolith and monolith.get("id"):
            supplier.monolith_supplier_id = monolith["id"]
            supplier.save()
    except Exception:
        pass

    return response.created(supplier.to_dict())


@api.put("/purchasing/suppliers/{supplier_id}", permission="purchasing.supplier.edit")
def update_supplier(request, supplier_id):
    data = json.loads(request.body)
    supplier = Supplier.find_by_id(supplier_id)
    if not supplier:
        return response.not_found("Supplier not found")

    for key in ("name", "email", "phone", "alternate_phone", "gstin", "pan",
                 "contact_person", "company", "billing_address", "shipping_address",
                 "city", "state", "pincode", "country", "payment_terms",
                 "credit_limit", "current_balance", "tax_rate", "is_active",
                 "tags", "notes"):
        if key in data:
            setattr(supplier, key, data[key])
    supplier.save()
    return response.ok(supplier.to_dict())


@api.delete("/purchasing/suppliers/{supplier_id}", permission="purchasing.supplier.delete")
def delete_supplier(request, supplier_id):
    supplier = Supplier.find_by_id(supplier_id)
    if not supplier:
        return response.not_found("Supplier not found")
    supplier.delete()
    return response.ok({"deleted": True})


# ═══════════════════════════════════════════════════════════
# Purchase Orders
# ═══════════════════════════════════════════════════════════

@api.get("/purchasing/orders", permission="purchasing.order.view")
def list_purchase_orders(request):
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

    result = PurchaseOrder.find(**kwargs)
    return response.ok(
        [po.to_dict() for po in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/purchasing/orders/{order_id}", permission="purchasing.order.view")
def get_purchase_order(request, order_id):
    po = PurchaseOrder.find_by_id(order_id)
    if not po:
        return response.not_found("Purchase order not found")
    return response.ok(po.to_dict())


@api.post("/purchasing/orders", permission="purchasing.order.create")
def create_purchase_order(request):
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

    po = PurchaseOrder.create(
        po_number=data.get("po_number", ""),
        status="draft",
        supplier_id=data.get("supplier_id", ""),
        supplier_name=data.get("supplier_name", ""),
        supplier_phone=data.get("supplier_phone", ""),
        supplier_gstin=data.get("supplier_gstin", ""),
        order_date=data.get("order_date", ""),
        expected_delivery_date=data.get("expected_delivery_date", ""),
        items=items,
        subtotal=subtotal,
        discount_amount=discount,
        tax_amount=tax_amount,
        tax_rate=tax_rate,
        shipping_charge=shipping,
        total_amount=total,
        notes=data.get("notes", ""),
        terms=data.get("terms", ""),
        shipping_address=data.get("shipping_address", ""),
        delivery_instructions=data.get("delivery_instructions", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Sync to monolith
    try:
        token = data.get("accessToken", "")
        user = _authenticate_access_token(token)
        monolith = _create_purchase(user, {
            "supplierName": data.get("supplier_name", ""),
            "items": items,
            "total": total,
        })
        if monolith and monolith.get("id"):
            po.monolith_purchase_id = monolith.get("id", "")
            po.save()
    except Exception:
        pass

    event.publish("purchasing.order.created", {
        "order_id": po._id,
        "po_number": po.po_number,
        "total": total,
        "supplier_id": po.supplier_id,
        "workspace_id": ws,
    })
    return response.created(po.to_dict())


@api.put("/purchasing/orders/{order_id}", permission="purchasing.order.edit")
def update_purchase_order(request, order_id):
    data = json.loads(request.body)
    po = PurchaseOrder.find_by_id(order_id)
    if not po:
        return response.not_found("Purchase order not found")
    if po.status == "cancelled":
        return response.error("Cannot modify cancelled purchase order", code="CANCELLED")

    for key in ("po_number", "supplier_id", "supplier_name", "supplier_phone",
                 "supplier_gstin", "order_date", "expected_delivery_date",
                 "items", "subtotal", "discount_amount", "tax_amount", "tax_rate",
                 "shipping_charge", "total_amount", "received_amount", "billed_amount",
                 "payment_status", "notes", "terms", "shipping_address",
                 "delivery_instructions", "status"):
        if key in data:
            setattr(po, key, data[key])
    po.save()
    return response.ok(po.to_dict())


@api.post("/purchasing/orders/{order_id}/confirm", permission="purchasing.order.edit")
def confirm_purchase_order(request, order_id):
    """Confirm a purchase order (send to supplier)."""
    po = PurchaseOrder.find_by_id(order_id)
    if not po:
        return response.not_found("Purchase order not found")
    if po.status == "cancelled":
        return response.error("Cannot confirm cancelled order", code="CANCELLED")

    po.status = "confirmed"
    po.save()

    event.publish("purchasing.order.confirmed", {
        "order_id": order_id,
        "po_number": po.po_number,
        "total": po.total_amount,
        "workspace_id": po.workspace_id,
    })
    return response.ok(po.to_dict())


@api.post("/purchasing/orders/{order_id}/cancel", permission="purchasing.order.delete")
def cancel_purchase_order(request, order_id):
    po = PurchaseOrder.find_by_id(order_id)
    if not po:
        return response.not_found("Purchase order not found")
    po.status = "cancelled"
    po.save()

    event.publish("purchasing.order.cancelled", {
        "order_id": order_id,
        "workspace_id": po.workspace_id,
    })
    return response.ok(po.to_dict())


# ═══════════════════════════════════════════════════════════
# Bills / Supplier Invoices
# ═══════════════════════════════════════════════════════════

@api.get("/purchasing/bills", permission="purchasing.bill.view")
def list_bills(request):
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

    result = Bill.find(**kwargs)
    return response.ok(
        [b.to_dict() for b in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/purchasing/bills/{bill_id}", permission="purchasing.bill.view")
def get_bill(request, bill_id):
    bill = Bill.find_by_id(bill_id)
    if not bill:
        return response.not_found("Bill not found")
    return response.ok(bill.to_dict())


@api.post("/purchasing/bills", permission="purchasing.bill.create")
def create_bill(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    po_id = data.get("purchase_order_id", "")

    items = data.get("items", [])
    subtotal = sum((i.get("rate", 0) * i.get("quantity", 0)) for i in items)
    discount = data.get("discount_amount", 0)
    tax_rate = data.get("tax_rate", 13.0)
    taxable = subtotal - discount
    tax_amount = taxable * (tax_rate / 100)
    shipping = data.get("shipping_charge", 0)
    total = taxable + tax_amount + shipping

    bill = Bill.create(
        bill_number=data.get("bill_number", ""),
        bill_date=data.get("bill_date", ""),
        due_date=data.get("due_date", ""),
        supplier_id=data.get("supplier_id", ""),
        supplier_name=data.get("supplier_name", ""),
        supplier_gstin=data.get("supplier_gstin", ""),
        purchase_order_id=po_id,
        purchase_order_number=data.get("purchase_order_number", ""),
        items=items,
        subtotal=subtotal,
        discount_amount=discount,
        tax_amount=tax_amount,
        tax_rate=tax_rate,
        shipping_charge=shipping,
        total_amount=total,
        amount_paid=data.get("amount_paid", 0),
        balance_due=total - data.get("amount_paid", 0),
        payment_method=data.get("payment_method", ""),
        payment_status="paid" if data.get("amount_paid", 0) >= total else "unpaid",
        reference=data.get("reference", ""),
        notes=data.get("notes", ""),
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Update purchase order billed amount if linked
    if po_id:
        po = PurchaseOrder.find_by_id(po_id)
        if po:
            po.billed_amount = (po.billed_amount or 0) + total
            if po.status == "confirmed":
                po.status = "partially_received"
            po.save()

    event.publish("purchasing.bill.created", {
        "bill_id": bill._id,
        "bill_number": bill.bill_number,
        "total": total,
        "supplier_id": bill.supplier_id,
        "workspace_id": ws,
    })
    event.publish("purchasing.bill.confirmed", {
        "bill_id": bill._id,
        "total": total,
        "workspace_id": ws,
    })
    return response.created(bill.to_dict())


@api.put("/purchasing/bills/{bill_id}", permission="purchasing.bill.edit")
def update_bill(request, bill_id):
    data = json.loads(request.body)
    bill = Bill.find_by_id(bill_id)
    if not bill:
        return response.not_found("Bill not found")
    if bill.status == "cancelled":
        return response.error("Cannot modify cancelled bill", code="CANCELLED")

    for key in ("bill_number", "bill_date", "due_date", "supplier_id", "supplier_name",
                 "supplier_gstin", "purchase_order_id", "purchase_order_number",
                 "items", "subtotal", "discount_amount", "tax_amount", "tax_rate",
                 "shipping_charge", "total_amount", "amount_paid", "balance_due",
                 "payment_method", "payment_status", "reference", "notes", "status"):
        if key in data:
            setattr(bill, key, data[key])
    bill.save()
    return response.ok(bill.to_dict())


# ═══════════════════════════════════════════════════════════
# Goods Receipt Notes (GRN)
# ═══════════════════════════════════════════════════════════

@api.get("/purchasing/grns", permission="purchasing.grn.view")
def list_grns(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")
    po_id = request.GET.get("purchase_order_id")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status
    if po_id:
        kwargs["purchase_order_id"] = po_id

    result = GRN.find(**kwargs)
    return response.ok(
        [g.to_dict() for g in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.get("/purchasing/grns/{grn_id}", permission="purchasing.grn.view")
def get_grn(request, grn_id):
    grn = GRN.find_by_id(grn_id)
    if not grn:
        return response.not_found("GRN not found")
    return response.ok(grn.to_dict())


@api.post("/purchasing/grns", permission="purchasing.grn.create")
def create_grn(request):
    data = json.loads(request.body)
    ws = data.get("workspace_id", "")
    po_id = data.get("purchase_order_id", "")

    items = data.get("items", [])
    total_qty = sum(i.get("quantity_received", 0) for i in items)

    grn = GRN.create(
        grn_number=data.get("grn_number", ""),
        grn_date=data.get("grn_date", ""),
        supplier_id=data.get("supplier_id", ""),
        supplier_name=data.get("supplier_name", ""),
        purchase_order_id=po_id,
        po_number=data.get("po_number", ""),
        warehouse_id=data.get("warehouse_id", ""),
        warehouse_name=data.get("warehouse_name", ""),
        items=items,
        received_by=data.get("received_by", ""),
        vehicle_number=data.get("vehicle_number", ""),
        delivery_challan_number=data.get("delivery_challan_number", ""),
        delivery_challan_date=data.get("delivery_challan_date", ""),
        notes=data.get("notes", ""),
        total_items_received=len(items),
        total_quantity_received=total_qty,
        workspace_id=ws,
        created_by=data.get("created_by", ""),
    )

    # Update purchase order status
    if po_id:
        po = PurchaseOrder.find_by_id(po_id)
        if po:
            po.received_amount = (po.received_amount or 0) + total_qty
            po.status = "partially_received"
            po.save()

    event.publish("purchasing.grn.created", {
        "grn_id": grn._id,
        "po_id": po_id,
        "total_qty": total_qty,
        "workspace_id": ws,
    })
    return response.created(grn.to_dict())


@api.post("/purchasing/grns/{grn_id}/confirm", permission="purchasing.grn.edit")
def confirm_grn(request, grn_id):
    """Confirm GRN — marks goods as received and triggers stock updates."""
    data = json.loads(request.body)
    grn = GRN.find_by_id(grn_id)
    if not grn:
        return response.not_found("GRN not found")

    grn.status = "confirmed"
    grn.save()

    # Update linked PO status to received
    if grn.purchase_order_id:
        po = PurchaseOrder.find_by_id(grn.purchase_order_id)
        if po and po.status != "cancelled":
            po.status = "received"
            po.save()

    event.publish("purchasing.grn.confirmed", {
        "grn_id": grn_id,
        "po_id": grn.purchase_order_id,
        "workspace_id": grn.workspace_id,
    })

    # Also publish stock update event for inventory module
    event.publish("inventory.stock.received", {
        "grn_id": grn_id,
        "po_id": grn.purchase_order_id,
        "items": grn.items,
        "warehouse_id": grn.warehouse_id,
        "workspace_id": grn.workspace_id,
    })

    return response.ok(grn.to_dict())


# ═══════════════════════════════════════════════════════════
# Purchase Returns
# ═══════════════════════════════════════════════════════════

@api.get("/purchasing/returns", permission="purchasing.return.manage")
def list_purchase_returns(request):
    workspace_id = request.GET.get("workspace_id", "")
    page = int(request.GET.get("page", 1))
    limit = int(request.GET.get("limit", 50))
    status = request.GET.get("status")

    kwargs = {"workspace_id": workspace_id, "page": page, "limit": limit}
    if status:
        kwargs["status"] = status

    result = PurchaseReturn.find(**kwargs)
    return response.ok(
        [r.to_dict() for r in result.get("items", [])],
        meta={"page": result.get("page"), "limit": limit,
              "total": result.get("total")},
    )


@api.post("/purchasing/returns", permission="purchasing.return.manage")
def create_purchase_return(request):
    """Create a purchase return / debit note."""
    data = json.loads(request.body)
    ret = PurchaseReturn.create(**data)

    event.publish("purchasing.return.processed", {
        "return_id": ret._id,
        "bill_id": data.get("bill_id"),
        "total_refund": data.get("total_refund", 0),
        "workspace_id": data.get("workspace_id"),
    })
    return response.created(ret.to_dict())


# ═══════════════════════════════════════════════════════════
# Dashboard Summary
# ═══════════════════════════════════════════════════════════

@api.get("/purchasing/summary", permission="purchasing.order.view")
def purchasing_summary(request):
    """Get purchasing dashboard summary."""
    workspace_id = request.GET.get("workspace_id", "")

    pending_orders = PurchaseOrder.find(
        workspace_id=workspace_id, status="confirmed", limit=1).get("total", 0)
    draft_orders = PurchaseOrder.find(
        workspace_id=workspace_id, status="draft", limit=1).get("total", 0)
    pending_grns = GRN.find(
        workspace_id=workspace_id, status="draft", limit=1).get("total", 0)
    total_suppliers = Supplier.find(
        workspace_id=workspace_id, limit=1).get("total", 0)

    # Outstanding bills
    bills = Bill.find(workspace_id=workspace_id, limit=500).get("items", [])
    outstanding = len([b for b in bills
                       if b.payment_status in ("unpaid", "partial")])
    total_payable = sum(b.balance_due or 0 for b in bills
                        if b.payment_status in ("unpaid", "partial"))

    return response.ok({
        "pending_orders": pending_orders,
        "draft_orders": draft_orders,
        "pending_grns": pending_grns,
        "total_suppliers": total_suppliers,
        "outstanding_bills": outstanding,
        "total_payable": total_payable,
    })

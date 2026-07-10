"""
Purchasing — Report Generators
================================
"""


def purchase_summary_report(workspace_id: str, **params) -> dict:
    """Generate purchase summary report."""
    from .models import PurchaseOrder
    result = PurchaseOrder.find(workspace_id=workspace_id, limit=9999)
    orders = result.get("items", [])

    total_purchases = sum(po.total_amount or 0 for po in orders)
    total_discount = sum(po.discount_amount or 0 for po in orders)
    total_tax = sum(po.tax_amount or 0 for po in orders)
    pending = sum(po.total_amount or 0 for po in orders
                  if po.status in ("draft", "confirmed"))
    received = sum(po.total_amount or 0 for po in orders
                   if po.status in ("received", "partially_received"))

    by_status = {}
    for po in orders:
        s = po.status or "unknown"
        by_status.setdefault(s, {"count": 0, "amount": 0.0})
        by_status[s]["count"] += 1
        by_status[s]["amount"] += po.total_amount or 0

    return {
        "title": "Purchase Summary Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_orders": len(orders),
            "total_purchases": total_purchases,
            "total_discount": total_discount,
            "total_tax": total_tax,
            "pending_amount": pending,
            "received_amount": received,
        },
        "by_status": [
            {"status": s, **stats} for s, stats in
            sorted(by_status.items(), key=lambda x: -x[1]["amount"])
        ],
    }


def supplier_aging_report(workspace_id: str, **params) -> dict:
    """Generate supplier aging / payables report."""
    from .models import Bill
    result = Bill.find(workspace_id=workspace_id, limit=9999)
    bills = result.get("items", [])

    # Group unpaid/partial bills by supplier
    aging = {}
    for b in bills:
        if b.payment_status in ("paid", "cancelled"):
            continue
        name = b.supplier_name or "Unknown"
        aging.setdefault(name, {
            "supplier_name": name,
            "total_billed": 0.0,
            "total_paid": 0.0,
            "balance": 0.0,
            "bill_count": 0,
        })
        aging[name]["total_billed"] += b.total_amount or 0
        aging[name]["total_paid"] += b.amount_paid or 0
        aging[name]["balance"] += b.balance_due or 0
        aging[name]["bill_count"] += 1

    total_outstanding = sum(a["balance"] for a in aging.values())

    return {
        "title": "Supplier Aging / Payables Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_suppliers": len(aging),
            "total_outstanding": total_outstanding,
        },
        "suppliers": sorted(
            aging.values(),
            key=lambda x: -x["balance"],
        ),
    }


def grn_pending_report(workspace_id: str, **params) -> dict:
    """Generate pending GRN report."""
    from .models import GRN
    result = GRN.find(workspace_id=workspace_id, limit=9999)
    grns = result.get("items", [])

    pending = [g for g in grns if g.status == "draft"]
    confirmed = [g for g in grns if g.status == "confirmed"]

    return {
        "title": "Pending GRNs Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_grns": len(grns),
            "pending": len(pending),
            "confirmed": len(confirmed),
        },
        "pending_grns": [
            {
                "grn_number": g.grn_number,
                "supplier_name": g.supplier_name,
                "grn_date": g.grn_date,
                "items_received": g.total_items_received,
                "qty_received": g.total_quantity_received,
            }
            for g in pending
        ],
        "recent_grns": [
            {
                "grn_number": g.grn_number,
                "supplier_name": g.supplier_name,
                "grn_date": g.grn_date,
                "items_received": g.total_items_received,
            }
            for g in confirmed[:20]
        ],
    }

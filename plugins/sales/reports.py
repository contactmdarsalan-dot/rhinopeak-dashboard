"""
Sales & POS — Report Generators
=================================
"""


def sales_summary_report(workspace_id: str, **params) -> dict:
    """Generate sales summary report."""
    from .models import Sale
    result = Sale.find(workspace_id=workspace_id, limit=9999)
    invoices = result.get("items", [])

    total_sales = sum(s.total_amount or 0 for s in invoices)
    total_discount = sum(s.discount_amount or 0 for s in invoices)
    total_tax = sum(s.tax_amount or 0 for s in invoices)
    outstanding = sum(s.balance_due or 0 for s in invoices
                     if s.payment_status in ("unpaid", "partial"))

    by_payment_method = {}
    for s in invoices:
        method = s.payment_method or "unknown"
        by_payment_method.setdefault(method, {"count": 0, "amount": 0.0})
        by_payment_method[method]["count"] += 1
        by_payment_method[method]["amount"] += s.total_amount or 0

    return {
        "title": "Sales Summary Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_invoices": len(invoices),
            "total_sales": total_sales,
            "total_discount": total_discount,
            "total_tax": total_tax,
            "outstanding": outstanding,
        },
        "by_payment_method": [
            {"method": m, **stats} for m, stats in
            sorted(by_payment_method.items(), key=lambda x: -x[1]["amount"])
        ],
    }


def daily_sales_report(workspace_id: str, **params) -> dict:
    """Generate daily sales breakdown."""
    from .models import Sale
    result = Sale.find(workspace_id=workspace_id, limit=9999)
    invoices = result.get("items", [])

    by_day = {}
    for s in invoices:
        day = s.invoice_date[:10] if s.invoice_date else "unknown"
        by_day.setdefault(day, {"count": 0, "amount": 0.0, "tax": 0.0})
        by_day[day]["count"] += 1
        by_day[day]["amount"] += s.total_amount or 0
        by_day[day]["tax"] += s.tax_amount or 0

    return {
        "title": "Daily Sales Report",
        "workspace_id": workspace_id,
        "days": [
            {"date": d, **stats} for d, stats in
            sorted(by_day.items(), key=lambda x: x[0], reverse=True)
        ],
    }


def payment_summary_report(workspace_id: str, **params) -> dict:
    """Generate payment summary report."""
    from .models import Payment
    result = Payment.find(workspace_id=workspace_id, limit=9999)
    payments = result.get("items", [])

    total_collected = sum(p.amount or 0 for p in payments)
    by_method = {}

    for p in payments:
        method = p.payment_method or "unknown"
        by_method.setdefault(method, {"count": 0, "amount": 0.0})
        by_method[method]["count"] += 1
        by_method[method]["amount"] += p.amount or 0

    return {
        "title": "Payment Summary Report",
        "workspace_id": workspace_id,
        "summary": {
            "total_payments": len(payments),
            "total_collected": total_collected,
        },
        "by_method": [
            {"method": m, **stats} for m, stats in
            sorted(by_method.items(), key=lambda x: -x[1]["amount"])
        ],
    }

"""
Tax Suggestion Service — analyzes workspace data for tax optimization opportunities.

Suggests VAT registration, deductible expenses, input tax credits,
filing reminders, and compliance improvements.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone, timedelta
from typing import Any

from apps.rhinokhata.data.mongo import collection

logger = logging.getLogger(__name__)


def generate_tax_suggestions(workspace_id: str) -> dict[str, Any]:
    """
    Analyze workspace data and return tax optimization suggestions.
    """
    suggestions: list[dict[str, Any]] = []
    data = _collect_tax_data(workspace_id)

    # 1. VAT registration suggestion
    _suggest_vat_registration(data, suggestions)

    # 2. Deductible expense categories
    _suggest_deductible_expenses(data, suggestions)

    # 3. Input tax credit opportunities
    _suggest_input_tax_credit(data, suggestions)

    # 4. Missing VAT on invoices
    _suggest_missing_vat(data, suggestions)

    # 5. Late filing risk
    _suggest_filing_reminder(data, suggestions)

    # 6. Industry-specific deductions
    _suggest_industry_deductions(data, suggestions)

    # 7. Rounding / discrepancy check
    _suggest_rounding_check(data, suggestions)

    return {
        "taxSuggestions": suggestions,
        "suggestionCount": len(suggestions),
    }


def _collect_tax_data(workspace_id: str) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    this_month = now.strftime("%Y-%m")
    last_month = (now - timedelta(days=30)).strftime("%Y-%m")
    this_year = now.strftime("%Y")

    sales = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "sales", "deletedAt": None},
        {"_id": 0, "payload": 1, "createdAt": 1},
    ))
    invoices = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "invoices", "deletedAt": None},
        {"_id": 0, "payload": 1, "createdAt": 1},
    ))
    expenses = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "expenses", "deletedAt": None},
        {"_id": 0, "payload": 1, "createdAt": 1},
    ))
    purchases = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "purchases", "deletedAt": None},
        {"_id": 0, "payload": 1, "createdAt": 1},
    ))

    settings_doc = collection("settings").find_one(
        {"workspaceId": workspace_id},
        {"_id": 0, "taxRate": 1, "panVatNumber": 1, "country": 1, "currency": 1},
    )
    settings = settings_doc or {}

    year_sales = [s for s in sales if str(s.get("createdAt", ""))[:4] == this_year]
    year_revenue = sum(float(s.get("payload", {}).get("amount", 0)) for s in year_sales)

    this_month_rev = sum(float(s.get("payload", {}).get("amount", 0)) for s in sales if str(s.get("createdAt", ""))[:7] == this_month)
    last_month_rev = sum(float(s.get("payload", {}).get("amount", 0)) for s in sales if str(s.get("createdAt", ""))[:7] == last_month)

    expense_cats: dict[str, float] = {}
    for exp in expenses:
        cat = str(exp.get("payload", {}).get("category", "Miscellaneous")).strip() or "Miscellaneous"
        amt = float(exp.get("payload", {}).get("amount", 0))
        expense_cats[cat] = expense_cats.get(cat, 0) + amt

    invoices_with_vat = 0
    invoices_without_vat = 0
    for inv in invoices:
        p = inv.get("payload", {})
        if float(p.get("taxAmount", 0)) > 0 or float(p.get("vatAmount", 0)) > 0:
            invoices_with_vat += 1
        else:
            invoices_without_vat += 1

    has_pan = bool(settings.get("panVatNumber", "").strip())
    tax_rate = float(settings.get("taxRate", 0))

    return {
        "year_revenue": year_revenue,
        "this_month_rev": this_month_rev,
        "last_month_rev": last_month_rev,
        "expense_categories": expense_cats,
        "total_expenses": sum(expense_cats.values()),
        "invoices_with_vat": invoices_with_vat,
        "invoices_without_vat": invoices_without_vat,
        "total_invoices": len(invoices),
        "total_purchases": len(purchases),
        "purchase_total": sum(float(p.get("payload", {}).get("amount", 0)) for p in purchases),
        "has_pan_vat": has_pan,
        "tax_rate": tax_rate,
        "country": settings.get("country", "NP"),
    }


def _suggest_vat_registration(data: dict[str, Any], suggestions: list[dict]) -> None:
    rev = data["year_revenue"]
    has_pan = data["has_pan_vat"]

    # Nepal VAT threshold is NPR 5M for goods, NPR 2M for services
    threshold = 2_000_000 if data["country"] == "NP" else 50_000

    if rev >= threshold and not has_pan:
        suggestions.append({
            "type": "vat_registration",
            "priority": "high",
            "title": "VAT Registration Recommended",
            "description": f"Your annual revenue of NPR {rev:,.0f} exceeds the NPR {threshold:,.0f} threshold. Register for VAT to stay compliant.",
            "estimatedBenefit": "Avoid penalties of up to 50% of tax due",
        })
    elif rev >= threshold * 0.8 and not has_pan:
        suggestions.append({
            "type": "vat_registration",
            "priority": "medium",
            "title": "Prepare for VAT Registration",
            "description": f"Your revenue (NPR {rev:,.0f}) is approaching the NPR {threshold:,.0f} VAT threshold. Consider voluntary registration.",
            "estimatedBenefit": "Claim input tax credits on purchases",
        })


def _suggest_deductible_expenses(data: dict[str, Any], suggestions: list[dict]) -> None:
    cats = data.get("expense_categories", {})
    deductible_keywords = ["rent", "utilities", "salary", "wages", "office", "supplies",
                           "maintenance", "repair", "advertising", "marketing", "travel",
                           "transport", "communication", "internet", "insurance", "training"]

    non_deductible = ["entertainment", "fine", "penalty", "donation", "personal", "gift"]
    found_deductible = []
    found_non_deductible = []

    for cat, amt in cats.items():
        cat_lower = cat.lower()
        if any(k in cat_lower for k in deductible_keywords):
            found_deductible.append((cat, amt))
        if any(k in cat_lower for k in non_deductible):
            found_non_deductible.append((cat, amt))

    if found_deductible and data["tax_rate"] > 0:
        total_deductible = sum(a for _, a in found_deductible)
        tax_saving = total_deductible * (data["tax_rate"] / 100)
        top_cats = ", ".join(c for c, _ in found_deductible[:3])
        suggestions.append({
            "type": "deductible_expenses",
            "priority": "medium",
            "title": "Tax-Deductible Expenses Found",
            "description": f"NPR {total_deductible:,.0f} in deductible categories ({top_cats}) could reduce tax by ~NPR {tax_saving:,.0f}",
            "estimatedBenefit": f"Save NPR {tax_saving:,.0f} in taxes",
        })

    if found_non_deductible:
        total_nd = sum(a for _, a in found_non_deductible)
        cats_str = ", ".join(c for c, _ in found_non_deductible)
        suggestions.append({
            "type": "non_deductible",
            "priority": "low",
            "title": "Non-Deductible Expenses Detected",
            "description": f"NPR {total_nd:,.0f} in potentially non-deductible categories ({cats_str})",
            "estimatedBenefit": "Reclassify to maximize deductions",
        })


def _suggest_input_tax_credit(data: dict[str, Any], suggestions: list[dict]) -> None:
    if data["total_purchases"] > 0 and data["has_pan_vat"]:
        potential_credit = data["purchase_total"] * (data["tax_rate"] / 100) if data["tax_rate"] > 0 else 0
        if potential_credit > 0:
            suggestions.append({
                "type": "input_tax_credit",
                "priority": "medium",
                "title": "Input Tax Credit Available",
                "description": f"NPR {data['purchase_total']:,.0f} in purchases could yield NPR {potential_credit:,.0f} in input tax credits",
                "estimatedBenefit": f"Claim NPR {potential_credit:,.0f} credit",
            })


def _suggest_missing_vat(data: dict[str, Any], suggestions: list[dict]) -> None:
    total = data["total_invoices"]
    no_vat = data["invoices_without_vat"]
    if total >= 5 and no_vat > total * 0.3:
        suggestions.append({
            "type": "missing_vat",
            "priority": "high",
            "title": "Missing VAT on Invoices",
            "description": f"{no_vat} of {total} invoices ({no_vat * 100 // total}%) have no tax/VAT amount",
            "estimatedBenefit": "Add VAT to increase compliance and claim credits",
        })


def _suggest_filing_reminder(data: dict[str, Any], suggestions: list[dict]) -> None:
    now = datetime.now(timezone.utc)
    day = now.day
    month = now.month

    # Nepal VAT filing: monthly by 25th, IRD
    if day >= 20 and day <= 25:
        suggestions.append({
            "type": "filing_reminder",
            "priority": "high",
            "title": "VAT Filing Due Soon",
            "description": f"Monthly VAT return is due by the 25th. {25 - day} day(s) remaining.",
            "estimatedBenefit": "Avoid late filing penalty of NPR 500/day",
        })
    elif day > 25:
        suggestions.append({
            "type": "filing_reminder",
            "priority": "critical",
            "title": "VAT Filing Overdue",
            "description": f"Monthly VAT return was due on the 25th. File immediately to avoid penalties.",
            "estimatedBenefit": "Penalty of NPR 500/day until filed",
        })

    if month == 6 and day >= 15:
        suggestions.append({
            "type": "annual_filing",
            "priority": "medium",
            "title": "Annual Tax Return Coming Up",
            "description": "Nepal's fiscal year ends in mid-July (Ashadh end). Start preparing annual returns.",
            "estimatedBenefit": "Avoid last-minute rush and errors",
        })


def _suggest_industry_deductions(data: dict[str, Any], suggestions: list[dict]) -> None:
    cats = data.get("expense_categories", {})
    has_rd = any("research" in c.lower() or "development" in c.lower() or "r&d" in c.lower() for c in cats)
    has_export = any("export" in c.lower() or "overseas" in c.lower() for c in cats)

    if has_rd:
        suggestions.append({
            "type": "rd_credit",
            "priority": "medium",
            "title": "R&D Tax Credit Opportunity",
            "description": "Research & Development expenses may qualify for additional tax deductions or credits",
            "estimatedBenefit": "Up to 50% additional deduction on R&D costs",
        })

    if has_export:
        suggestions.append({
            "type": "export_benefit",
            "priority": "low",
            "title": "Export Incentives Available",
            "description": "Export-oriented businesses may qualify for tax holidays or reduced rates",
            "estimatedBenefit": "Reduced tax rate or exemption period",
        })


def _suggest_rounding_check(data: dict[str, Any], suggestions: list[dict]) -> None:
    rev = data["this_month_rev"]
    exp = data["total_expenses"]
    discrepancy = abs(rev - exp * 3)

    if exp > 0 and rev > 0 and (rev / exp) > 10:
        suggestions.append({
            "type": "revenue_expense_ratio",
            "priority": "low",
            "title": "High Revenue-to-Expense Ratio",
            "description": f"Revenue (NPR {rev:,.0f}) is {rev / max(exp, 1):.1f}x expenses (NPR {exp:,.0f}). Ensure all deductible expenses are captured.",
            "estimatedBenefit": "Potential tax savings from missed deductions",
        })

"""
AI Business Advisor Service — generates proactive insights, recommendations,
anomaly alerts, and business summaries by analyzing workspace data.
"""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone, timedelta
from typing import Any

from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.services.ai_config import AIProviderConfig, call_ollama_generate
from apps.rhinokhata.services.anomaly_detection_service import run_anomaly_detection
from apps.rhinokhata.services.blueprint_service import get_blueprint, get_recommended_plugins
from apps.rhinokhata.services.normalization_service import iso_now

logger = logging.getLogger(__name__)
config = AIProviderConfig()


# ── Data collection ──────────────────────────────────────────────────────────

def _collect_workspace_data(workspace_id: str) -> dict[str, Any]:
    """Collect all relevant business data for AI analysis."""
    now = datetime.now(timezone.utc)
    this_month = now.strftime("%Y-%m")
    last_month = (now - timedelta(days=30)).strftime("%Y-%m")
    today = now.strftime("%Y-%m-%d")

    sales = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "sales", "deletedAt": None},
        {"_id": 0, "payload": 1, "createdAt": 1},
    ))
    expenses = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "expenses", "deletedAt": None},
        {"_id": 0, "payload": 1, "createdAt": 1},
    ))
    customers = list(collection("parties").find(
        {"workspaceId": workspace_id, "kind": "customer", "deletedAt": None},
        {"_id": 0, "name": 1, "totalSpent": 1, "lastOrder": 1},
    ))
    inventory = list(collection("inventory").find(
        {"workspaceId": workspace_id, "deletedAt": None},
        {"_id": 0, "name": 1, "quantity": 1, "status": 1, "sellingPrice": 1},
    ))
    invoices = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "invoices", "deletedAt": None},
        {"_id": 0, "payload": 1},
    ))

    this_month_sales = [
        s for s in sales
        if str(s.get("createdAt", ""))[:7] == this_month
    ]
    last_month_sales = [
        s for s in sales
        if str(s.get("createdAt", ""))[:7] == last_month
    ]

    today_sales = [
        s for s in sales
        if str(s.get("createdAt", ""))[:10] == today
    ]

    month_rev = sum(float(s.get("payload", {}).get("amount", 0)) for s in this_month_sales)
    prev_rev = sum(float(s.get("payload", {}).get("amount", 0)) for s in last_month_sales)
    today_rev = sum(float(s.get("payload", {}).get("amount", 0)) for s in today_sales)
    month_exp = sum(float(e.get("payload", {}).get("amount", 0)) for e in expenses if str(e.get("createdAt", ""))[:7] == this_month)

    low_stock = [i for i in inventory if i.get("status") in ("Low Stock", "Out of Stock")]
    active_customers = [c for c in customers if c.get("lastOrder", "")[:7] == this_month]
    top_customers = sorted(customers, key=lambda c: float(c.get("totalSpent", 0)), reverse=True)[:5]
    unpaid_invoices = [i for i in invoices if i.get("payload", {}).get("status") == "Unpaid"]

    return {
        "period": {"this_month": this_month, "last_month": last_month, "today": today},
        "revenue": {
            "today": round(today_rev, 2),
            "this_month": round(month_rev, 2),
            "last_month": round(prev_rev, 2),
            "growth_pct": round(((month_rev - prev_rev) / max(prev_rev, 1)) * 100, 1),
        },
        "expenses": {"this_month": round(month_exp, 2)},
        "sales_count": {
            "this_month": len(this_month_sales),
            "today": len(today_sales),
            "total": len(sales),
        },
        "customers": {
            "total": len(customers),
            "active_this_month": len(active_customers),
            "top_5": [
                {"name": c.get("name", "Unknown"), "totalSpent": round(float(c.get("totalSpent", 0)), 2)}
                for c in top_customers
            ],
        },
        "inventory": {
            "total_items": len(inventory),
            "low_stock_count": len(low_stock),
            "low_stock_items": [i.get("name", "Unknown") for i in low_stock[:10]],
            "total_value": round(sum(
                float(i.get("quantity", 0)) * float(i.get("sellingPrice", 0))
                for i in inventory
            ), 2),
        },
        "unpaid_invoices_count": len(unpaid_invoices),
    }


# ── AI insight generation ────────────────────────────────────────────────────

def _build_insight_prompt(data: dict[str, Any]) -> str:
    return f"""You are a business advisor AI for a small business using RhinoKhata ERP.
Analyze the following business data and return exactly 4 actionable insights in JSON format.
Each insight must have: "type" (one of: revenue, expense, customer, inventory, growth, risk), 
"title" (short headline), "description" (1-2 sentences), "severity" (info/warning/critical), 
and "action" (what the business owner should do).

Business Data:
- This month revenue: NPR {data['revenue']['this_month']}
- Last month revenue: NPR {data['revenue']['last_month']}
- Revenue growth: {data['revenue']['growth_pct']}%
- Today's revenue: NPR {data['revenue']['today']}
- This month expenses: NPR {data['expenses']['this_month']}
- Total sales this month: {data['sales_count']['this_month']}
- Total customers: {data['customers']['total']}
- Active customers this month: {data['customers']['active_this_month']}
- Total inventory items: {data['inventory']['total_items']}
- Low stock items: {data['inventory']['low_stock_count']}
- Unpaid invoices: {data['unpaid_invoices_count']}

Return ONLY valid JSON array: {{"insights": [...]}}
"""


def _build_recommendation_prompt(data: dict[str, Any]) -> str:
    return f"""You are a business advisor AI. Based on this business data, suggest exactly 3 
actionable recommendations to improve the business. Each recommendation must have: 
"title", "description", "priority" (high/medium/low), and "category" (one of: operations, 
finance, growth, efficiency).

Business Data:
- Revenue growth: {data['revenue']['growth_pct']}%
- This month revenue: NPR {data['revenue']['this_month']}
- Expenses: NPR {data['expenses']['this_month']}
- Low stock count: {data['inventory']['low_stock_count']}
- Active customers: {data['customers']['active_this_month']} of {data['customers']['total']}
- Unpaid invoices: {data['unpaid_invoices_count']}

Return ONLY valid JSON: {{"recommendations": [...]}}
"""


def _build_summary_prompt(data: dict[str, Any]) -> str:
    return f"""You are a business advisor AI. Write a brief 2-3 sentence executive summary 
of this business's current health based on the data below. Be direct and honest.

- Monthly revenue: NPR {data['revenue']['this_month']} ({data['revenue']['growth_pct']}% vs last month)
- Monthly expenses: NPR {data['expenses']['this_month']}
- Customers: {data['customers']['active_this_month']} active of {data['customers']['total']} total
- Low stock alerts: {data['inventory']['low_stock_count']} items
- Unpaid invoices: {data['unpaid_invoices_count']}

Return ONLY: {{"summary": "your text here"}}
"""


def _call_ai(prompt: str, fallback: dict[str, Any]) -> dict[str, Any]:
    """Try AI generation, fall back to heuristic response on failure."""
    if not config.ollama_available:
        return fallback
    try:
        result = call_ollama_generate(
            prompt=prompt,
            model=config.local_model,
            system_prompt="You are a business data analyst. Return ONLY valid JSON. No markdown.",
            temperature=0.3,
        )
        text = (result or "").strip()
        if text.startswith("```"):
            text = text.split("\n", 1)[-1]
            text = text.rsplit("```", 1)[0]
        return json.loads(text)
    except Exception as e:
        logger.warning(f"AI advisor call failed: {e}")
        return fallback


# ── Public API ───────────────────────────────────────────────────────────────

def generate_insights(workspace_id: str) -> list[dict[str, Any]]:
    """Generate AI-powered business insights with anomaly detection alerts."""
    data = _collect_workspace_data(workspace_id)
    prompt = _build_insight_prompt(data)

    fallback = {"insights": _heuristic_insights(data)}
    result = _call_ai(prompt, fallback)
    insights = result.get("insights", fallback["insights"])

    # Append anomaly detection alerts as critical/warning insights
    try:
        anomaly_result = run_anomaly_detection(workspace_id, use_ai=False)
        if anomaly_result.get("anomalyCount", 0) > 0:
            for anomaly in anomaly_result.get("anomalies", []):
                sev = anomaly.get("severity", "low")
                insights.append({
                    "type": "risk",
                    "title": f"{sev.title()} Anomaly: {anomaly['type'].title()}",
                    "description": anomaly.get("reason", "Unusual transaction detected."),
                    "severity": "critical" if sev == "high" else "warning",
                    "action": anomaly.get("suggestedAction", "Review this transaction."),
                })
            summary = f"{anomaly_result['anomalyCount']} unusual transactions flagged"
            if anomaly_result.get("highCount", 0) > 0:
                summary += f" ({anomaly_result['highCount']} high severity)"
            insights.append({
                "type": "risk",
                "title": "Anomaly Detection Summary",
                "description": summary,
                "severity": "critical" if anomaly_result.get("highCount", 0) > 0 else "warning",
                "action": "Review flagged transactions in your expense/sales records.",
            })
    except Exception as exc:
        logger.warning("Anomaly detection integration failed: %s", exc)

    return insights


def generate_recommendations(workspace_id: str) -> list[dict[str, Any]]:
    """Generate actionable business recommendations."""
    data = _collect_workspace_data(workspace_id)
    prompt = _build_recommendation_prompt(data)

    fallback = {"recommendations": _heuristic_recommendations(data)}
    result = _call_ai(prompt, fallback)
    return result.get("recommendations", fallback["recommendations"])


def generate_summary(workspace_id: str) -> str:
    """Generate a short executive summary of business health."""
    data = _collect_workspace_data(workspace_id)
    prompt = _build_summary_prompt(data)

    fallback = {"summary": _heuristic_summary(data)}
    result = _call_ai(prompt, fallback)
    return result.get("summary", fallback["summary"])


def generate_health_score(workspace_id: str) -> dict[str, Any]:
    """Compute a Business Health Score (0-100) from workspace data."""
    data = _collect_workspace_data(workspace_id)
    scores: dict[str, float] = {}
    reasons: list[str] = []

    # 1. Revenue growth trend (0-25)
    growth = data["revenue"]["growth_pct"]
    if growth > 30:
        scores["revenue_trend"] = 25
        reasons.append("Strong revenue growth")
    elif growth > 15:
        scores["revenue_trend"] = 20
        reasons.append("Healthy revenue growth")
    elif growth > 5:
        scores["revenue_trend"] = 15
    elif growth > -5:
        scores["revenue_trend"] = 10
        reasons.append("Flat revenue growth")
    elif growth > -15:
        scores["revenue_trend"] = 5
        reasons.append("Revenue declining")
    else:
        scores["revenue_trend"] = 0
        reasons.append("Significant revenue decline")

    # 2. Profit margin (0-20)
    rev = data["revenue"]["this_month"]
    exp = data["expenses"]["this_month"]
    margin = ((rev - exp) / max(rev, 1)) * 100 if rev > 0 else 0
    if margin > 40:
        scores["profit_margin"] = 20
    elif margin > 25:
        scores["profit_margin"] = 16
    elif margin > 15:
        scores["profit_margin"] = 12
    elif margin > 5:
        scores["profit_margin"] = 8
    elif margin > -10:
        scores["profit_margin"] = 4
        reasons.append("Thin profit margin")
    else:
        scores["profit_margin"] = 0
        reasons.append("Operating at a loss")

    # 3. Expense ratio (0-15)
    exp_ratio = exp / max(rev, 1) if rev > 0 else 1
    if exp_ratio < 0.4:
        scores["expense_ratio"] = 15
    elif exp_ratio < 0.6:
        scores["expense_ratio"] = 12
    elif exp_ratio < 0.75:
        scores["expense_ratio"] = 9
    elif exp_ratio < 0.9:
        scores["expense_ratio"] = 5
        reasons.append("High expense ratio")
    else:
        scores["expense_ratio"] = 2
        reasons.append("Expenses near or exceeding revenue")

    # 4. Customer engagement (0-15)
    active = data["customers"]["active_this_month"]
    total_cust = data["customers"]["total"]
    engagement = active / max(total_cust, 1)
    if engagement > 0.7:
        scores["customer_engagement"] = 15
    elif engagement > 0.5:
        scores["customer_engagement"] = 12
    elif engagement > 0.3:
        scores["customer_engagement"] = 8
    elif engagement > 0.1:
        scores["customer_engagement"] = 4
        reasons.append("Low customer engagement")
    else:
        scores["customer_engagement"] = 1
        reasons.append("Very low customer engagement")

    # 5. Inventory health (0-15)
    total_inv = data["inventory"]["total_items"]
    low_stock = data["inventory"]["low_stock_count"]
    stock_ratio = low_stock / max(total_inv, 1)
    if stock_ratio == 0:
        scores["inventory_health"] = 15
    elif stock_ratio < 0.1:
        scores["inventory_health"] = 12
    elif stock_ratio < 0.2:
        scores["inventory_health"] = 9
    elif stock_ratio < 0.35:
        scores["inventory_health"] = 5
        reasons.append("Multiple low-stock items")
    else:
        scores["inventory_health"] = 2
        reasons.append("Many items low or out of stock")

    # 6. Invoice health (0-10)
    unpaid = data["unpaid_invoices_count"]
    if unpaid == 0:
        scores["invoice_health"] = 10
    elif unpaid <= 3:
        scores["invoice_health"] = 8
    elif unpaid <= 6:
        scores["invoice_health"] = 5
        reasons.append(f"{unpaid} unpaid invoices")
    elif unpaid <= 10:
        scores["invoice_health"] = 3
        reasons.append(f"{unpaid} unpaid invoices")
    else:
        scores["invoice_health"] = 1
        reasons.append("Many unpaid invoices")

    total = round(sum(scores.values()), 1)

    # Grade
    if total >= 85:
        grade = "excellent"
    elif total >= 70:
        grade = "good"
    elif total >= 50:
        grade = "fair"
    elif total >= 30:
        grade = "poor"
    else:
        grade = "critical"

    return {
        "score": total,
        "grade": grade,
        "max_score": 100,
        "components": scores,
        "reasons": reasons[:4],
        "period": data["period"],
    }


def get_business_snapshot(workspace_id: str) -> dict[str, Any]:
    """Get raw business snapshot without AI (always available)."""
    return _collect_workspace_data(workspace_id)


def _collect_industry_metrics(workspace_id: str) -> dict[str, Any]:
    """Collect industry-specific metrics for richer recommendations."""
    ws = collection("workspaces").find_one({"id": workspace_id}, {"_id": 0, "industrySlug": 1})
    if not ws:
        return {}
    slug = ws.get("industrySlug", "")
    metrics: dict[str, Any] = {"industry": slug}

    if slug == "hotel":
        rooms = list(collection("inventory").find(
            {"workspaceId": workspace_id, "deletedAt": None, "type": "room"},
            {"_id": 0, "name": 1, "status": 1, "quantity": 1},
        ))
        total_rooms = len(rooms)
        booked = sum(1 for r in rooms if r.get("status") == "booked")
        metrics["occupancy_rate"] = round(booked / max(total_rooms, 1) * 100, 1)
        metrics["total_rooms"] = total_rooms
        metrics["booked_rooms"] = booked

        bookings = list(collection("records").find(
            {"workspaceId": workspace_id, "kind": "booking", "deletedAt": None},
            {"_id": 0, "payload": 1, "createdAt": 1},
        ))
        metrics["total_bookings"] = len(bookings)
        metrics["avg_booking_value"] = round(sum(
            float(b.get("payload", {}).get("amount", 0)) for b in bookings
        ) / max(len(bookings), 1), 2)

    elif slug == "restaurant":
        records = list(collection("records").find(
            {"workspaceId": workspace_id, "kind": "sales", "deletedAt": None},
            {"_id": 0, "payload": 1, "createdAt": 1},
        ))
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        today_orders = [r for r in records if str(r.get("createdAt", ""))[:10] == today]
        metrics["orders_today"] = len(today_orders)
        metrics["avg_order_value"] = round(sum(
            float(r.get("payload", {}).get("amount", 0)) for r in records
        ) / max(len(records), 1), 2)

        tables = list(collection("inventory").find(
            {"workspaceId": workspace_id, "deletedAt": None, "type": "table"},
            {"_id": 0},
        ))
        metrics["total_tables"] = len(tables)

    elif slug in ("pharmacy", "hospital", "clinic"):
        inventory = list(collection("inventory").find(
            {"workspaceId": workspace_id, "deletedAt": None},
            {"_id": 0, "quantity": 1, "expiryDate": 1, "name": 1},
        ))
        now = datetime.now(timezone.utc)
        expiring_soon = sum(1 for i in inventory if i.get("expiryDate") and i["expiryDate"] < (now + timedelta(days=90)).isoformat())
        metrics["total_products"] = len(inventory)
        metrics["expiring_soon"] = expiring_soon

    elif slug in ("retail", "wholesale", "ecommerce"):
        data = _collect_workspace_data(workspace_id)
        metrics["low_stock_pct"] = round(
            data["inventory"]["low_stock_count"] / max(data["inventory"]["total_items"], 1) * 100, 1
        )
        metrics["revenue_per_customer"] = round(
            data["revenue"]["this_month"] / max(data["customers"]["active_this_month"], 1), 2
        )

    elif slug == "manufacturing":
        work_orders = list(collection("records").find(
            {"workspaceId": workspace_id, "kind": "work_order", "deletedAt": None},
            {"_id": 0, "payload": 1},
        ))
        total_wo = len(work_orders)
        completed = sum(1 for wo in work_orders if wo.get("payload", {}).get("status") == "completed")
        metrics["total_work_orders"] = total_wo
        metrics["completion_rate"] = round(completed / max(total_wo, 1) * 100, 1)

    return metrics


def _estimate_monetized_roi(slug: str, data: dict[str, Any], industry_metrics: dict[str, Any]) -> str:
    """Compute monetized ROI estimate in NPR."""
    rev = data["revenue"]["this_month"]
    low_stock = data["inventory"]["low_stock_count"]
    unpaid = data["unpaid_invoices_count"]
    active_cust = data["customers"]["active_this_month"]
    total_cust = data["customers"]["total"]

    estimates_npr: dict[str, str] = {}

    # Revenue-based ROI estimates
    if rev > 0:
        estimates_npr["crm"] = f"NPR {int(rev * 0.18):,}/mo"  # 18% revenue increase
        estimates_npr["loyalty"] = f"NPR {int(rev * 0.12):,}/mo"  # 12% repeat purchase boost
        estimates_npr["whatsapp"] = f"NPR {int(rev * 0.08):,}/mo"  # 8% recovery
        estimates_npr["email_marketing"] = f"NPR {int(rev * 0.10):,}/mo"  # 10% re-engagement
        estimates_npr["analytics"] = f"NPR {int(rev * 0.05):,}/mo"  # 5% optimization
        estimates_npr["revenue_ai"] = f"NPR {int(rev * 0.15):,}/mo"  # 15% revenue optimization
        estimates_npr["dynamic_pricing"] = f"NPR {int(rev * 0.10):,}/mo"  # 10% yield

    # Cost-savings based estimates
    if low_stock > 0:
        estimates_npr["inventory_ai"] = f"NPR {int(low_stock * 5000):,}/mo saved"
        estimates_npr["supplier_portal"] = f"NPR {int(low_stock * 3000):,}/mo saved"

    if unpaid > 0:
        estimates_npr["sms_reminder"] = f"NPR {int(unpaid * 2000):,}/mo recovered"
        estimates_npr["automated_billing"] = f"NPR {int(unpaid * 3500):,}/mo recovered"

    if total_cust > 0 and active_cust < total_cust * 0.5:
        estimates_npr["guest_app"] = "25% more repeat visits"
        estimates_npr["member_app"] = "30% higher retention"
        estimates_npr["online_booking"] = f"{int(active_cust * 0.3)} more bookings/mo"

    if "expiring_soon" in industry_metrics and industry_metrics["expiring_soon"] > 0:
        estimates_npr["medicine_forecast"] = f"NPR {int(industry_metrics['expiring_soon'] * 2000):,}/mo saved"

    if "occupancy_rate" in industry_metrics and industry_metrics["occupancy_rate"] < 60:
        estimates_npr["channel_manager"] = f"+{int(60 - industry_metrics['occupancy_rate'])}% occupancy"
        estimates_npr["dynamic_pricing"] = f"NPR {int(rev * 0.12):,}/mo additional"

    return estimates_npr.get(slug, "")


def generate_plugin_recommendations(workspace_id: str) -> list[dict[str, Any]]:
    """Recommend plugins from the industry blueprint based on business data with monetized ROI."""
    data = _collect_workspace_data(workspace_id)
    industry_metrics = _collect_industry_metrics(workspace_id)
    ws = collection("workspaces").find_one({"id": workspace_id}, {"_id": 0, "industrySlug": 1})
    if not ws:
        return []
    slug = ws.get("industrySlug", "")
    if not slug:
        return []

    blueprint = get_blueprint(slug)
    if not blueprint:
        return []

    plugins = get_recommended_plugins(slug)
    installed = list(collection("workspace_plugins").find(
        {"workspaceId": workspace_id, "status": {"$in": ["installed", "enabled"]}},
        {"_id": 0, "pluginSlug": 1},
    ))
    installed_slugs = {p["pluginSlug"] for p in installed}

    recs: list[dict[str, Any]] = []
    low_stock = data["inventory"]["low_stock_count"]
    unpaid = data["unpaid_invoices_count"]
    rev_growth = data["revenue"]["growth_pct"]
    cust_ratio = data["customers"]["active_this_month"] / max(data["customers"]["total"], 1)
    active_cust = data["customers"]["active_this_month"]

    for p in plugins:
        pslug = p["slug"]
        if pslug in installed_slugs:
            continue  # Skip already installed plugins

        impact = "medium"
        reason = f"Recommended for {blueprint.get('industry', 'your industry')}"

        # Context-aware impact scoring
        if pslug in ("crm", "loyalty") and cust_ratio < 0.5 and active_cust > 3:
            impact = "high"
            reason = f"Boost customer retention — only {cust_ratio * 100:.0f}% of customers were active this month"
        elif pslug in ("whatsapp", "sms_reminder", "email_marketing") and unpaid > 3:
            impact = "high"
            reason = f"Follow up on {unpaid} unpaid invoices automatically"
        elif pslug in ("inventory_ai", "medicine_forecast", "supplier_portal") and low_stock > 3:
            impact = "high"
            reason = f"Auto-reorder for {low_stock} low-stock items to prevent stockouts"
        elif pslug in ("analytics", "revenue_ai", "dynamic_pricing") and rev_growth < 5:
            impact = "medium"
            reason = "Identify growth opportunities with data-driven insights"
        elif pslug in ("online_booking", "reservation", "guest_app", "member_app"):
            impact = "high" if cust_ratio < 0.4 else "medium"
            reason = "Make it easy for customers to book and engage"
        elif pslug in ("automated_billing", "invoice_templates", "tax_calculator"):
            impact = "high" if unpaid > 5 else "medium"
            reason = "Streamline billing and reduce payment delays"
        elif pslug in ("project_management", "time_tracking"):
            impact = "medium"
            reason = "Track project profitability and team utilization"
        elif pslug in ("staff_commission", "pt_management", "housekeeping_ai"):
            impact = "medium"
            reason = "Optimize staff operations and productivity"

        # Industry-specific reasons
        if slug == "hotel" and "occupancy_rate" in industry_metrics:
            occ = industry_metrics["occupancy_rate"]
            if pslug == "channel_manager" and occ < 60:
                impact = "high"
                reason = f"Occupancy is only {occ}% — sync with booking channels to fill rooms"
            elif pslug == "dynamic_pricing" and occ < 70:
                impact = "high"
                reason = f"Dynamic pricing could increase occupancy from {occ}%"
            elif pslug == "housekeeping_ai":
                reason = f"Optimize housekeeping for {industry_metrics.get('total_rooms', 0)} rooms"

        if slug == "restaurant":
            if pslug == "kitchen_display":
                impact = "high"
                reason = f"Speed up order preparation for {industry_metrics.get('orders_today', 0)} daily orders"
            elif pslug == "qr_menu" and industry_metrics.get("total_tables", 0) > 5:
                impact = "high"
                reason = "Contactless ordering for dine-in customers"

        if slug in ("pharmacy", "hospital", "clinic"):
            expiring = industry_metrics.get("expiring_soon", 0)
            if pslug == "medicine_forecast" and expiring > 5:
                impact = "high"
                reason = f"{expiring} products expiring soon — reduce wastage with forecast"

        monetized_roi = _estimate_monetized_roi(pslug, data, industry_metrics)

        recs.append({
            "slug": pslug,
            "name": pslug.replace("_", " ").title(),
            "priority": p.get("priority", 99),
            "impact": impact,
            "reason": reason,
            "estimatedBenefit": monetized_roi or _estimate_plugin_benefit(pslug, data),
            "estimatedRevenueIncrease": monetized_roi,
        })

    # Save recommendation history
    try:
        collection("advisor_recommendations").insert_one({
            "workspaceId": workspace_id,
            "generatedAt": iso_now(),
            "industryMetrics": industry_metrics,
            "recommendations": recs[:8],
        })
    except Exception as exc:
        logger.warning("Failed to save recommendation history: %s", exc)

    return sorted(recs, key=lambda r: (0 if r["impact"] == "high" else 1 if r["impact"] == "medium" else 2, r["priority"]))


def _estimate_plugin_benefit(slug: str, data: dict[str, Any]) -> str:
    """Estimate the potential benefit of installing a plugin."""
    estimates = {
        "crm": "15-25% customer retention improvement",
        "loyalty": "10-18% repeat purchase increase",
        "whatsapp": "30% faster payment collection",
        "sms_reminder": "25% reduction in overdue invoices",
        "email_marketing": "12-20% customer re-engagement",
        "online_booking": "20-35% more appointments",
        "reservation": "15-25% booking conversion",
        "guest_app": "Higher guest satisfaction scores",
        "member_app": "Improved member retention",
        "analytics": "Data-driven decision making",
        "revenue_ai": "5-15% revenue optimization",
        "dynamic_pricing": "8-12% yield improvement",
        "inventory_ai": "20% reduction in stockouts",
        "medicine_forecast": "15-20% expiry loss reduction",
        "supplier_portal": "25% faster reordering",
        "automated_billing": "40% faster invoice processing",
        "invoice_templates": "Professional branding on invoices",
        "tax_calculator": "Accurate tax estimation",
        "project_management": "20% project delivery improvement",
        "time_tracking": "Better billable hour capture",
        "staff_commission": "Transparent commission tracking",
        "pt_management": "30% more personal training bookings",
        "housekeeping_ai": "25% faster room turnaround",
        "barcode_scanner": "50% faster checkout",
        "drug_interaction": "Patient safety improvement",
        "narcotics_register": "Regulatory compliance",
        "prescription_ai": "40% faster prescription processing",
        "kitchen_display": "30% faster order preparation",
        "qr_menu": "Contactless dining experience",
        "delivery": "End-to-end delivery management",
        "channel_manager": "Multi-channel rate synchronization",
        "community_app": "Higher member engagement",
        "access_control": "Secure facility access",
        "nutrition_planning": "Value-added member service",
        "online_ordering": "20-30% more orders",
    }
    return estimates.get(slug, "Improved operational efficiency")


def check_ai_health() -> dict[str, Any]:
    """Check if AI provider is available."""
    return {
        "ollama_available": config.ollama_available,
        "gemini_available": config.gemini_available,
        "model": config.local_model,
    }


# ── Heuristic fallbacks ──────────────────────────────────────────────────────

def _heuristic_insights(data: dict[str, Any]) -> list[dict[str, Any]]:
    insights = []

    if data["revenue"]["growth_pct"] > 20:
        insights.append({
            "type": "growth",
            "title": "Strong Revenue Growth",
            "description": f"Revenue grew {data['revenue']['growth_pct']}% this month. Keep up the momentum!",
            "severity": "info",
            "action": "Analyze what's driving growth and double down on those channels.",
        })
    elif data["revenue"]["growth_pct"] < -10:
        insights.append({
            "type": "revenue",
            "title": "Revenue Decline Detected",
            "description": f"Revenue dropped {abs(data['revenue']['growth_pct'])}% compared to last month.",
            "severity": "warning",
            "action": "Review sales activity and customer engagement to identify the cause.",
        })

    if data["inventory"]["low_stock_count"] > 0:
        insights.append({
            "type": "inventory",
            "title": "Low Stock Alert",
            "description": f"{data['inventory']['low_stock_count']} items are running low: {', '.join(data['inventory']['low_stock_items'][:3])}.",
            "severity": "warning",
            "action": "Place reorder requests for low-stock items before they run out.",
        })

    if data["unpaid_invoices_count"] > 5:
        insights.append({
            "type": "risk",
            "title": "Unpaid Invoices Piling Up",
            "description": f"You have {data['unpaid_invoices_count']} unpaid invoices that need attention.",
            "severity": "warning",
            "action": "Send payment reminders or call customers with outstanding balances.",
        })

    cust_ratio = data["customers"]["active_this_month"] / max(data["customers"]["total"], 1)
    if cust_ratio < 0.3 and data["customers"]["total"] > 5:
        insights.append({
            "type": "customer",
            "title": "Low Customer Engagement",
            "description": f"Only {data['customers']['active_this_month']} of {data['customers']['total']} customers were active this month.",
            "severity": "info",
            "action": "Run a re-engagement campaign or offer loyalty discounts.",
        })

    if data["expenses"]["this_month"] > data["revenue"]["this_month"] * 0.8 and data["revenue"]["this_month"] > 0:
        insights.append({
            "type": "expense",
            "title": "High Expense Ratio",
            "description": f"Expenses are {data['expenses']['this_month'] / max(data['revenue']['this_month'], 1) * 100:.0f}% of revenue.",
            "severity": "critical",
            "action": "Review expense categories and identify cost-cutting opportunities.",
        })

    if not insights:
        insights.append({
            "type": "info",
            "title": "Business Looking Healthy",
            "description": "Your key metrics are within normal range. Keep running the business smoothly!",
            "severity": "info",
            "action": "Continue monitoring your dashboard for any changes.",
        })

    return insights


def _heuristic_recommendations(data: dict[str, Any]) -> list[dict[str, Any]]:
    recs = []

    if data["inventory"]["low_stock_count"] > 3:
        recs.append({
            "title": "Optimize Inventory Reordering",
            "description": f"Set up auto-reorder alerts for {data['inventory']['low_stock_count']} low-stock items to prevent stockouts.",
            "priority": "high",
            "category": "operations",
        })

    if data["unpaid_invoices_count"] > 3:
        recs.append({
            "title": "Follow Up on Unpaid Invoices",
            "description": f"Send automated reminders for {data['unpaid_invoices_count']} overdue invoices to improve cash flow.",
            "priority": "high",
            "category": "finance",
        })

    cust_ratio = data["customers"]["active_this_month"] / max(data["customers"]["total"], 1)
    if cust_ratio < 0.5 and data["customers"]["total"] > 3:
        recs.append({
            "title": "Boost Customer Retention",
            "description": f"Only {cust_ratio * 100:.0f}% of customers were active. Launch a loyalty program or email campaign.",
            "priority": "medium",
            "category": "growth",
        })

    if data["expenses"]["this_month"] > data["revenue"]["this_month"] * 0.7 and data["revenue"]["this_month"] > 0:
        recs.append({
            "title": "Review Expense Categories",
            "description": "Expenses are high relative to revenue. Audit spending and identify non-essential costs.",
            "priority": "medium",
            "category": "efficiency",
        })

    if data["revenue"]["growth_pct"] < 5:
        recs.append({
            "title": "Explore New Revenue Streams",
            "description": "Revenue growth is flat. Consider adding new products, services, or marketing channels.",
            "priority": "low",
            "category": "growth",
        })

    if len(recs) < 3:
        recs.append({
            "title": "Run a Financial Health Check",
            "description": "Generate a P&L statement and balance sheet to get a complete financial picture.",
            "priority": "low",
            "category": "finance",
        })

    return recs[:3]


def _heuristic_summary(data: dict[str, Any]) -> str:
    growth = data["revenue"]["growth_pct"]
    rev = data["revenue"]["this_month"]
    exp = data["expenses"]["this_month"]
    profit = rev - exp
    direction = "up" if growth > 0 else "down"
    return (
        f"Monthly revenue is NPR {rev:,.0f} ({direction} {abs(growth)}% vs last month) "
        f"with NPR {profit:,.0f} net profit. "
        f"{data['customers']['active_this_month']} active customers and "
        f"{data['inventory']['low_stock_count']} low-stock items need attention. "
        f"Overall business health is {'strong' if profit > 0 and growth > 0 else 'stable'}."
    )

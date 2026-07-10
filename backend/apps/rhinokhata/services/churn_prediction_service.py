"""
Churn Prediction Service — analyzes customer purchase patterns to predict churn risk.

Flags customers with declining engagement, long inactivity,
dropping order values, and changing purchase frequency.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone, timedelta
from typing import Any

from apps.rhinokhata.data.mongo import collection

logger = logging.getLogger(__name__)

CHURN_DAYS_HIGH = 60
CHURN_DAYS_MEDIUM = 30
CHURN_DAYS_LOW = 14


def run_churn_prediction(workspace_id: str) -> dict[str, Any]:
    """
    Analyze customer data and predict churn risk.

    Returns dict with:
      - churnPredictions: list of at-risk customers
      - totalAtRisk: count of customers at risk
      - highRiskCount: high severity count
      - churnRate: overall churn rate percentage
    """
    predictions: list[dict[str, Any]] = []
    now = datetime.now(timezone.utc)
    this_month = now.strftime("%Y-%m")
    last_month = (now - timedelta(days=30)).strftime("%Y-%m")

    customers = list(collection("parties").find(
        {"workspaceId": workspace_id, "kind": "customer", "deletedAt": None},
        {"_id": 0, "name": 1, "totalSpent": 1, "lastOrder": 1, "totalOrders": 1, "phone": 1, "email": 1, "createdAt": 1},
    ))

    sales = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "sales", "deletedAt": None},
        {"_id": 0, "payload": 1, "createdAt": 1},
    ))

    # Build per-customer sales data
    customer_sales: dict[str, list[dict]] = {}
    for s in sales:
        p = s.get("payload", {})
        name = str(p.get("customerName", p.get("customer", ""))).strip()
        if name and name != "Walk-in":
            customer_sales.setdefault(name, []).append(s)

    for customer in customers:
        name = str(customer.get("name", "")).strip()
        if not name:
            continue

        last_order_str = customer.get("lastOrder", "")
        total_orders = int(customer.get("totalOrders", 0))
        total_spent = float(customer.get("totalSpent", 0))
        created_str = customer.get("createdAt", "")

        # Days since last order
        days_since_order = _days_since(last_order_str, now)
        if days_since_order is None:
            continue

        # Customer age in days
        customer_age = _days_since(created_str, now) or 1

        # Get this customer's sales history
        c_sales = customer_sales.get(name, [])
        this_month_sales = [s for s in c_sales if str(s.get("createdAt", ""))[:7] == this_month]
        last_month_sales = [s for s in c_sales if str(s.get("createdAt", ""))[:7] == last_month]

        this_month_count = len(this_month_sales)
        last_month_count = len(last_month_sales)
        this_month_total = sum(float(s.get("payload", {}).get("amount", 0)) for s in this_month_sales)
        last_month_total = sum(float(s.get("payload", {}).get("amount", 0)) for s in last_month_sales)

        # Compute churn risk factors
        risk_score = 0
        reasons: list[str] = []

        # Factor 1: Recency (days since last order)
        if days_since_order >= CHURN_DAYS_HIGH:
            risk_score += 40
            reasons.append(f"No order in {days_since_order} days")
        elif days_since_order >= CHURN_DAYS_MEDIUM:
            risk_score += 25
            reasons.append(f"No order in {days_since_order} days")
        elif days_since_order >= CHURN_DAYS_LOW:
            risk_score += 10

        # Factor 2: Frequency decline
        if last_month_count > 0 and this_month_count < last_month_count:
            decline_pct = ((last_month_count - this_month_count) / last_month_count) * 100
            if decline_pct >= 50:
                risk_score += 20
                reasons.append(f"Order frequency dropped {decline_pct:.0f}% month-over-month")
            elif decline_pct >= 25:
                risk_score += 10
                reasons.append(f"Order frequency down {decline_pct:.0f}%")

        # Factor 3: Value decline
        if last_month_total > 0 and this_month_total < last_month_total:
            value_decline = ((last_month_total - this_month_total) / last_month_total) * 100
            if value_decline >= 50:
                risk_score += 15
                reasons.append(f"Order value dropped {value_decline:.0f}%")
            elif value_decline >= 25:
                risk_score += 8

        # Factor 4: Low total orders for customer age
        expected_orders = max(customer_age // 30, 1)
        if total_orders < expected_orders * 0.3 and total_orders <= 2:
            risk_score += 10
            reasons.append("Only made 1-2 purchases since joining")

        # Factor 5: One-time customer with old last order
        if total_orders <= 1 and days_since_order >= 14:
            risk_score += 15
            if "Only made 1-2 purchases" not in str(reasons):
                reasons.append("One-time customer, never returned")

        # Determine severity
        if risk_score >= 50:
            severity = "high"
        elif risk_score >= 25:
            severity = "medium"
        else:
            severity = "low"

        if risk_score >= 15:
            avg_order = total_spent / max(total_orders, 1)
            predictions.append({
                "customerName": name,
                "riskScore": risk_score,
                "severity": severity,
                "daysSinceLastOrder": days_since_order,
                "totalOrders": total_orders,
                "totalSpent": round(total_spent, 2),
                "averageOrderValue": round(avg_order, 2),
                "reasons": reasons,
                "phone": customer.get("phone", ""),
                "email": customer.get("email", ""),
            })

    # Sort by risk score descending
    predictions.sort(key=lambda p: p["riskScore"], reverse=True)

    total_customers = len(customers)
    at_risk = len(predictions)
    high_risk = sum(1 for p in predictions if p["severity"] == "high")
    churn_rate = round((at_risk / max(total_customers, 1)) * 100, 1)

    return {
        "churnPredictions": predictions[:20],
        "totalAtRisk": at_risk,
        "highRiskCount": high_risk,
        "totalCustomers": total_customers,
        "churnRate": churn_rate,
    }


def _days_since(date_str: str, now: datetime) -> int | None:
    if not date_str:
        return None
    try:
        dt = datetime.fromisoformat(str(date_str).replace("Z", "+00:00"))
        return (now - dt).days
    except (ValueError, TypeError):
        return None

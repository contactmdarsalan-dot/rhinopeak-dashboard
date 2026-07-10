"""
Forecast Service — predicts demand, revenue, and sales trends
using moving averages and linear trend analysis on historical data.
"""

from __future__ import annotations

import logging
from collections import defaultdict
from datetime import datetime, timezone, timedelta
from typing import Any

from apps.rhinokhata.data.mongo import collection

logger = logging.getLogger(__name__)


def generate_forecast(workspace_id: str) -> dict[str, Any]:
    """
    Generate demand and revenue forecasts based on historical data.

    Returns dict with:
      - revenueForecast: next 30 days projected revenue
      - salesForecast: next 7 days projected sales count
      - trend: overall trend direction and confidence
      - monthlyProjection: projected month-end values
    """
    now = datetime.now(timezone.utc)
    this_month = now.strftime("%Y-%m")

    sales = list(collection("records").find(
        {"workspaceId": workspace_id, "kind": "sales", "deletedAt": None},
        {"_id": 0, "payload": 1, "createdAt": 1},
    ))

    if not sales:
        return _empty_forecast()

    # Build daily revenue series for last 90 days
    daily_revenue: dict[str, float] = defaultdict(float)
    daily_count: dict[str, int] = defaultdict(int)

    for s in sales:
        date = str(s.get("createdAt", ""))[:10]
        if not date:
            continue
        amt = float(s.get("payload", {}).get("amount", 0))
        daily_revenue[date] += amt
        daily_count[date] += 1

    # Sort dates
    sorted_dates = sorted(daily_revenue.keys())
    if not sorted_dates:
        return _empty_forecast()

    last_date = datetime.fromisoformat(sorted_dates[-1])

    # Compute 7-day moving averages for revenue
    revenue_values = [daily_revenue[d] for d in sorted_dates[-30:]]
    ma_7 = _moving_average(revenue_values, 7) if len(revenue_values) >= 7 else revenue_values

    # Trend: compare last 7 days to previous 7 days
    last_7 = sum(revenue_values[-7:]) if len(revenue_values) >= 7 else sum(revenue_values)
    prev_7 = sum(revenue_values[-14:-7]) if len(revenue_values) >= 14 else sum(revenue_values[:-7]) if len(revenue_values) > 7 else last_7

    trend_direction = "up" if last_7 > prev_7 * 1.05 else "down" if last_7 < prev_7 * 0.95 else "stable"
    trend_pct = round(((last_7 - prev_7) / max(prev_7, 1)) * 100, 1) if prev_7 > 0 else 0

    # Forecast next 30 days revenue
    avg_daily_recent = last_7 / max(len(revenue_values[-7:]) if len(revenue_values) >= 7 else 1, 1)
    growth_factor = 1 + (trend_pct / 100) if trend_direction == "up" else 1 - (abs(trend_pct) / 200) if trend_direction == "down" else 1.0

    projected_daily = avg_daily_recent * growth_factor
    next_30_days = int(projected_daily * 30)

    # Forecast next 7 days sales count
    recent_counts = [daily_count.get(d, 0) for d in sorted_dates[-7:]]
    avg_daily_count = sum(recent_counts) / max(len(recent_counts), 1)
    next_7_count = int(avg_daily_count * 7 * growth_factor)

    # Monthly projection
    month_dates = [d for d in sorted_dates if d[:7] == this_month]
    month_rev = sum(daily_revenue[d] for d in month_dates)
    days_elapsed = max(len(month_dates), 1)
    days_in_month = 30
    projected_month_rev = round((month_rev / days_elapsed) * days_in_month, 2)

    # Inventory demand forecast (if data available)
    inventory = list(collection("inventory").find(
        {"workspaceId": workspace_id, "deletedAt": None},
        {"_id": 0, "name": 1, "quantity": 1, "sellingPrice": 1, "status": 1},
    ))
    low_stock = [i for i in inventory if i.get("status") in ("Low Stock", "Out of Stock")]

    # Build top-selling products by sales count
    product_sales: dict[str, float] = defaultdict(float)
    for s in sales:
        p = s.get("payload", {})
        items = p.get("items", [])
        if isinstance(items, list):
            for item in items:
                name = item.get("name", item.get("productName", "Unknown"))
                qty = float(item.get("quantity", 1))
                product_sales[name] += qty

    top_products = sorted(product_sales.items(), key=lambda x: x[1], reverse=True)[:5]

    # Restock recommendations
    restock_recommendations: list[dict] = []
    for item in low_stock:
        name = item.get("name", "Unknown")
        qty = item.get("quantity", 0)
        demand_rate = product_sales.get(name, 0) / max(days_elapsed, 1)
        suggested_qty = max(int(demand_rate * 14) - int(qty), 10)
        restock_recommendations.append({
            "productName": name,
            "currentStock": int(qty),
            "dailyDemand": round(demand_rate, 2),
            "suggestedRestockQty": suggested_qty,
        })

    confidence = "high" if len(revenue_values) >= 21 else "medium" if len(revenue_values) >= 7 else "low"

    return {
        "revenueForecast": {
            "next30Days": round(next_30_days, 2),
            "dailyAverage": round(projected_daily, 2),
            "movingAverage7Day": [round(v, 2) for v in ma_7[-7:]],
        },
        "salesForecast": {
            "next7Days": next_7_count,
            "dailyAverage": round(avg_daily_count, 2),
        },
        "monthlyProjection": {
            "currentMonth": round(month_rev, 2),
            "projectedEndOfMonth": projected_month_rev,
            "daysElapsed": days_elapsed,
        },
        "trend": {
            "direction": trend_direction,
            "percentage": trend_pct,
            "confidence": confidence,
        },
        "inventoryForecast": {
            "lowStockCount": len(low_stock),
            "restockRecommendations": restock_recommendations[:5],
        },
        "topProducts": [{"name": n, "sold": int(c)} for n, c in top_products],
        "period": {
            "startDate": sorted_dates[0],
            "endDate": sorted_dates[-1],
            "totalDays": len(sorted_dates),
        },
    }


def _moving_average(values: list[float], window: int) -> list[float]:
    if len(values) < window:
        return values
    return [
        sum(values[i - window:i]) / window
        for i in range(window, len(values) + 1)
    ]


def _empty_forecast() -> dict[str, Any]:
    return {
        "revenueForecast": {"next30Days": 0, "dailyAverage": 0, "movingAverage7Day": []},
        "salesForecast": {"next7Days": 0, "dailyAverage": 0},
        "monthlyProjection": {"currentMonth": 0, "projectedEndOfMonth": 0, "daysElapsed": 0},
        "trend": {"direction": "stable", "percentage": 0, "confidence": "low"},
        "inventoryForecast": {"lowStockCount": 0, "restockRecommendations": []},
        "topProducts": [],
        "period": {"startDate": "", "endDate": "", "totalDays": 0},
    }

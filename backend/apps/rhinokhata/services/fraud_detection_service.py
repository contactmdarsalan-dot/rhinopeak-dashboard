"""
Fraud Detection Service — heuristic-based transaction anomaly flagger.

Flags suspicious patterns: duplicate invoices, unusual amounts,
structuring, after-hours transactions, and category anomalies.
"""

from __future__ import annotations

import logging
from collections import Counter
from datetime import datetime, timezone, timedelta
from typing import Any
from statistics import mean, stdev

from apps.rhinokhata.data.mongo import collection

logger = logging.getLogger(__name__)

HIGH_SEVERITY_THRESHOLD = 7
MEDIUM_SEVERITY_THRESHOLD = 4


def run_fraud_detection(workspace_id: str) -> dict[str, Any]:
    """
    Analyze workspace transactions for fraud indicators.

    Returns dict with:
      - fraudAlerts: list of alert objects
      - alertCount: total count
      - highCount: high severity count
    """
    alerts: list[dict[str, Any]] = []

    now = datetime.now(timezone.utc)
    this_month = now.strftime("%Y-%m")
    today = now.strftime("%Y-%m-%d")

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

    all_txns = sales + invoices + expenses

    # 1. Duplicate invoice detection
    dedup_map: dict[tuple[str, float, str], list[dict]] = {}
    for inv in invoices:
        p = inv.get("payload", {})
        customer = str(p.get("customerName", p.get("customer", ""))).strip()
        amount = float(p.get("amount", 0))
        date = str(inv.get("createdAt", ""))[:10]
        key = (customer, amount, date)
        dedup_map.setdefault(key, []).append(inv)

    for key, matches in dedup_map.items():
        if len(matches) > 1:
            customer, amount, date = key
            alerts.append({
                "type": "duplicate_invoice",
                "severity": "high",
                "score": 9,
                "title": "Duplicate Invoice Detected",
                "description": f"{len(matches)} invoices for NPR {amount:,.2f} to {customer or 'unknown'} on {date}",
                "suggestedAction": "Verify these invoices and cancel duplicates",
                "count": len(matches),
            })

    # 2. Unusual high-value transactions (>3 stddev from mean)
    sale_amounts = [float(s.get("payload", {}).get("amount", 0)) for s in sales if s.get("payload")]
    if len(sale_amounts) >= 5:
        m = mean(sale_amounts)
        s = stdev(sale_amounts) if len(sale_amounts) > 1 else 0
        threshold = m + 3 * s
        for s_txn in sales:
            amt = float(s_txn.get("payload", {}).get("amount", 0))
            if amt > threshold > 0:
                alerts.append({
                    "type": "unusual_amount",
                    "severity": "medium",
                    "score": 6,
                    "title": "Unusually High Transaction",
                    "description": f"Sale of NPR {amt:,.2f} is {((amt - m) / max(s, 1)):.1f}x above average of NPR {m:,.2f}",
                    "suggestedAction": "Review this transaction for legitimacy",
                    "amount": amt,
                })

    # 3. After-hours transactions (before 6 AM or after 10 PM)
    for txn in all_txns:
        created = txn.get("createdAt", "")
        try:
            dt = datetime.fromisoformat(str(created).replace("Z", "+00:00"))
            hour = dt.hour
            if hour < 6 or hour >= 22:
                p = txn.get("payload", {})
                amt = float(p.get("amount", 0))
                txn_type = txn.get("kind", "transaction")
                alerts.append({
                    "type": "after_hours",
                    "severity": "low",
                    "score": 2,
                    "title": "After-Hours Transaction",
                    "description": f"{txn_type.title()} of NPR {amt:,.2f} at {dt.strftime('%H:%M')}",
                    "suggestedAction": "Confirm this was an authorized transaction",
                    "time": dt.strftime("%H:%M"),
                })
        except (ValueError, TypeError):
            pass

    # 4. Structuring detection — multiple transactions just below round thresholds
    thresholds = [5000, 10000, 25000, 50000, 100000]
    for threshold in thresholds:
        window = threshold * 0.1
        near_threshold = [
            t for t in all_txns
            if threshold - window <= float(t.get("payload", {}).get("amount", 0)) < threshold
        ]
        if len(near_threshold) >= 3:
            total = sum(float(t.get("payload", {}).get("amount", 0)) for t in near_threshold)
            alerts.append({
                "type": "structuring",
                "severity": "medium",
                "score": 5,
                "title": "Possible Structuring Pattern",
                "description": f"{len(near_threshold)} transactions near NPR {threshold:,.0f} totalling NPR {total:,.2f}",
                "suggestedAction": "Review these transactions for possible structuring",
                "count": len(near_threshold),
            })

    # 5. Round-number invoice amounts (potential fraud indicator)
    for inv in invoices:
        p = inv.get("payload", {})
        amt = float(p.get("amount", 0))
        if amt > 1000 and amt % 1000 == 0:
            customer = str(p.get("customerName", p.get("customer", ""))).strip()
            alerts.append({
                "type": "round_amount",
                "severity": "low",
                "score": 1,
                "title": "Round Invoice Amount",
                "description": f"Invoice for exactly NPR {amt:,.0f} to {customer or 'unknown'}",
                "suggestedAction": "Verify this is not a fabricated invoice",
                "amount": amt,
            })

    # 6. Frequent transactions to same customer in short period
    customer_txns: dict[str, list[dict]] = {}
    for inv in invoices:
        p = inv.get("payload", {})
        customer = str(p.get("customerName", p.get("customer", ""))).strip() or "unknown"
        customer_txns.setdefault(customer, []).append(inv)
    for customer, txns in customer_txns.items():
        if len(txns) >= 5:
            dates = sorted(set(str(t.get("createdAt", ""))[:10] for t in txns if t.get("createdAt")))
            total = sum(float(t.get("payload", {}).get("amount", 0)) for t in txns)
            if len(dates) <= 3 and len(txns) >= 5:
                alerts.append({
                    "type": "rapid_fire",
                    "severity": "medium",
                    "score": 5,
                    "title": "Rapid Transactions to Same Customer",
                    "description": f"{len(txns)} invoices to {customer} totalling NPR {total:,.2f} across {len(dates)} day(s)",
                    "suggestedAction": "Check if these can be consolidated into fewer invoices",
                    "count": len(txns),
                })

    # 7. Expense category anomaly — expenses in unusual categories
    expense_cats: list[str] = []
    for exp in expenses:
        cat = str(exp.get("payload", {}).get("category", "")).strip()
        if cat:
            expense_cats.append(cat)
    cat_counts = Counter(expense_cats)
    if cat_counts:
        total_exp = len(expense_cats)
        for cat, count in cat_counts.items():
            if count == 1 and total_exp >= 10:
                amt = 0
                for exp in expenses:
                    if str(exp.get("payload", {}).get("category", "")).strip() == cat:
                        amt = float(exp.get("payload", {}).get("amount", 0))
                        break
                alerts.append({
                    "type": "unusual_category",
                    "severity": "low",
                    "score": 3,
                    "title": "Unusual Expense Category",
                    "description": f"One-time expense in '{cat}' of NPR {amt:,.2f}",
                    "suggestedAction": "Verify this expense is legitimate business spending",
                    "category": cat,
                })

    # Deduplicate similar alerts
    seen: set[str] = set()
    unique: list[dict[str, Any]] = []
    for alert in sorted(alerts, key=lambda a: a.get("score", 0), reverse=True):
        key = f"{alert['type']}_{alert.get('description', '')}"
        if key not in seen:
            seen.add(key)
            unique.append(alert)

    high_count = sum(1 for a in unique if a.get("severity") == "high")
    medium_count = sum(1 for a in unique if a.get("severity") == "medium")

    return {
        "fraudAlerts": unique[:20],
        "alertCount": len(unique),
        "highCount": high_count,
        "mediumCount": medium_count,
    }

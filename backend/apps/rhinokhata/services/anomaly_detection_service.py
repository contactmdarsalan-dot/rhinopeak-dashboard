"""
Anomaly Detection Service - AI-powered transaction anomaly flagger.

Uses gemma4:12b via Ollama to detect unusual patterns in sales,
expenses, purchases, and other financial transactions by comparing
each transaction against its baseline statistics and flagging outliers.
"""

from __future__ import annotations
import json
import os
import urllib.request
from datetime import datetime, timezone, timedelta
from typing import Any
from apps.rhinokhata.data.mongo import collection


def _compute_baseline_stats(ws: str) -> dict[str, Any]:
    """
    Compute statistical baselines for expense categories and sales amounts
    so the AI can compare individual transactions against norms.
    """
    stats: dict[str, Any] = {
        "expenses": {},
        "sales": {},
        "purchases": {},
        "customers": {},
    }

    # Expense baseline per category
    expenses = list(
        collection("records").find(
            {"workspaceId": ws, "kind": "expenses", "deletedAt": None},
            {"_id": 0, "payload": 1},
        )
    )
    cat_amounts: dict[str, list[float]] = {}
    for exp in expenses:
        p = exp.get("payload", {})
        cat = str(p.get("category", "Miscellaneous")).strip() or "Miscellaneous"
        amt = float(p.get("amount", 0))
        cat_amounts.setdefault(cat, []).append(amt)
    for cat, amounts in cat_amounts.items():
        if not amounts:
            continue
        n = len(amounts)
        mean = sum(amounts) / n
        variance = sum((a - mean) ** 2 for a in amounts) / n
        stddev = variance ** 0.5
        stats["expenses"][cat] = {
            "count": n,
            "mean": round(mean, 2),
            "stddev": round(stddev, 2),
            "min": round(min(amounts), 2),
            "max": round(max(amounts), 2),
        }

    # Sales amount baseline
    sales = list(
        collection("records").find(
            {"workspaceId": ws, "kind": "sales", "deletedAt": None},
            {"_id": 0, "payload": 1},
        )
    )
    sale_amounts = [float(s.get("payload", {}).get("amount", 0)) for s in sales if s.get("payload", {})]
    if sale_amounts:
        n = len(sale_amounts)
        mean = sum(sale_amounts) / n
        variance = sum((a - mean) ** 2 for a in sale_amounts) / n
        stats["sales"]["overall"] = {
            "count": n,
            "mean": round(mean, 2),
            "stddev": round(variance ** 0.5, 2),
            "min": round(min(sale_amounts), 2),
            "max": round(max(sale_amounts), 2),
        }

    # Purchase amount baseline
    purchases = list(
        collection("records").find(
            {"workspaceId": ws, "kind": "purchases", "deletedAt": None},
            {"_id": 0, "payload": 1},
        )
    )
    purchase_amounts = [float(p.get("payload", {}).get("amount", 0)) for p in purchases if p.get("payload", {})]
    if purchase_amounts:
        n = len(purchase_amounts)
        mean = sum(purchase_amounts) / n
        variance = sum((a - mean) ** 2 for a in purchase_amounts) / n
        stats["purchases"]["overall"] = {
            "count": n,
            "mean": round(mean, 2),
            "stddev": round(variance ** 0.5, 2),
            "min": round(min(purchase_amounts), 2),
            "max": round(max(purchase_amounts), 2),
        }

    # Customer baseline
    customers = list(
        collection("records").find(
            {"workspaceId": ws, "kind": "customers", "deletedAt": None},
            {"_id": 0, "payload": 1},
        )
    )
    for c in customers:
        p = c.get("payload", {})
        name = str(p.get("name", "Unknown")).strip() or "Unknown"
        stats["customers"][name] = {
            "totalSpent": round(float(p.get("totalSpent", 0)), 2),
            "orders": int(p.get("orders", 0)),
            "segment": str(p.get("segment", "Occasional")),
        }

    return stats



def _prepare_recent_transactions(ws: str, days: int = 90) -> dict[str, list[dict[str, Any]]]:
    """Gather recent transactions in a lightweight dict format for the AI prompt."""
    cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()

    # Recent expenses
    expenses_raw = list(
        collection("records").find(
            {"workspaceId": ws, "kind": "expenses", "deletedAt": None,
             "createdAt": {"$gte": cutoff}},
            {"_id": 0, "payload": 1},
        ).sort("createdAt", -1).limit(200)
    )
    expenses = []
    for row in expenses_raw:
        p = row.get("payload", {})
        expenses.append({
            "id": str(p.get("id", ""))[-12:],
            "date": str(p.get("date", "")),
            "category": str(p.get("category", "")),
            "amount": float(p.get("amount", 0)),
            "vendor": str(p.get("vendor", "")),
            "paymentMethod": str(p.get("paymentMethod", "")),
        })

    # Recent sales
    sales_raw = list(
        collection("records").find(
            {"workspaceId": ws, "kind": "sales", "deletedAt": None,
             "createdAt": {"$gte": cutoff}},
            {"_id": 0, "payload": 1},
        ).sort("createdAt", -1).limit(200)
    )
    sales = []
    for row in sales_raw:
        p = row.get("payload", {})
        items = p.get("items", [])
        sales.append({
            "id": str(p.get("id", ""))[-12:],
            "date": str(p.get("date", "")),
            "customer": str(p.get("customer", "Walk-in")),
            "customerId": str(p.get("customerId", ""))[-8:],
            "amount": float(p.get("amount", 0)),
            "items": len(items),
            "payment": str(p.get("payment", "")),
            "status": str(p.get("status", "")),
        })

    # Recent purchases
    purchases_raw = list(
        collection("records").find(
            {"workspaceId": ws, "kind": "purchases", "deletedAt": None,
             "createdAt": {"$gte": cutoff}},
            {"_id": 0, "payload": 1},
        ).sort("createdAt", -1).limit(100)
    )
    purchases = []
    for row in purchases_raw:
        p = row.get("payload", {})
        purchases.append({
            "id": str(p.get("id", ""))[-12:],
            "date": str(p.get("date", "")),
            "supplier": str(p.get("supplierName", "")),
            "amount": float(p.get("amount", 0)),
            "status": str(p.get("status", "")),
        })

    return {
        "expenses": expenses,
        "sales": sales,
        "purchases": purchases,
    }



def run_anomaly_detection(ws: str, use_ai: bool = True) -> dict[str, Any]:
    """
    Run AI-powered anomaly detection across recent transactions.

    Uses gemma4:12b to flag unusual transactions by comparing each
    transaction against baseline statistics. Falls back to heuristic
    rule-based detection if the AI is unavailable.
    """
    if not use_ai:
        return _heuristic_anomaly_detection(ws)

    local_ai_url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    if not local_ai_url:
        return _heuristic_anomaly_detection(ws)

    local_ai_model = os.environ.get("LOCAL_AI_MODEL", "gemma4:12b").strip()

    try:
        baseline = _compute_baseline_stats(ws)
        transactions = _prepare_recent_transactions(ws)

        total_transactions = (
            len(transactions["expenses"])
            + len(transactions["sales"])
            + len(transactions["purchases"])
        )
        if total_transactions == 0:
            return {
                "anomalies": [],
                "totalAnalyzed": 0,
                "aiEnhanced": True,
                "message": "No recent transactions to analyze.",
            }

        context = json.dumps({
            "baselines": baseline,
            "transactions": transactions,
        }, indent=2, default=str)

        prompt = (
            "You are a financial anomaly detection AI for a business in Nepal.\n"
            "Analyze the following transaction data and flag any transactions that appear unusual or suspicious.\n\n"
            "For each anomaly, consider:\n"
            "1. Expense amount > 3x the category average (high spend anomaly)\n"
            "2. Sale to a new/unknown customer with amount > 3x average sale (high-value new customer)\n"
            "3. Sale with amount > 5x the average sale (outlier sale)\n"
            "4. Purchase amount > 3x average purchase (large procurement)\n"
            "5. Expense category that doesn't match the business pattern\n"
            "6. Unusual payment method for the transaction type\n"
            "7. Rapid repeat transactions from the same vendor/customer in a short period\n\n"
            "Return ONLY a valid JSON array of anomaly objects. Each object must have these fields:\n"
            '{\n'
            '  "transactionId": "string (last 12 chars of id)",\n'
            '  "type": "expense" | "sale" | "purchase",\n'
            '  "amount": number,\n'
            '  "reason": "brief 1-sentence explanation of what is unusual",\n'
            '  "severity": "high" | "medium" | "low",\n'
            '  "suggestedAction": "what the user should do to investigate"\n'
            '}\n\n'
            "If no anomalies are found, return an empty array [].\n\n"
            "Data to analyze:\n"
            f"{context}"
        )

        url = f"{local_ai_url.rstrip('/')}/api/generate"
        req_payload = {
            "model": local_ai_model,
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {"temperature": 0.1, "top_k": 20, "top_p": 0.9},
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(req_payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            result = json.loads(resp.read().decode("utf-8"))

        ai_text = result.get("response", "")
        if not ai_text:
            return _heuristic_anomaly_detection(ws)

        if ai_text.startswith("```"):
            start = ai_text.find("[")
            end = ai_text.rfind("]")
            if start >= 0 and end >= 0:
                ai_text = ai_text[start:end + 1]

        try:
            anomalies = json.loads(ai_text)
        except json.JSONDecodeError:
            print(f"[Anomaly Detection] Parse error: {ai_text[:200]}")
            return _heuristic_anomaly_detection(ws)

        if not isinstance(anomalies, list):
            anomalies = []

        high = sum(1 for a in anomalies if a.get("severity") == "high")
        medium = sum(1 for a in anomalies if a.get("severity") == "medium")
        low = sum(1 for a in anomalies if a.get("severity") == "low")

        return {
            "anomalies": anomalies,
            "totalAnalyzed": total_transactions,
            "anomalyCount": len(anomalies),
            "highCount": high,
            "mediumCount": medium,
            "lowCount": low,
            "aiEnhanced": True,
            "baselineCategories": list(baseline["expenses"].keys()),
        }

    except Exception as e:
        print(f"[Anomaly Detection] Error: {e}")
        return _heuristic_anomaly_detection(ws)



def _heuristic_anomaly_detection(ws: str) -> dict[str, Any]:
    """Rule-based anomaly detection fallback when AI is unavailable."""
    baseline = _compute_baseline_stats(ws)
    transactions = _prepare_recent_transactions(ws)
    anomalies: list[dict[str, Any]] = []

    for exp in transactions.get("expenses", []):
        cat = exp.get("category", "Miscellaneous")
        cat_baseline = baseline.get("expenses", {}).get(cat)
        if cat_baseline and cat_baseline["count"] >= 3:
            threshold = cat_baseline["mean"] * 3
            if exp["amount"] > threshold:
                anomalies.append({
                    "transactionId": exp["id"],
                    "type": "expense",
                    "amount": exp["amount"],
                    "reason": f"Amount (Rs.{exp['amount']}) exceeds 3x the average for '{cat}' (Rs.{cat_baseline['mean']}).",
                    "severity": "high" if exp["amount"] > cat_baseline["mean"] * 5 else "medium",
                    "suggestedAction": f"Review expense to {exp['vendor']} for {exp['date']} in category '{cat}'.",
                })

    sale_baseline = baseline.get("sales", {}).get("overall")
    for sale in transactions.get("sales", []):
        if sale_baseline and sale_baseline["count"] >= 5:
            threshold = sale_baseline["mean"] * 3
            if sale["amount"] > threshold:
                anomalies.append({
                    "transactionId": sale["id"],
                    "type": "sale",
                    "amount": sale["amount"],
                    "reason": f"Sale amount (Rs.{sale['amount']}) exceeds 3x the average sale (Rs.{sale_baseline['mean']}).",
                    "severity": "high" if sale["amount"] > sale_baseline["mean"] * 5 else "medium",
                    "suggestedAction": f"Verify sale to {sale['customer']} on {sale['date']}.",
                })

    purchase_baseline = baseline.get("purchases", {}).get("overall")
    for purchase in transactions.get("purchases", []):
        if purchase_baseline and purchase_baseline["count"] >= 5:
            threshold = purchase_baseline["mean"] * 3
            if purchase["amount"] > threshold:
                anomalies.append({
                    "transactionId": purchase["id"],
                    "type": "purchase",
                    "amount": purchase["amount"],
                    "reason": f"Purchase amount (Rs.{purchase['amount']}) exceeds 3x the average purchase (Rs.{purchase_baseline['mean']}).",
                    "severity": "high" if purchase["amount"] > purchase_baseline["mean"] * 5 else "medium",
                    "suggestedAction": f"Review purchase from {purchase['supplier']} on {purchase['date']}.",
                })

    high = sum(1 for a in anomalies if a.get("severity") == "high")
    medium = sum(1 for a in anomalies if a.get("severity") == "medium")
    low = sum(1 for a in anomalies if a.get("severity") == "low")

    return {
        "anomalies": anomalies,
        "totalAnalyzed": (
            len(transactions.get("expenses", []))
            + len(transactions.get("sales", []))
            + len(transactions.get("purchases", []))
        ),
        "anomalyCount": len(anomalies),
        "highCount": high,
        "mediumCount": medium,
        "lowCount": low,
        "aiEnhanced": False,
        "baselineCategories": list(baseline.get("expenses", {}).keys()),
    }

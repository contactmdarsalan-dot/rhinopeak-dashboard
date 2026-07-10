"""
Real-time Reporting Engine with Materialized Views
===================================================
Provides cached, incrementally-updated financial reports.
Materialized views are stored in MongoDB collections and refreshed
on journal entry changes.

Reports: Trial Balance, P&L, Balance Sheet, Cash Flow, Custom Reports.
"""
from __future__ import annotations
from datetime import datetime, timezone
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now, _recalc, NATURE_DEBIT, profit_loss, balance_sheet, trial_balance


VIEW_COLLECTION = "materialized_views"


def refresh_materialized_view(ws: str, view_name: str) -> dict[str, Any]:
    """
    Refresh (recompute) a materialized financial report view.
    Supported views: trial_balance, profit_loss, balance_sheet, cash_flow
    """
    _recalc(ws)
    view_data = _compute_view(ws, view_name)
    collection(VIEW_COLLECTION).update_one(
        {"workspaceId": ws, "viewName": view_name},
        {"$set": {
            "workspaceId": ws,
            "viewName": view_name,
            "data": view_data,
            "refreshedAt": _now(),
        }},
        upsert=True,
    )
    return {"viewName": view_name, "refreshedAt": _now(), "data": view_data}


def get_materialized_view(ws: str, view_name: str) -> dict[str, Any]:
    """Get a materialized view, auto-refreshing if stale (>5 min old)."""
    view = collection(VIEW_COLLECTION).find_one({"workspaceId": ws, "viewName": view_name})
    if view:
        refreshed = view.get("refreshedAt", "")
        try:
            refreshed_dt = datetime.fromisoformat(refreshed)
            age = (datetime.now(timezone.utc) - refreshed_dt).total_seconds()
            if age < 300:
                return strip_mongo_id(view)
        except Exception:
            pass
    return refresh_materialized_view(ws, view_name)


def _compute_view(ws: str, view_name: str) -> dict[str, Any]:
    """Compute the actual view data."""
    from apps.rhinokhata.services.accounting_service import trial_balance, profit_loss, balance_sheet
    from apps.rhinokhata.services.advanced_accounting_service import cash_flow_statement, ratio_analysis

    if view_name == "trial_balance":
        return trial_balance(ws)
    elif view_name == "profit_loss":
        return profit_loss(ws)
    elif view_name == "balance_sheet":
        return balance_sheet(ws)
    elif view_name == "cash_flow":
        return cash_flow_statement(ws)
    elif view_name == "ratios":
        return ratio_analysis(ws)
    else:
        raise AppError(400, f"Unknown materialized view: {view_name}")


def list_materialized_views(ws: str) -> list[dict[str, Any]]:
    return [strip_mongo_id(v) for v in collection(VIEW_COLLECTION).find({"workspaceId": ws})]


def refresh_all_views(ws: str) -> dict[str, Any]:
    """Refresh all standard materialized views."""
    results = {}
    for vname in ("trial_balance", "profit_loss", "balance_sheet", "cash_flow", "ratios"):
        results[vname] = refresh_materialized_view(ws, vname)
    return {"refreshedAt": _now(), "views": results}


def financial_snapshot(ws: str) -> dict[str, Any]:
    """Get a complete financial snapshot (all key reports at once)."""
    return {
        "trialBalance": get_materialized_view(ws, "trial_balance").get("data"),
        "profitLoss": get_materialized_view(ws, "profit_loss").get("data"),
        "balanceSheet": get_materialized_view(ws, "balance_sheet").get("data"),
        "cashFlow": get_materialized_view(ws, "cash_flow").get("data"),
        "ratios": get_materialized_view(ws, "ratios").get("data"),
        "snapshotAt": _now(),
    }

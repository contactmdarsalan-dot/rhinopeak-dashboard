"""
Multi-Dimension Ledger Tracking Service
=========================================
Adds Branch and Cost Center dimensions to journal lines.
Enables segmented financial reporting across organizational dimensions.

Dimensions:
  - Branch: Physical or logical business location/division
  - Cost Center: Department/project for cost allocation
  - Segment: Custom user-defined dimension
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now, _make_id


# ─── Branch Management ────────────────────────────────────────────────

def create_branch(ws: str, payload: dict[str, Any]) -> dict[str, Any]:
    doc = {
        "workspaceId": ws,
        "branchId": f"BR-{uuid.uuid4().hex[:12]}",
        "code": payload.get("code", ""),
        "name": payload.get("name", ""),
        "address": payload.get("address", ""),
        "phone": payload.get("phone", ""),
        "email": payload.get("email", ""),
        "manager": payload.get("manager", ""),
        "active": True,
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    collection("branches").insert_one(doc)
    return strip_mongo_id(doc)


def list_branches(ws: str, active_only: bool = True) -> list[dict[str, Any]]:
    q = {"workspaceId": ws}
    if active_only:
        q["active"] = True
    return [strip_mongo_id(b) for b in collection("branches").find(q).sort("code", 1)]


def get_branch(ws: str, branch_id: str) -> dict[str, Any]:
    b = collection("branches").find_one({"workspaceId": ws, "branchId": branch_id})
    if not b:
        raise AppError(404, "Branch not found")
    return strip_mongo_id(b)


def update_branch(ws: str, branch_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    coll = collection("branches")
    existing = coll.find_one({"workspaceId": ws, "branchId": branch_id})
    if not existing:
        raise AppError(404, "Branch not found")
    updates = {}
    for key in ("code", "name", "address", "phone", "email", "manager", "active"):
        if key in payload:
            updates[key] = payload[key]
    updates["updatedAt"] = _now()
    coll.update_one({"branchId": branch_id}, {"$set": updates})
    return strip_mongo_id(coll.find_one({"branchId": branch_id}))


def delete_branch(ws: str, branch_id: str) -> dict[str, Any]:
    collection("branches").update_one(
        {"workspaceId": ws, "branchId": branch_id},
        {"$set": {"active": False, "updatedAt": _now()}},
    )
    return {"ok": True}


# ─── Dimension-Aware Journal Posting ─────────────────────────────────

def post_dimension_journal(ws: str, user_id: str, user_name: str, payload: dict[str, Any]) -> dict[str, Any]:
    """
    Post a journal entry with dimension tracking.
    Each line can optionally include branchId and costCenterId.
    """
    from apps.rhinokhata.services.accounting_service import create_journal_entry
    dimension = {
        "branchId": payload.get("branchId"),
        "costCenterId": payload.get("costCenterId"),
        "segment": payload.get("segment"),
    }
    lines = payload.get("lines", [])
    for line in lines:
        if payload.get("branchId"):
            line["branchId"] = payload["branchId"]
        if payload.get("costCenterId"):
            line["costCenterId"] = payload["costCenterId"]
        if payload.get("segment"):
            line["segment"] = payload["segment"]
    payload["lines"] = lines
    return create_journal_entry(ws, user_id, user_name, payload)


# ─── Dimension-Based Reporting ───────────────────────────────────────

def dimension_trial_balance(ws: str, dimension: str, dimension_id: str) -> dict[str, Any]:
    """
    Trial Balance filtered by a specific dimension value.
    dimension: "branchId" | "costCenterId" | "segment"
    """
    _recalc_dimension(ws, dimension, dimension_id)
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}).sort("code", 1))
    rows = []
    td, tc = 0.0, 0.0
    for a in accounts:
        bal = float(a.get("currentBalance", 0))
        normal = a.get("normalBalance", "D" if a.get("nature", "Asset") in NATURE_DEBIT else "C")
        if normal == "D":
            dr = abs(bal) if bal > 0 else 0
            cr = abs(bal) if bal < 0 else 0
        else:
            cr = abs(bal) if bal > 0 else 0
            dr = abs(bal) if bal < 0 else 0
        rows.append({
            "accountId": a["accountId"], "code": a.get("code", ""),
            "name": a.get("name", ""), "groupName": a.get("groupName", ""),
            "debit": round(dr, 2), "credit": round(cr, 2),
        })
        td += dr
        tc += cr
    return {
        "dimension": dimension,
        "dimensionId": dimension_id,
        "rows": rows,
        "totalDebit": round(td, 2),
        "totalCredit": round(tc, 2),
    }


def _recalc_dimension(ws: str, dimension: str, dimension_id: str) -> None:
    """
    Recalculate account balances filtered to a specific dimension.
    """
    acc = collection("accounts")
    jrn = collection("journal_entries")
    key = f"lines.{dimension}"
    pipeline = [
        {"$match": {"workspaceId": ws, key: dimension_id}},
        {"$unwind": "$lines"},
        {"$match": {f"lines.{dimension}": dimension_id}},
        {"$group": {
            "_id": "$lines.accountId",
            "totalDebit": {"$sum": "$lines.debit"},
            "totalCredit": {"$sum": "$lines.credit"},
        }},
    ]
    results = list(jrn.aggregate(pipeline))
    totals = {}
    for r in results:
        totals[r["_id"]] = {"debit": r["totalDebit"], "credit": r["totalCredit"]}
    for a in acc.find({"workspaceId": ws}):
        aid = a["accountId"]
        nat = a.get("nature", "Asset")
        normal = a.get("normalBalance", "D" if nat in NATURE_DEBIT else "C")
        opn = float(a.get("openingBalance", 0))
        t = totals.get(aid, {"debit": 0.0, "credit": 0.0})
        if normal == "D":
            bal = opn + t["debit"] - t["credit"]
        else:
            bal = opn + t["credit"] - t["debit"]
        acc.update_one({"accountId": aid}, {"$set": {"currentBalance": round(bal, 2), "updatedAt": _now()}})


def dimension_profit_loss(ws: str, dimension: str, dimension_id: str) -> dict[str, Any]:
    """P&L filtered by dimension."""
    _recalc_dimension(ws, dimension, dimension_id)
    return profit_loss(ws)


def dimension_balance_sheet(ws: str, dimension: str, dimension_id: str) -> dict[str, Any]:
    """Balance Sheet filtered by dimension."""
    _recalc_dimension(ws, dimension, dimension_id)
    return balance_sheet(ws)


# Re-import these at module level for use above
from apps.rhinokhata.services.accounting_service import NATURE_DEBIT, profit_loss, balance_sheet

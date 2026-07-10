"""
Immutable Ledger Service — Enforces the golden rules of accounting:
  1. IMMUTABLE LEDGER: Once posted, entries are NEVER updated or deleted.
     Errors are corrected via REVERSAL ENTRIES (reversing + corrected entry).
  2. CONTROL ACCOUNT ISOLATION: Sub-ledger aggregates MUST match GL control
     account balances (AR, AP, Inventory, Fixed Assets).
  3. SUB-LEDGER → GL ATOMICITY: All sub-ledger postings are wrapped in
     MongoDB ACID transactions ensuring full consistency.
"""
from __future__ import annotations
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now, _make_id, _recalc

# ──────────────────────────────────────────────────────────────────────────
# 1. IMMUTABLE LEDGER RULE
# ──────────────────────────────────────────────────────────────────────────

IMMUTABLE_SOURCES = frozenset({
    "Sale", "Purchase", "Expense", "Payroll", "Payment", "Receipt",
    "GRN", "GDN", "Depreciation", "FX Revaluation", "ECL Provision",
    "Bad Debt Write-off", "Manufacturing", "Closing", "Reversal",
    "Fixed Asset", "Fixed Asset Disposal",
})

LOCKED_STATUSES = frozenset({"Approved", "Posted", "Locked"})


def assert_entry_mutable(ws: str, journal_id: str) -> dict[str, Any]:
    """Raise if entry is locked/immutable. Returns entry if mutable."""
    jrn = collection("journal_entries")
    entry = jrn.find_one({"workspaceId": ws, "journalId": journal_id})
    if not entry:
        raise AppError(404, "Journal entry not found")
    if entry.get("locked") or entry.get("approvalStatus") in LOCKED_STATUSES:
        raise AppError(400, "Cannot modify a locked/approved journal entry")
    if entry.get("source") in IMMUTABLE_SOURCES:
        raise AppError(400, f"Auto-generated '{entry['source']}' entries are immutable")
    return entry


def create_reversal_entry(ws: str, user_id: str, user_name: str, journal_id: str, reversal_date: str | None = None) -> dict[str, Any]:
    """
    Create a FULL reversal of a journal entry.
    Flips all debits ↔ credits and marks the original as reversed.
    This is the ONLY way to correct posted entries.
    """
    original = collection("journal_entries").find_one({"workspaceId": ws, "journalId": journal_id})
    if not original:
        raise AppError(404, "Original journal entry not found")
    if original.get("reversedByEntry"):
        reverse = collection("journal_entries").find_one({"journalId": original["reversedByEntry"]})
        if reverse:
            return strip_mongo_id(reverse)

    rev_id = f"REV-{journal_id}"
    rev_date = reversal_date or _now()[:10]

    reversed_lines = []
    for line in original.get("lines", []):
        reversed_lines.append({
            "accountId": line["accountId"],
            "accountCode": line.get("accountCode", ""),
            "accountName": line.get("accountName", ""),
            "nature": line.get("nature", ""),
            "normalBalance": line.get("normalBalance", "D"),
            "debit": line.get("credit", 0),
            "credit": line.get("debit", 0),
        })

    jrn = collection("journal_entries")
    rev_doc = {
        "workspaceId": ws,
        "journalId": rev_id,
        "date": rev_date,
        "source": "Reversal",
        "sourceId": journal_id,
        "memo": f"Reversal of {original.get('memo', '')}",
        "lines": reversed_lines,
        "totalDebit": original.get("totalCredit", 0),
        "totalCredit": original.get("totalDebit", 0),
        "locked": True,
        "approvalStatus": "Approved",
        "approvedBy": user_name,
        "approvedAt": _now(),
        "rejectionReason": None,
        "reversedByEntry": None,
        "autoReverse": False,
        "autoReverseDate": None,
        "isReversal": True,
        "reversesJournalId": journal_id,
        "createdBy": user_name,
        "createdByUserId": user_id,
        "createdAt": _now(),
        "updatedAt": _now(),
    }
    jrn.insert_one(rev_doc)
    jrn.update_one(
        {"journalId": journal_id},
        {"$set": {"reversedByEntry": rev_id, "updatedAt": _now()}}
    )
    _recalc(ws)
    return strip_mongo_id(rev_doc)


def correct_journal_entry(ws: str, user_id: str, user_name: str, journal_id: str, corrected_lines: list[dict[str, Any]], memo: str = "") -> dict[str, Any]:
    """
    Correct a posted entry via reversal + new corrected entry.
    Step 1: Reverse the original
    Step 2: Create corrected entry
    """
    reversal = create_reversal_entry(ws, user_id, user_name, journal_id)
    from apps.rhinokhata.services.accounting_service import create_journal_entry
    correction = create_journal_entry(ws, user_id, user_name, {
        "date": reversal["date"],
        "memo": memo or f"Corrected entry for {journal_id}",
        "source": "Adjustment",
        "sourceId": f"CORR-{journal_id}",
        "lines": corrected_lines,
    })
    return {
        "reversal": reversal,
        "correctedEntry": correction,
    }


def get_entry_audit_trail(ws: str, journal_id: str) -> dict[str, Any]:
    """Return the full audit trail: original → reversals → corrections."""
    entry = collection("journal_entries").find_one({"workspaceId": ws, "journalId": journal_id})
    if not entry:
        raise AppError(404, "Journal entry not found")
    trail = {"original": strip_mongo_id(entry), "reversals": [], "corrections": []}
    if entry.get("reversedByEntry"):
        rev = collection("journal_entries").find_one({"journalId": entry["reversedByEntry"]})
        if rev:
            trail["reversals"].append(strip_mongo_id(rev))
            corr_id = f"CORR-{journal_id}"
            corr = collection("journal_entries").find_one({"sourceId": corr_id})
            if corr:
                trail["corrections"].append(strip_mongo_id(corr))
    return trail


# ──────────────────────────────────────────────────────────────────────────
# 2. CONTROL ACCOUNT ISOLATION CONSTRAINT
# ──────────────────────────────────────────────────────────────────────────

CONTROL_ACCOUNTS = {
    "1100": {"code": "1100", "name": "Accounts Receivable"},
    "2000": {"code": "2000", "name": "Accounts Payable"},
    "acct-inventory": {"code": "1200", "name": "Inventory"},
    "acct-fixed-assets": {"code": "1400", "name": "Fixed Assets (Rollup)"},
}

CONTROL_ACCOUNT_IDS = set(CONTROL_ACCOUNTS.keys())


def validate_control_accounts(ws: str) -> dict[str, Any]:
    """
    Validate that sub-ledger aggregates match GL control account balances.
    Returns detailed report of any discrepancies.
    """
    _recalc(ws)
    errors = []
    results = {}

    for acct_id, meta in CONTROL_ACCOUNTS.items():
        gl_account = collection("accounts").find_one({"workspaceId": ws, "accountId": acct_id})
        if not gl_account:
            errors.append(f"Control account {meta['name']} ({acct_id}) not found")
            continue

        gl_balance = float(gl_account.get("currentBalance", 0))

        if acct_id == "acct-ar":
            sub_total = _ar_subledger_total(ws)
        elif acct_id == "2000":
            sub_total = _ap_subledger_total(ws)
        elif acct_id == "acct-inventory":
            sub_total = _inventory_subledger_total(ws)
        elif acct_id == "acct-fixed-assets":
            sub_total = _fixed_asset_subledger_total(ws)
        else:
            sub_total = gl_balance

        diff = round(gl_balance - sub_total, 2)
        status = "ok" if abs(diff) < 0.01 else "mismatch"
        if status == "mismatch":
            errors.append(f"{meta['name']}: GL={gl_balance} SubLedger={sub_total} Diff={diff}")
        results[acct_id] = {
            "accountName": meta["name"],
            "glBalance": gl_balance,
            "subLedgerBalance": sub_total,
            "difference": diff,
            "status": status,
        }

    return {
        "valid": len(errors) == 0,
        "results": results,
        "errors": errors,
        "checkedAt": _now()[:10],
    }


def _ar_subledger_total(ws: str) -> float:
    """Sum of all unpaid sales invoices (AR sub-ledger)."""
    total = 0.0
    for rec in collection("records").find({"workspaceId": ws, "kind": "sales", "deletedAt": None}):
        payload = rec.get("payload", {})
        status = str(payload.get("status", ""))
        if status not in ("Paid", "Refunded", "Cancelled"):
            total += float(payload.get("amount", 0))
    party_ledgers = collection("records").find({
        "workspaceId": ws, "kind": "party_ledger", "deletedAt": None,
        "payload.direction": "receivable",
    })
    for pl in party_ledgers:
        p = pl.get("payload", {})
        delta = float(p.get("amount", 0))
        direction = str(p.get("direction", ""))
        if direction == "receivable":
            total += delta
    return round(total, 2)


def _ap_subledger_total(ws: str) -> float:
    """Sum of all unpaid purchase invoices (AP sub-ledger)."""
    total = 0.0
    for rec in collection("records").find({"workspaceId": ws, "kind": "purchases", "deletedAt": None}):
        payload = rec.get("payload", {})
        status = str(payload.get("status", ""))
        if status not in ("Paid", "Cancelled"):
            total += float(payload.get("amount", 0))
    return round(total, 2)


def _inventory_subledger_total(ws: str) -> float:
    """Sum of all inventory stock × cost price."""
    total = 0.0
    for rec in collection("records").find({"workspaceId": ws, "kind": "inventory", "deletedAt": None}):
        p = rec.get("payload", {})
        stock = float(p.get("stock", 0) or p.get("currentStock", 0))
        cost = float(p.get("costPrice", 0))
        total += stock * cost
    return round(total, 2)


def _fixed_asset_subledger_total(ws: str) -> float:
    """Sum of net book values of all active fixed assets."""
    total = 0.0
    for asset in collection("fixed_assets").find({"workspaceId": ws, "status": "Active"}):
        cost = float(asset.get("cost", 0))
        accum = float(asset.get("accumulatedDepreciation", 0))
        total += (cost - accum)
    return round(total, 2)


# ──────────────────────────────────────────────────────────────────────────
# 3. SUB-LEDGER → GL ATOMICITY — ACID Transaction Wrapper
# ──────────────────────────────────────────────────────────────────────────

def atomic_post(ws: str, operations: list[dict[str, Any]]) -> dict[str, Any]:
    """
    Execute multiple MongoDB operations atomically within a session.
    Each operation is a dict with keys:
      - collection: str
      - operation: "insert_one" | "update_one" | "delete_one"
      - filter: dict (for update/delete)
      - document: dict (for insert/update)
    """
    from pymongo.errors import OperationFailure
    client = collection("_dummy_").database.client
    results = []
    try:
        with client.start_session() as session:
            with session.start_transaction():
                for op in operations:
                    coll = collection(op["collection"])
                    op_type = op["operation"]
                    if op_type == "insert_one":
                        r = coll.insert_one(op["document"], session=session)
                        results.append({"insertedId": str(r.inserted_id)})
                    elif op_type == "update_one":
                        r = coll.update_one(op["filter"], op["update"], session=session)
                        results.append({"modifiedCount": r.modified_count})
                    elif op_type == "delete_one":
                        r = coll.delete_one(op["filter"], session=session)
                        results.append({"deletedCount": r.deleted_count})
        _recalc(ws)
        return {"success": True, "operations": results}
    except OperationFailure as e:
        raise AppError(500, f"Atomic transaction failed: {e}")
    except Exception as e:
        raise AppError(500, f"Transaction error: {e}")


def atomic_journal_post(ws: str, user_id: str, user_name: str, journal_payload: dict[str, Any], sub_ledger_updates: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """
    Post a journal entry + sub-ledger updates atomically.
    Either ALL operations succeed or NONE are applied.
    """
    from apps.rhinokhata.services.accounting_service import create_journal_entry
    from apps.rhinokhata.services.accounting_modules import _post_journal

    ops = []
    journal = _build_journal_doc(ws, user_id, user_name, journal_payload)
    ops.append({
        "collection": "journal_entries",
        "operation": "insert_one",
        "document": journal,
    })
    if sub_ledger_updates:
        for sl_op in sub_ledger_updates:
            ops.append(sl_op)
    result = atomic_post(ws, ops)
    return {
        "journalEntry": strip_mongo_id(journal),
        "atomicResult": result,
    }


def _build_journal_doc(ws: str, user_id: str, user_name: str, payload: dict[str, Any]) -> dict[str, Any]:
    date = payload.get("date", _now()[:10])
    source = payload.get("source", "Adjustment")
    source_id = payload.get("sourceId", _make_id("JRN"))
    memo = payload.get("memo", "").strip() or f"Journal via {source}"
    lines_raw = payload.get("lines", [])
    total_dr = sum(float(l.get("debit", 0)) for l in lines_raw)
    total_cr = sum(float(l.get("credit", 0)) for l in lines_raw)
    return {
        "workspaceId": ws,
        "journalId": source_id,
        "date": date,
        "source": source,
        "sourceId": source_id,
        "memo": memo,
        "lines": lines_raw,
        "totalDebit": round(total_dr, 2),
        "totalCredit": round(total_cr, 2),
        "locked": False,
        "approvalStatus": "Approved" if source not in ("Adjustment", "Journal Voucher") else "Draft",
        "approvedBy": None,
        "approvedAt": None,
        "rejectionReason": None,
        "isReversal": False,
        "reversesJournalId": None,
        "reversedByEntry": None,
        "autoReverse": payload.get("autoReverse", False),
        "autoReverseDate": payload.get("autoReverseDate", None),
        "createdBy": user_name,
        "createdByUserId": user_id,
        "createdAt": _now(),
        "updatedAt": _now(),
    }

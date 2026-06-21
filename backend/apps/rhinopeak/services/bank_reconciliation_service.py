"""
Bank Reconciliation Service - Tally Prime Grade
Reconcile bank statements with journal entries, identify discrepancies
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.data.mongo import collection, strip_mongo_id
from apps.rhinopeak.services.accounting_service import _now, _recalc

def _make_id(prefix="REC"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"

# ── IMPORT BANK STATEMENT ────────────────────────────────────────────
def import_bank_statement(ws, payload):
    """Import a bank statement for reconciliation."""
    entries = payload.get("entries", [])
    if not entries:
        raise AppError(400, "At least one bank statement entry required.")
    statement_id = _make_id("STM")
    doc = {
        "workspaceId": ws,
        "statementId": statement_id,
        "bankAccountId": payload.get("bankAccountId", ""),
        "bankAccountName": payload.get("bankAccountName", ""),
        "statementPeriod": payload.get("statementPeriod", ""),
        "openingBalance": float(payload.get("openingBalance", 0)),
        "closingBalance": float(payload.get("closingBalance", 0)),
        "entries": entries,
        "status": "Imported",
        "matchedCount": 0,
        "unmatchedCount": len(entries),
        "difference": 0.0,
        "importedAt": _now(),
        "createdAt": _now(), "updatedAt": _now(),
    }
    collection("bank_statements").insert_one(doc)
    return strip_mongo_id(doc)

def list_bank_statements(ws, page=1, page_size=50):
    q = {"workspaceId": ws}
    total = collection("bank_statements").count_documents(q)
    offset = (page - 1) * page_size
    rows = list(collection("bank_statements").find(q).sort("importedAt", -1).skip(offset).limit(page_size))
    return {
        "statements": [strip_mongo_id(s) for s in rows],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, (total + page_size - 1) // page_size) if total else 0,
            "hasNext": offset + page_size < total,
            "hasPrevious": page > 1,
        },
    }

def get_bank_statement(ws, statement_id):
    s = collection("bank_statements").find_one({"workspaceId": ws, "statementId": statement_id})
    if not s:
        raise AppError(404, "Bank statement not found.")
    return strip_mongo_id(s)

def delete_bank_statement(ws, statement_id):
    collection("bank_statements").delete_one({"workspaceId": ws, "statementId": statement_id})
    return {"ok": True}

# ── RECONCILE ────────────────────────────────────────────────────────
def reconcile_statement(ws, statement_id):
    """Auto-reconcile bank statement with journal entries."""
    statement = get_bank_statement(ws, statement_id)
    # Get journal entries for cash/bank accounts
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}))
    bank_accts = [a for a in accounts if a.get("groupSlug") == "current_assets" and
                  any(kw in a.get("name", "").lower() for kw in ["bank", "cash"])]
    bank_acct_ids = [a["accountId"] for a in bank_accts]
    entries = list(collection("journal_entries").find({
        "workspaceId": ws,
        "lines.accountId": {"$in": bank_acct_ids}
    }).sort("date", 1))
    
    statement_entries = list(statement.get("entries", []))
    matched = []
    unmatched_bank = []
    unmatched_book = []
    
    for se in statement_entries:
        se_amt = float(se.get("amount", 0))
        se_date = str(se.get("date", ""))[:10]
        se_type = se.get("type", "").lower()
        found = False
        for je in entries:
            for line in je.get("lines", []):
                if line.get("accountId") not in bank_acct_ids:
                    continue
                je_amt = float(line.get("debit", 0)) + float(line.get("credit", 0))
                je_date = str(je.get("date", ""))[:10]
                if abs(je_amt - se_amt) < 0.01 and abs((datetime.fromisoformat(je_date) - datetime.fromisoformat(se_date)).days) <= 3:
                    matched.append({"statementEntry": strip_mongo_id(se), "journalEntry": strip_mongo_id(je), "journalId": je.get("journalId", "")})
                    found = True
                    break
        if not found:
            unmatched_bank.append(se)
    
    book_used_ids = {m["journalId"] for m in matched}
    for je in entries:
        if je.get("journalId", "") not in book_used_ids:
            unmatched_book.append({
                "journalId": je.get("journalId", ""),
                "date": je.get("date", ""),
                "memo": je.get("memo", ""),
                "totalDebit": je.get("totalDebit", 0),
                "totalCredit": je.get("totalCredit", 0),
            })
    
    # Calculate difference
    book_balance = sum(float(a.get("currentBalance", 0)) for a in bank_accts)
    stmt_balance = float(statement.get("closingBalance", 0))
    difference = book_balance - stmt_balance
    
    result = {
        "statementId": statement_id,
        "statementPeriod": statement.get("statementPeriod", ""),
        "bankAccountName": statement.get("bankAccountName", ""),
        "bookBalance": round(book_balance, 2),
        "statementBalance": round(stmt_balance, 2),
        "difference": round(difference, 2),
        "matchedCount": len(matched),
        "unmatchedBankCount": len(unmatched_bank),
        "unmatchedBookCount": len(unmatched_book),
        "matched": matched[:50],
        "unmatchedBankEntries": unmatched_bank[:50],
        "unmatchedBookEntries": unmatched_book[:50],
        "isReconciled": abs(difference) < 0.01 and len(unmatched_bank) == 0 and len(unmatched_book) == 0,
        "reconciledAt": _now(),
    }
    # Update statement status
    collection("bank_statements").update_one(
        {"statementId": statement_id},
        {"$set": {
            "status": "Reconciled" if result["isReconciled"] else "Partially Reconciled",
            "matchedCount": len(matched),
            "unmatchedCount": len(unmatched_bank) + len(unmatched_book),
            "difference": round(difference, 2),
            "lastReconciledAt": _now(),
        }}
    )
    return result

# ── MANUAL MATCH ─────────────────────────────────────────────────────
def manual_match(ws, statement_id, statement_entry_idx, journal_id):
    """Manually match a bank statement entry to a journal entry."""
    statement = get_bank_statement(ws, statement_id)
    entries = list(statement.get("entries", []))
    if statement_entry_idx < 0 or statement_entry_idx >= len(entries):
        raise AppError(400, "Invalid statement entry index.")
    je = collection("journal_entries").find_one({"workspaceId": ws, "journalId": journal_id})
    if not je:
        raise AppError(404, "Journal entry not found.")
    # Store manual match
    manual_matches = statement.get("manualMatches", [])
    manual_matches.append({"statementIdx": statement_entry_idx, "journalId": journal_id, "matchedAt": _now()})
    collection("bank_statements").update_one(
        {"statementId": statement_id},
        {"$set": {"manualMatches": manual_matches, "updatedAt": _now()}}
    )
    return {"ok": True, "message": "Entry matched successfully."}

# ── RECONCILIATION SUMMARY ──────────────────────────────────────────
def reconciliation_summary(ws):
    """Get summary of all reconciliations."""
    result = list_bank_statements(ws, page_size=1000)
    statements = result["statements"]
    total_reconciled = sum(1 for s in statements if s.get("status") == "Reconciled")
    total_partial = sum(1 for s in statements if s.get("status") == "Partially Reconciled")
    total_pending = sum(1 for s in statements if s.get("status") == "Imported")
    return {
        "totalStatements": len(statements),
        "reconciled": total_reconciled,
        "partiallyReconciled": total_partial,
        "pending": total_pending,
        "recentStatements": statements[:5],
    }

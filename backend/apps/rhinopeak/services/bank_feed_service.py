"""
Bank Feed Service — Live bank feed connections, MT940 parsing,
Open Banking API connector, fuzzy matching engine
"""
from __future__ import annotations
import uuid
import re
from datetime import datetime, timezone
from typing import Any
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.data.mongo import collection, strip_mongo_id

def _now():
    return datetime.now(timezone.utc).isoformat()

def _bid(prefix="FEED"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"

def _put(ws, kind, record_id, payload):
    now = _now()
    payload.setdefault("createdAt", now)
    payload["updatedAt"] = now
    collection("records").update_one(
        {"workspaceId": ws, "kind": kind, "id": record_id},
        {"$set": {"workspaceId": ws, "kind": kind, "id": record_id, "payload": payload, "updatedAt": now},
         "$setOnInsert": {"createdAt": now}},
        upsert=True,
    )
    return payload

def _get(ws, kind, record_id):
    doc = collection("records").find_one({"workspaceId": ws, "kind": kind, "id": record_id, "deletedAt": None})
    return dict(doc.get("payload", {})) if doc else None

def _paginated(ws, kind, data_key=None, page=1, page_size=50, extra_filter=None):
    page = max(1, int(page or 1))
    page_size = min(200, max(1, int(page_size or 50)))
    query = {"workspaceId": ws, "kind": kind, "deletedAt": None}
    if extra_filter:
        query.update(extra_filter)
    total = collection("records").count_documents(query)
    offset = (page - 1) * page_size
    rows = list(collection("records").find(query).sort("createdAt", -1).skip(offset).limit(page_size))
    result = {
        "pagination": {
            "page": page, "pageSize": page_size, "total": total,
            "totalPages": (total + page_size - 1) // page_size if total else 0,
            "hasNext": offset + page_size < total, "hasPrevious": page > 1,
        },
    }
    if data_key:
        result[data_key] = [dict(r.get("payload", {})) for r in rows]
    else:
        result["data"] = [dict(r.get("payload", {})) for r in rows]
    return result

# ─── Bank Feed Connections ─────────────────────────────────────────

def create_bank_feed_connection(ws, payload):
    account_id = str(payload.get("accountId", "")).strip()
    if not account_id:
        raise AppError(400, "accountId is required.")
    provider = str(payload.get("provider", "mt940")).strip()
    if provider not in ("mt940", "openbanking", "nchl", "manual"):
        raise AppError(400, "Invalid provider. Use mt940, openbanking, nchl, or manual.")
    doc = {
        "id": _bid("BC"),
        "accountId": account_id,
        "accountName": str(payload.get("accountName", "")).strip(),
        "provider": provider,
        "status": "Active",
        "config": payload.get("config", {}),
        "encryptedCredentials": str(payload.get("encryptedCredentials", "")).strip(),
        "lastSyncAt": "",
        "createdAt": _now(), "updatedAt": _now(),
    }
    _put(ws, "bank_feed_connections", doc["id"], doc)
    return {"bankFeedConnection": doc}

def list_bank_feed_connections(ws, page=1, page_size=50):
    return _paginated(ws, "bank_feed_connections", "bankFeedConnections", page=page, page_size=page_size)

def get_bank_feed_connection(ws, conn_id):
    doc = _get(ws, "bank_feed_connections", conn_id)
    if not doc:
        raise AppError(404, "Bank feed connection not found.")
    return {"bankFeedConnection": doc}

def update_bank_feed_connection(ws, conn_id, payload):
    existing = _get(ws, "bank_feed_connections", conn_id)
    if not existing:
        raise AppError(404, "Bank feed connection not found.")
    allowed = {"accountName", "provider", "status", "config", "encryptedCredentials"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if not updates:
        raise AppError(400, "No valid fields to update.")
    updated = {**existing, **updates, "updatedAt": _now()}
    _put(ws, "bank_feed_connections", conn_id, updated)
    return {"bankFeedConnection": updated}

def delete_bank_feed_connection(ws, conn_id):
    existing = _get(ws, "bank_feed_connections", conn_id) or {}
    _put(ws, "bank_feed_connections", conn_id, {**existing, "deletedAt": _now()})
    return {"ok": True}

# ─── MT940 Parser ──────────────────────────────────────────────────

def parse_mt940(mt940_text):
    """
    Parse MT940 (SWIFT) bank statement format into structured entries.
    """
    entries = []
    lines = mt940_text.strip().split("\n")
    current_entry = {}
    for line in lines:
        line = line.strip()
        if line.startswith(":20:"):
            current_entry["reference"] = line[4:].strip()
        elif line.startswith(":25:"):
            current_entry["account"] = line[4:].strip()
        elif line.startswith(":28:"):
            current_entry["statementNo"] = line[4:].strip()
        elif line.startswith(":60F:") or line.startswith(":60M:"):
            val = line[5:].strip()
            current_entry["openingBalance"] = _parse_mt940_balance(val)
        elif line.startswith(":62F:") or line.startswith(":62M:"):
            val = line[5:].strip()
            current_entry["closingBalance"] = _parse_mt940_balance(val)
        elif line.startswith(":61:"):
            if current_entry.get("date"):
                entries.append(current_entry)
            current_entry = _parse_mt940_entry_line(line[4:].strip())
        elif line.startswith(":86:"):
            current_entry["description"] = line[4:].strip()[:100]
    if current_entry.get("date"):
        entries.append(current_entry)
    return {"entries": entries, "totalEntries": len(entries)}

def _parse_mt940_balance(val):
    """Parse MT940 balance field: C/D + date + currency + amount."""
    m = re.match(r"([DC])(\d{6})([A-Z]{3})([\d,]+)", val)
    if not m:
        return {"sign": val[:1], "value": 0}
    amt = float(m.group(4).replace(",", ""))
    if m.group(1) == "D":
        amt = -amt
    return {"sign": m.group(1), "date": m.group(2), "currency": m.group(3), "value": amt}

def _parse_mt940_entry_line(val):
    """Parse MT940 :61: transaction entry."""
    m = re.match(r"(\d{6})(\d{4})?([DC])([\d,]+)([A-Z]{3})?(.*)", val)
    if not m:
        return {}
    amt = float(m.group(4).replace(",", ""))
    if m.group(3) == "D":
        amt = -amt
    return {
        "date": f"{m.group(1)[:2]}-{m.group(1)[2:4]}-{m.group(1)[4:]}",
        "entryDate": m.group(2) or "",
        "type": "debit" if m.group(3) == "D" else "credit",
        "amount": abs(amt),
        "currency": m.group(5) or "",
        "raw": m.group(6).strip() or "",
    }

# ─── Fuzzy Matching Engine ─────────────────────────────────────────

def _levenshtein_distance(s1, s2):
    if len(s1) < len(s2):
        return _levenshtein_distance(s2, s1)
    if not s2:
        return len(s1)
    prev = list(range(len(s2) + 1))
    for i, c1 in enumerate(s1):
        curr = [i + 1]
        for j, c2 in enumerate(s2):
            curr.append(min(
                prev[j + 1] + 1,
                curr[j] + 1,
                prev[j] + (c1 != c2),
            ))
        prev = curr
    return prev[-1]

def _fuzzy_match_score(stmt_entry, book_entry):
    """
    Compute a weighted match score between a bank statement entry and a book/journal entry.
    Score 0-100, higher = better match.
    """
    score = 0
    stmt_amt = abs(float(stmt_entry.get("amount", 0)))
    book_amt = abs(float(book_entry.get("amount", 0)))
    if stmt_amt == 0 or book_amt == 0:
        return 0
    amt_diff = abs(stmt_amt - book_amt)
    amt_ratio = min(stmt_amt, book_amt) / max(stmt_amt, book_amt)
    if amt_ratio >= 0.99:
        score += 50
    elif amt_ratio >= 0.95:
        score += 30
    elif amt_ratio >= 0.9:
        score += 15
    stmt_desc = str(stmt_entry.get("description", "")).lower().strip()
    book_desc = str(book_entry.get("description", book_entry.get("memo", ""))).lower().strip()
    if stmt_desc and book_desc:
        dist = _levenshtein_distance(stmt_desc, book_desc)
        max_len = max(len(stmt_desc), len(book_desc))
        if max_len > 0:
            similarity = 1 - (dist / max_len)
            score += int(similarity * 30)
            if stmt_desc == book_desc:
                score += 10
    stmt_ref = str(stmt_entry.get("reference", "")).strip()
    book_ref = str(book_entry.get("referenceId", book_entry.get("id", ""))).strip()
    if stmt_ref and book_ref and stmt_ref == book_ref:
        score += 20
    elif stmt_ref and book_ref and stmt_ref[-4:] == book_ref[-4:]:
        score += 10
    stmt_type = str(stmt_entry.get("type", "")).lower()
    book_type = str(book_entry.get("type", book_entry.get("direction", ""))).lower()
    if stmt_type and book_type:
        if (stmt_type == "debit" and book_type in ("debit", "payment", "payable")) or \
           (stmt_type == "credit" and book_type in ("credit", "receipt", "receivable")):
            score += 10
    return min(score, 100)

def auto_reconcile_with_fuzzy(ws, statement_id):
    """
    Auto-reconcile a bank statement using fuzzy matching.
    Returns matches with confidence scores.
    """
    statement = collection("bank_statements").find_one({
        "workspaceId": ws, "statementId": statement_id,
    })
    if not statement:
        raise AppError(404, "Bank statement not found.")
    stmt_entries = list(statement.get("entries", []))
    accounts = list(collection("records").find({
        "workspaceId": ws, "kind": "cash_bank_accounts", "deletedAt": None,
    }))
    bank_acct_ids = [a.get("payload", {}).get("id", "") for a in accounts]
    journal_entries = list(collection("records").find({
        "workspaceId": ws, "kind": "journal_entries", "deletedAt": None,
    }))
    book_entries = []
    for je in journal_entries:
        jp = je.get("payload", {})
        book_entries.append({
            "id": jp.get("id", ""),
            "date": str(jp.get("date", ""))[:10],
            "amount": float(jp.get("totalDebit", 0)) or float(jp.get("totalCredit", 0)),
            "description": jp.get("memo", ""),
            "type": "debit" if float(jp.get("totalDebit", 0)) > 0 else "credit",
            "referenceId": jp.get("sourceId", ""),
        })
    matched = []
    unmatched_bank = []
    for se in stmt_entries:
        best_score = 0
        best_match = None
        for be in book_entries:
            score = _fuzzy_match_score(se, be)
            if score > best_score:
                best_score = score
                best_match = be
        if best_score >= 80:
            matched.append({
                "statementEntry": se,
                "bookEntry": best_match,
                "confidence": best_score,
                "autoMatched": True,
            })
        else:
            unmatched_bank.append({**se, "bestConfidence": best_score})
    collection("bank_statements").update_one(
        {"statementId": statement_id},
        {"$set": {
            "status": "Auto-Reconciled" if len(unmatched_bank) == 0 else "Partial",
            "matchedCount": len(matched),
            "unmatchedCount": len(unmatched_bank),
            "lastReconciledAt": _now(),
            "updatedAt": _now(),
        }},
    )
    return {
        "statementId": statement_id,
        "totalEntries": len(stmt_entries),
        "matchedCount": len(matched),
        "unmatchedCount": len(unmatched_bank),
        "autoReconciled": len(unmatched_bank) == 0,
        "matched": matched[:50],
        "unmatchedBankEntries": unmatched_bank[:50],
    }

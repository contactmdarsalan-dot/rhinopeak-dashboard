"""
Fiscal Period Locking & Date Validation Service
================================================
Enforces that journal entries can only be posted in OPEN fiscal periods.
Provides period lifecycle: Open → Locked → Closed.
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now, _recalc


def _period_id(ws: str, year: int, month: int) -> str:
    return f"PER-{ws}-{year}-{month:02d}"


def _current_fiscal_periods(ws: str) -> list[dict[str, Any]]:
    """Get or create fiscal periods for current and next year."""
    settings = collection("settings").find_one({"workspaceId": ws})
    fy_start_str = (settings or {}).get("fiscalYearStart", "July")
    fy_months = {
        "January": 1, "February": 2, "March": 3, "April": 4,
        "May": 5, "June": 6, "July": 7, "August": 8,
        "September": 9, "October": 10, "November": 11, "December": 12,
    }
    fy_start_month = fy_months.get(fy_start_str, 7)
    now = datetime.now(timezone.utc)
    current_year = now.year
    if now.month < fy_start_month:
        fy_year = current_year - 1
    else:
        fy_year = current_year
    return _ensure_periods(ws, fy_year, fy_start_month)


def _ensure_periods(ws: str, fy_year: int, fy_start_month: int) -> list[dict[str, Any]]:
    """Create fiscal periods for a fiscal year if they don't exist."""
    periods_coll = collection("fiscal_periods")
    periods = []
    for offset in range(12):
        m = fy_start_month + offset
        y = fy_year if m <= 12 else fy_year + 1
        if m > 12:
            m -= 12
        pid = _period_id(ws, y, m)
        existing = periods_coll.find_one({"periodId": pid})
        if not existing:
            period = {
                "workspaceId": ws,
                "periodId": pid,
                "fiscalYear": str(fy_year),
                "year": y,
                "month": m,
                "monthName": datetime(y, m, 1).strftime("%B"),
                "startDate": f"{y}-{m:02d}-01",
                "endDate": _month_end(y, m),
                "status": "Open",
                "lockedAt": None,
                "lockedBy": None,
                "closedAt": None,
                "closedBy": None,
                "createdAt": _now(),
                "updatedAt": _now(),
            }
            periods_coll.insert_one(period)
            periods.append(period)
        else:
            periods.append(existing)
    return [strip_mongo_id(p) for p in periods]


def _month_end(year: int, month: int) -> str:
    import calendar
    last = calendar.monthrange(year, month)[1]
    return f"{year}-{month:02d}-{last:02d}"


def validate_date_in_open_period(ws: str, date_str: str) -> dict[str, Any]:
    """
    Validate that the given date falls within an open fiscal period.
    Raises AppError if the period is locked or closed.
    """
    try:
        dt = datetime.strptime(date_str[:10], "%Y-%m-%d")
    except ValueError:
        raise AppError(400, f"Invalid date format: {date_str}")
    y, m = dt.year, dt.month
    pid = _period_id(ws, y, m)
    period = collection("fiscal_periods").find_one({"periodId": pid})
    if not period:
        _current_fiscal_periods(ws)
        period = collection("fiscal_periods").find_one({"periodId": pid})
        if not period:
            raise AppError(400, f"Fiscal period not found for {date_str}")
    status = period.get("status", "Open")
    if status != "Open":
        raise AppError(400, f"Fiscal period {y}-{m:02d} is {status}. Cannot post entries.")
    return strip_mongo_id(period)


def lock_period(ws: str, year: int, month: int, locked_by: str) -> dict[str, Any]:
    """Lock a fiscal period (prevents new entries but allows reporting)."""
    pid = _period_id(ws, year, month)
    periods_coll = collection("fiscal_periods")
    period = periods_coll.find_one({"periodId": pid})
    if not period:
        raise AppError(404, f"Period {year}-{month:02d} not found")
    if period.get("status") == "Closed":
        raise AppError(400, "Cannot lock a closed period")
    periods_coll.update_one({"periodId": pid}, {"$set": {
        "status": "Locked",
        "lockedAt": _now(),
        "lockedBy": locked_by,
        "updatedAt": _now(),
    }})
    return strip_mongo_id(periods_coll.find_one({"periodId": pid}))


def unlock_period(ws: str, year: int, month: int) -> dict[str, Any]:
    """Unlock a fiscal period to allow entries again."""
    pid = _period_id(ws, year, month)
    periods_coll = collection("fiscal_periods")
    period = periods_coll.find_one({"periodId": pid})
    if not period:
        raise AppError(404, f"Period {year}-{month:02d} not found")
    if period.get("status") != "Locked":
        raise AppError(400, "Only locked periods can be unlocked")
    periods_coll.update_one({"periodId": pid}, {"$set": {
        "status": "Open",
        "lockedAt": None,
        "lockedBy": None,
        "updatedAt": _now(),
    }})
    return strip_mongo_id(periods_coll.find_one({"periodId": pid}))


def close_period(ws: str, year: int, month: int, closed_by: str) -> dict[str, Any]:
    """
    Close a fiscal period permanently.
    Creates closing journal entry and locks the period.
    """
    pid = _period_id(ws, year, month)
    periods_coll = collection("fiscal_periods")
    period = periods_coll.find_one({"periodId": pid})
    if not period:
        raise AppError(404, f"Period {year}-{month:02d} not found")
    if period.get("status") == "Closed":
        raise AppError(400, "Period is already closed")
    end_date = period["endDate"]
    from apps.rhinokhata.services.accounting_service import close_period as _close_period
    je = _close_period(ws, closed_by, closed_by, end_date)
    periods_coll.update_one({"periodId": pid}, {"$set": {
        "status": "Closed",
        "closedAt": _now(),
        "closedBy": closed_by,
        "updatedAt": _now(),
    }})
    return {
        "period": strip_mongo_id(periods_coll.find_one({"periodId": pid})),
        "closingEntry": je,
    }


def list_periods(ws: str, fiscal_year: str | None = None) -> list[dict[str, Any]]:
    q = {"workspaceId": ws}
    if fiscal_year:
        q["fiscalYear"] = fiscal_year
    return [strip_mongo_id(p) for p in collection("fiscal_periods").find(q).sort([("year", 1), ("month", 1)])]


def get_period_status(ws: str, year: int, month: int) -> dict[str, Any]:
    pid = _period_id(ws, year, month)
    period = collection("fiscal_periods").find_one({"periodId": pid})
    if not period:
        return {"periodId": pid, "status": "Not Found"}
    return strip_mongo_id(period)

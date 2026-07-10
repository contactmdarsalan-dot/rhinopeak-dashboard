from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any

from apps.rhinokhata.domain.errors import AppError

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def normalize_email(email: str) -> str:
    return email.strip().lower()


def require_text(data: dict[str, Any], key: str, label: str | None = None) -> str:
    value = str(data.get(key, "")).strip()
    if not value:
        raise AppError(400, f"{label or key} is required.")
    return value


def require_email(email: str) -> str:
    if not EMAIL_RE.match(email):
        raise AppError(400, "Enter a valid email address.")
    return email


def require_permission(user: dict[str, Any], permission: str) -> None:
    # Delegate to mongo_service which has the PyMongo-based implementation
    from apps.rhinokhata.services.mongo_service import require_permission as _rp
    _rp(user, permission)


def role_by_name(workspace_id: str, name: str) -> dict[str, Any] | None:
    # Delegate to mongo_service which has the PyMongo-based implementation
    from apps.rhinokhata.services.mongo_service import role_by_name as _rbn
    return _rbn(workspace_id, name)


def stock_status(stock: float, reorder_level: float) -> str:
    if stock <= 0:
        return "Out of Stock"
    if stock <= reorder_level:
        return "Low Stock"
    return "In Stock"


def sale_total(items: list[dict[str, Any]], status: str) -> float:
    if status == "Refunded":
        return 0
    total = 0.0
    for item in items:
        total += float(item.get("quantity", 0)) * float(item.get("unitPrice", 0))
        total -= float(item.get("discount", 0))
        total += float(item.get("tax", 0))
    return round(total, 2)


def days_between(start: str, end: str) -> int:
    try:
        start_dt = datetime.fromisoformat(start[:10])
        end_dt = datetime.fromisoformat(end[:10])
        return (end_dt - start_dt).days
    except ValueError:
        return 0


def today_string() -> str:
    return datetime.now(timezone.utc).date().isoformat()


def customer_segment(total_spent: float, orders: int, last_order: str) -> str:
    if total_spent >= 200000 or orders >= 6:
        return "VIP"
    if last_order and days_between(last_order, today_string()) > 21:
        return "At-Risk"
    if orders >= 3:
        return "Regular"
    return "Occasional"

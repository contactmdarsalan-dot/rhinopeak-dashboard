from __future__ import annotations

import re
from datetime import datetime, timedelta
from typing import Any

from django.utils import timezone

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


def customer_segment(total_spent: float, orders: int, last_order: str) -> str:
    if total_spent >= 200000 or orders >= 6:
        return "VIP"
    if last_order and days_between(last_order, today_string()) > 21:
        return "At-Risk"
    if orders >= 3:
        return "Regular"
    return "Occasional"


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    return slug or "item"


def iso_now() -> str:
    return timezone.now().isoformat(timespec="seconds")


def today_string() -> str:
    return timezone.localdate().isoformat()


def future_iso(**kwargs: int) -> str:
    return (timezone.now() + timedelta(**kwargs)).isoformat(timespec="seconds")

"""
Event-Driven Polymorphic Journal Generator Service
===================================================
Generates double-entry journal entries from ANY source document type
(Sales, Purchases, Expenses, Payments, Receipts, Manufacturing, etc.)
using a polymorphic dispatch pattern.

Each source type defines a "journalizer" — a callable that transforms
a source document into balanced journal lines.
"""
from __future__ import annotations
from datetime import datetime, timezone
from typing import Any, Callable, Protocol
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now, _make_id, _recalc


class Journalizer(Protocol):
    def __call__(self, ws: str, source_doc: dict[str, Any], **kwargs: Any) -> dict[str, Any]:
        ...


_JOURNALIZERS: dict[str, Journalizer] = {}


def register_journalizer(source_type: str):
    """Decorator to register a journalizer for a source type."""
    def wrapper(func: Journalizer) -> Journalizer:
        _JOURNALIZERS[source_type] = func
        return func
    return wrapper


def generate_journal_entry(ws: str, source_type: str, source_id: str, user_id: str, user_name: str, **kwargs: Any) -> dict[str, Any]:
    """
    Generate a journal entry from ANY source document.
    Dispatches to the appropriate journalizer based on source_type.
    """
    journalizer = _JOURNALIZERS.get(source_type)
    if not journalizer:
        raise AppError(400, f"No journalizer registered for source type: {source_type}")

    source_doc = _resolve_source_doc(ws, source_type, source_id)
    if not source_doc:
        raise AppError(404, f"Source document not found: {source_type}/{source_id}")

    result = journalizer(ws, source_doc, user_id=user_id, user_name=user_name, **kwargs)
    if result.get("journalEntry"):
        _recalc(ws)
    return result


def list_registered_journalizers() -> dict[str, str]:
    return {k: v.__doc__ or "" for k, v in _JOURNALIZERS.items()}


def _resolve_source_doc(ws: str, source_type: str, source_id: str) -> dict[str, Any] | None:
    SOURCE_COLLECTIONS = {
        "Sale": ("sales_invoices", "journalId"),
        "Purchase": ("supplier_invoices", "journalId"),
        "Expense": ("records", None),
        "Payment": ("records", None),
        "Receipt": ("records", None),
        "GRN": ("grns", "id"),
        "GDN": ("gdns_dispatch", "id"),
        "Payroll": ("payroll_runs", "id"),
        "Depreciation": ("depreciation_runs", "id"),
        "FX Revaluation": ("fx_revaluations", "id"),
        "ECL Provision": ("ecl_provisions", "id"),
        "Bad Debt Write-off": ("bad_debt_writeoffs", "id"),
        "Manufacturing": ("manufacturing_entries", "id"),
        "Fixed Asset": ("fixed_assets", "id"),
        "Inventory Adjustment": ("inventory_adjustments", "id"),
    }

    coll_name, id_field = SOURCE_COLLECTIONS.get(source_type, (None, None))
    if coll_name:
        if coll_name == "records":
            doc = collection("records").find_one({"workspaceId": ws, "kind": source_type.lower() + "s", "id": source_id})
            if doc:
                return doc.get("payload", doc)
            doc = collection("records").find_one({"workspaceId": ws, "kind": source_type.lower(), "id": source_id})
            if doc:
                return doc.get("payload", doc)
        else:
            doc = collection(coll_name).find_one({"workspaceId": ws, id_field: source_id}) if id_field else collection(coll_name).find_one({"workspaceId": ws, "id": source_id})
            if doc:
                return doc

    je = collection("journal_entries").find_one({"workspaceId": ws, "journalId": source_id})
    if je:
        return je
    return None


def _get_lines_from_source(source_doc: dict[str, Any], line_fields: list[tuple[str, str, float]]) -> list[dict[str, Any]]:
    """Extract account lines from a source document."""
    return []

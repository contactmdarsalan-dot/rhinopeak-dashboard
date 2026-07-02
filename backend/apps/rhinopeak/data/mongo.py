from __future__ import annotations

from functools import lru_cache
from typing import Any
import logging

from django.conf import settings
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.collection import Collection
from pymongo.database import Database
from pymongo.errors import OperationFailure

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def mongo_client() -> MongoClient:
    logger.info(f"[MONGO] Connecting to {settings.MONGO_URI}")
    try:
        client = MongoClient(settings.MONGO_URI, serverSelectionTimeoutMS=settings.MONGO_SERVER_SELECTION_TIMEOUT_MS)
        client.admin.command("ping")
        logger.info("[MONGO] ✓ Successfully connected to MongoDB")
        return client
    except Exception as e:
        logger.error(f"[MONGO] ✗ Failed to connect: {e}")
        raise


def mongo_db() -> Database:
    db = mongo_client()[settings.MONGO_DB_NAME]
    logger.debug(f"[MONGO] Using database: {settings.MONGO_DB_NAME}")
    return db


def collection(name: str) -> Collection:
    return mongo_db()[name]


def ping_mongo() -> dict[str, Any]:
    try:
        result = mongo_client().admin.command("ping")
        logger.debug("[MONGO] Ping successful")
        return result
    except Exception as e:
        logger.error(f"[MONGO] Ping failed: {e}")
        raise

get_database = mongo_db

COLLECTION_NAMES = frozenset({
    "workspaces", "businesses", "roles", "users", "sessions",
    "password_reset_tokens", "payment_sessions", "device_tokens",
    "settings", "records", "platform_admins", "platform_feature_flags",
    "products", "feature_flags", "bank_statements", "platform_sessions",
    "audit_logs", "accounts", "journal_entries", "orders", "godowns",
    "batches", "support_tickets", "platforms", "plans", "invoices",
    "checkout_sessions", "cost_centers", "budgets", "receivables",
    # Manufacturing ERP collections (Phase 1)
    "work_centers", "boms", "routings", "work_orders",
    "batch_records", "standard_cost_cards", "grns", "gdns",
    # Accounting Modules
    "purchase_orders", "supplier_invoices", "gdns_dispatch",
    "fixed_assets", "depreciation_runs", "fx_rates", "fx_revaluations",
    "ecl_provisions", "bad_debt_writeoffs", "payroll_runs",
    "adjusting_entries", "manufacturing_entries",
    "sales_orders", "sales_invoices", "inventory_adjustments",
})


def strip_mongo_id(document: dict[str, Any] | None) -> dict[str, Any] | None:
    if document is None:
        return None
    cleaned = dict(document)
    cleaned.pop("_id", None)
    return cleaned


def _create_index(collection_obj: Collection, keys: list[tuple[str, int]], **options: Any) -> None:
    try:
        collection_obj.create_index(keys, **options)
    except OperationFailure as exc:
        if exc.code == 85:
            return
        raise


def ensure_indexes() -> None:
    ping_mongo()
    db = mongo_db()
    db.workspaces.create_index([("id", ASCENDING)], unique=True)
    db.workspaces.create_index([("plan", ASCENDING)])
    db.workspaces.create_index([("status", ASCENDING)])
    db.workspaces.create_index([("subscriptionStatus", ASCENDING)])
    db.workspaces.create_index([("country", ASCENDING), ("timezone", ASCENDING)])
    db.workspaces.create_index([("createdAt", DESCENDING)])

    db.businesses.create_index([("id", ASCENDING)], unique=True)
    db.businesses.create_index([("workspaceId", ASCENDING), ("createdAt", ASCENDING)])

    db.roles.create_index([("id", ASCENDING)], unique=True)
    db.roles.create_index([("workspaceId", ASCENDING), ("name", ASCENDING)], unique=True)
    db.roles.create_index([("workspaceId", ASCENDING), ("systemRole", DESCENDING)])

    db.users.create_index([("id", ASCENDING)], unique=True)
    db.users.create_index([("emailNormalized", ASCENDING)], unique=True)
    db.users.create_index([("workspaceId", ASCENDING), ("role", ASCENDING)])
    db.users.create_index([("status", ASCENDING)])
    db.users.create_index([("lastLoginAt", DESCENDING)])

    db.sessions.create_index([("accessTokenHash", ASCENDING)], unique=True)
    db.sessions.create_index([("refreshTokenHash", ASCENDING)], unique=True)
    db.sessions.create_index([("userId", ASCENDING)])
    db.sessions.create_index([("expiresAt", ASCENDING)])
    db.sessions.create_index([("revokedAt", ASCENDING)])

    db.password_reset_tokens.create_index([("id", ASCENDING)], unique=True)
    db.password_reset_tokens.create_index([("userId", ASCENDING), ("tokenHash", ASCENDING), ("usedAt", ASCENDING)])
    db.password_reset_tokens.create_index([("expiresAt", ASCENDING)])

    db.payment_sessions.create_index([("transactionUuid", ASCENDING)], unique=True)
    db.payment_sessions.create_index([("workspaceId", ASCENDING), ("createdAt", DESCENDING)])
    db.payment_sessions.create_index([("status", ASCENDING)])
    _create_index(
        db.payment_sessions,
        [("workspaceId", ASCENDING), ("status", ASCENDING), ("createdAt", DESCENDING)],
        name="idx_payment_workspace_status_created",
    )

    _create_index(db.device_tokens, [("workspaceId", ASCENDING), ("userId", ASCENDING), ("tokenHash", ASCENDING)], unique=True, name="idx_device_token_unique")
    _create_index(db.device_tokens, [("workspaceId", ASCENDING), ("userId", ASCENDING), ("updatedAt", DESCENDING)], name="idx_device_token_user_updated")
    db.device_tokens.create_index([("tokenHash", ASCENDING)])
    db.device_tokens.create_index([("enabled", ASCENDING), ("updatedAt", DESCENDING)])

    db.settings.create_index([("workspaceId", ASCENDING)], unique=True)

    db.records.create_index([("workspaceId", ASCENDING), ("kind", ASCENDING), ("id", ASCENDING)], unique=True)
    db.records.create_index([("workspaceId", ASCENDING), ("kind", ASCENDING), ("updatedAt", DESCENDING)])
    db.records.create_index([("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.date", DESCENDING)])
    db.records.create_index([("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.customerId", ASCENDING)])
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.supplierId", ASCENDING)],
        name="idx_workspace_kind_supplier",
    )
    db.records.create_index([("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.sku", ASCENDING)])
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.status", ASCENDING)],
        name="idx_workspace_kind_status",
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.operationKey", ASCENDING)],
        unique=True,
        name="idx_sync_operation_key",
        partialFilterExpression={"kind": "sync_operations", "payload.operationKey": {"$exists": True}},
    )
    db.records.create_index([("kind", ASCENDING), ("id", ASCENDING)])
    db.records.create_index([("kind", ASCENDING), ("payload.status", ASCENDING)])
    db.records.create_index([("kind", ASCENDING), ("payload.priority", ASCENDING)])
    db.records.create_index([("deletedAt", ASCENDING)])

    db.platform_admins.create_index([("id", ASCENDING)], unique=True)
    db.platform_admins.create_index([("emailNormalized", ASCENDING)], unique=True)
    db.platform_admins.create_index([("role", ASCENDING)])
    db.platform_admins.create_index([("status", ASCENDING)])

    db.platform_feature_flags.create_index([("id", ASCENDING)], unique=True)
    db.platform_feature_flags.create_index([("area", ASCENDING), ("enabled", ASCENDING)])
    db.platform_feature_flags.create_index([("updatedAt", DESCENDING)])

    db.products.create_index([("workspaceId", ASCENDING), ("sku", ASCENDING)], unique=True)
    db.products.create_index([("productId", ASCENDING)], unique=True)
    db.feature_flags.create_index([("platformId", ASCENDING), ("key", ASCENDING)], unique=True)
    db.feature_flags.create_index([("flagId", ASCENDING)], unique=True)
    db.bank_statements.create_index([("workspaceId", ASCENDING), ("statementId", ASCENDING)], unique=True)
    db.bank_statements.create_index([("workspaceId", ASCENDING), ("period", ASCENDING)], unique=True)

    db.platform_sessions.create_index([("accessTokenHash", ASCENDING)], unique=True)
    db.platform_sessions.create_index([("adminId", ASCENDING)])
    db.platform_sessions.create_index([("expiresAt", ASCENDING)])
    db.platform_sessions.create_index([("revokedAt", ASCENDING)])

    _create_index(db.audit_logs, [("workspaceId", ASCENDING), ("timestamp", DESCENDING)], name="idx_audit_workspace_timestamp")
    _create_index(db.audit_logs, [("actor.id", ASCENDING), ("timestamp", DESCENDING)], name="idx_audit_actor_timestamp")
    _create_index(db.audit_logs, [("action", ASCENDING), ("timestamp", DESCENDING)], name="idx_audit_action_timestamp")
    db.audit_logs.create_index([("module", ASCENDING), ("timestamp", DESCENDING)])
    db.audit_logs.create_index([("success", ASCENDING), ("timestamp", DESCENDING)])

    # Business-query indexes: money movements by account, party ledger by party, etc.
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.accountId", ASCENDING)],
        name="idx_workspace_kind_account",
        partialFilterExpression={
            "kind": {"$in": ["money_movements", "cash_bank_accounts"]},
            "payload.accountId": {"$exists": True},
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.partyId", ASCENDING)],
        name="idx_workspace_kind_party",
        partialFilterExpression={
            "kind": "party_ledger",
            "payload.partyId": {"$exists": True},
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.customer", ASCENDING)],
        name="idx_workspace_kind_customer",
        partialFilterExpression={
            "kind": "sales",
            "payload.customer": {"$exists": True},
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.supplier", ASCENDING)],
        name="idx_workspace_kind_supplier_name",
        partialFilterExpression={
            "kind": "purchases",
            "payload.supplier": {"$exists": True},
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.recordType", ASCENDING), ("payload.recordId", ASCENDING)],
        name="idx_workspace_kind_record_link",
        partialFilterExpression={
            "kind": "documents",
            "payload.recordType": {"$exists": True},
        },
    )

    # ── Advanced ERP: indexes on records by kind ─────────────────────
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.code", ASCENDING)],
        name="idx_workspace_kind_wms_code",
        partialFilterExpression={
            "kind": {"$in": ["warehouses", "zones", "aisles", "bins"]},
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.warehouseId", ASCENDING)],
        name="idx_workspace_kind_warehouse_ref",
        partialFilterExpression={
            "kind": {"$in": ["zones", "aisles", "bins"]},
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.status", ASCENDING)],
        name="idx_workspace_kind_qc_status",
        partialFilterExpression={
            "kind": "qc_tickets",
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.batchId", ASCENDING)],
        name="idx_workspace_kind_batch",
        partialFilterExpression={
            "kind": {"$in": ["cost_layers", "qc_tickets"]},
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.productId", ASCENDING)],
        name="idx_workspace_kind_product_ref",
        partialFilterExpression={
            "kind": {"$in": ["cost_layers", "procurement_proposals"]},
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.status", ASCENDING), ("payload.createdAt", DESCENDING)],
        name="idx_workspace_kind_proposal_status",
        partialFilterExpression={
            "kind": "procurement_proposals",
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.statementId", ASCENDING)],
        name="idx_workspace_kind_statement",
        partialFilterExpression={
            "kind": "bank_feed_connections",
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.invoiceStatus", ASCENDING)],
        name="idx_workspace_kind_einvoice_status",
        partialFilterExpression={
            "kind": "e_invoice_logs",
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.currency", ASCENDING)],
        name="idx_workspace_kind_forex_currency",
        partialFilterExpression={
            "kind": "forex_valuations",
        },
    )
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.workOrderId", ASCENDING)],
        name="idx_workspace_kind_work_order",
        partialFilterExpression={
            "kind": {"$in": ["work_order_labors", "machine_run_logs"]},
        },
    )

    # Ensure all named collections exist (so they have the default _id index)
    for name in COLLECTION_NAMES:
        try:
            db.create_collection(name)
        except Exception:
            pass


def mongo_counts() -> dict[str, int]:
    db = mongo_db()
    return {
        "workspaces": db.workspaces.count_documents({"deletedAt": {"$exists": False}}),
        "users": db.users.count_documents({}),
        "roles": db.roles.count_documents({}),
        "businesses": db.businesses.count_documents({}),
        "records": db.records.count_documents({}),
        "sessions": db.sessions.count_documents({}),
        "password_reset_tokens": db.password_reset_tokens.count_documents({}),
        "device_tokens": db.device_tokens.count_documents({}),
        "settings": db.settings.count_documents({}),
        "platform_admins": db.platform_admins.count_documents({}),
        "platform_feature_flags": db.platform_feature_flags.count_documents({}),
        "platform_sessions": db.platform_sessions.count_documents({}),
    }

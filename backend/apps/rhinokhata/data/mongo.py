from __future__ import annotations

from functools import lru_cache
from typing import Any
import logging
from urllib.parse import urlparse, urlunparse

from django.conf import settings
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.collection import Collection
from pymongo.database import Database
from pymongo.errors import OperationFailure

logger = logging.getLogger(__name__)


def _mask_mongo_uri(uri: str) -> str:
    parsed = urlparse(uri)
    if parsed.password:
        netloc = f"{parsed.username}:****@{parsed.hostname}"
        if parsed.port:
            netloc += f":{parsed.port}"
        parsed = parsed._replace(netloc=netloc)
    return urlunparse(parsed)


@lru_cache(maxsize=1)
def mongo_client() -> MongoClient:
    safe_uri = _mask_mongo_uri(settings.MONGO_URI)
    logger.info(f"[MONGO] Connecting to {safe_uri}")
    try:
        client = MongoClient(
            settings.MONGO_URI,
            serverSelectionTimeoutMS=settings.MONGO_SERVER_SELECTION_TIMEOUT_MS,
            maxPoolSize=50,
            minPoolSize=5,
            maxIdleTimeMS=30000,
            waitQueueTimeoutMS=5000,
            w="majority",
            journal=True,
            wtimeoutMS=5000,
            readPreference='primary',
        )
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
    "notifications",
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
        if "name" not in options:
            col_name = collection_obj.name
            fields = "_".join(k[0].replace(".", "_") for k in keys)
            options["name"] = f"idx_{col_name}_{fields}"
        collection_obj.create_index(keys, **options)
    except OperationFailure as exc:
        if exc.code == 85:
            return
        raise


def ensure_indexes() -> None:
    ping_mongo()
    db = mongo_db()
    _create_index(db.workspaces, [("id", ASCENDING)], unique=True, name="idx_workspaces_id")
    _create_index(db.workspaces, [("plan", ASCENDING)], name="idx_workspaces_plan")
    _create_index(db.workspaces, [("status", ASCENDING)], name="idx_workspaces_status")
    _create_index(db.workspaces, [("subscriptionStatus", ASCENDING)], name="idx_workspaces_subscription_status")
    _create_index(db.workspaces, [("country", ASCENDING), ("timezone", ASCENDING)], name="idx_workspaces_country_timezone")
    _create_index(db.workspaces, [("createdAt", DESCENDING)], name="idx_workspaces_created_at")

    _create_index(db.businesses, [("id", ASCENDING)], unique=True, name="idx_businesses_id")
    _create_index(db.businesses, [("workspaceId", ASCENDING), ("createdAt", ASCENDING)], name="idx_businesses_workspace_created")

    _create_index(db.roles, [("id", ASCENDING)], unique=True, name="idx_roles_id")
    _create_index(db.roles, [("workspaceId", ASCENDING), ("name", ASCENDING)], unique=True, name="idx_roles_workspace_name")
    _create_index(db.roles, [("workspaceId", ASCENDING), ("systemRole", DESCENDING)], name="idx_roles_workspace_system_role")

    _create_index(db.users, [("id", ASCENDING)], unique=True, name="idx_users_id")
    _create_index(db.users, [("emailNormalized", ASCENDING)], unique=True, name="idx_users_email_normalized")
    _create_index(db.users, [("workspaceId", ASCENDING), ("role", ASCENDING)], name="idx_users_workspace_role")
    _create_index(db.users, [("status", ASCENDING)], name="idx_users_status")
    _create_index(db.users, [("lastLoginAt", DESCENDING)], name="idx_users_last_login")

    _create_index(db.sessions, [("accessTokenHash", ASCENDING)], unique=True, name="idx_sessions_access_token")
    _create_index(db.sessions, [("refreshTokenHash", ASCENDING)], unique=True, name="idx_sessions_refresh_token")
    _create_index(db.sessions, [("userId", ASCENDING)], name="idx_sessions_user")
    _create_index(db.sessions, [("expiresAt", ASCENDING)], expireAfterSeconds=0, name="idx_sessions_expires_at")
    _create_index(db.sessions, [("revokedAt", ASCENDING)], name="idx_sessions_revoked_at")

    _create_index(db.password_reset_tokens, [("id", ASCENDING)], unique=True, name="idx_pwd_reset_id")
    _create_index(db.password_reset_tokens, [("userId", ASCENDING), ("tokenHash", ASCENDING), ("usedAt", ASCENDING)], name="idx_pwd_reset_user_token_used")
    _create_index(db.password_reset_tokens, [("expiresAt", ASCENDING)], expireAfterSeconds=0, name="idx_pwd_reset_expires")

    _create_index(db.payment_sessions, [("transactionUuid", ASCENDING)], unique=True, name="idx_payment_txn_uuid")
    _create_index(db.payment_sessions, [("workspaceId", ASCENDING), ("createdAt", DESCENDING)], name="idx_payment_workspace_created")
    _create_index(db.payment_sessions, [("status", ASCENDING)], name="idx_payment_status")
    _create_index(
        db.payment_sessions,
        [("workspaceId", ASCENDING), ("status", ASCENDING), ("createdAt", DESCENDING)],
        name="idx_payment_workspace_status_created",
    )

    _create_index(db.device_tokens, [("workspaceId", ASCENDING), ("userId", ASCENDING), ("tokenHash", ASCENDING)], unique=True, name="idx_device_token_unique")
    _create_index(db.device_tokens, [("workspaceId", ASCENDING), ("userId", ASCENDING), ("updatedAt", DESCENDING)], name="idx_device_token_user_updated")
    _create_index(db.device_tokens, [("tokenHash", ASCENDING)], name="idx_device_token_hash")
    _create_index(db.device_tokens, [("enabled", ASCENDING), ("updatedAt", DESCENDING)], name="idx_device_token_enabled_updated")

    _create_index(db.settings, [("workspaceId", ASCENDING)], unique=True, name="idx_settings_workspace")

    _create_index(db.records, [("workspaceId", ASCENDING), ("kind", ASCENDING), ("id", ASCENDING)], unique=True, name="idx_records_workspace_kind_id")
    _create_index(db.records, [("workspaceId", ASCENDING), ("kind", ASCENDING), ("updatedAt", DESCENDING)], name="idx_records_workspace_kind_updated")
    _create_index(db.records, [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.date", DESCENDING)], name="idx_records_workspace_kind_date")
    _create_index(db.records, [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.customerId", ASCENDING)], name="idx_records_workspace_kind_customer_id")
    _create_index(
        db.records,
        [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.supplierId", ASCENDING)],
        name="idx_workspace_kind_supplier",
    )
    _create_index(db.records, [("workspaceId", ASCENDING), ("kind", ASCENDING), ("payload.sku", ASCENDING)], name="idx_records_workspace_kind_sku")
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
    _create_index(db.records, [("kind", ASCENDING), ("id", ASCENDING)], name="idx_records_kind_id")
    _create_index(db.records, [("kind", ASCENDING), ("payload.status", ASCENDING)], name="idx_records_kind_status")
    _create_index(db.records, [("kind", ASCENDING), ("payload.priority", ASCENDING)], name="idx_records_kind_priority")
    _create_index(db.records, [("deletedAt", ASCENDING)], name="idx_records_deleted_at")

    _create_index(db.platform_admins, [("id", ASCENDING)], unique=True, name="idx_platform_admins_id")
    _create_index(db.platform_admins, [("emailNormalized", ASCENDING)], unique=True, name="idx_platform_admins_email")
    _create_index(db.platform_admins, [("role", ASCENDING)], name="idx_platform_admins_role")
    _create_index(db.platform_admins, [("status", ASCENDING)], name="idx_platform_admins_status")

    _create_index(db.platform_feature_flags, [("id", ASCENDING)], unique=True, name="idx_platform_ff_id")
    _create_index(db.platform_feature_flags, [("area", ASCENDING), ("enabled", ASCENDING)], name="idx_platform_ff_area_enabled")
    _create_index(db.platform_feature_flags, [("updatedAt", DESCENDING)], name="idx_platform_ff_updated")

    _create_index(db.products, [("workspaceId", ASCENDING), ("sku", ASCENDING)], unique=True, name="idx_products_workspace_sku")
    _create_index(db.products, [("productId", ASCENDING)], unique=True, name="idx_products_product_id")
    _create_index(db.feature_flags, [("platformId", ASCENDING), ("key", ASCENDING)], unique=True, name="idx_feature_flags_platform_key")
    _create_index(db.feature_flags, [("flagId", ASCENDING)], unique=True, name="idx_feature_flags_flag_id")
    _create_index(db.bank_statements, [("workspaceId", ASCENDING), ("statementId", ASCENDING)], unique=True, name="idx_bank_stmts_workspace_stmt")
    _create_index(db.bank_statements, [("workspaceId", ASCENDING), ("period", ASCENDING)], unique=True, name="idx_bank_stmts_workspace_period")

    _create_index(db.platform_sessions, [("accessTokenHash", ASCENDING)], unique=True, name="idx_platform_sessions_access_token")
    _create_index(db.platform_sessions, [("adminId", ASCENDING)], name="idx_platform_sessions_admin")
    _create_index(db.platform_sessions, [("expiresAt", ASCENDING)], name="idx_platform_sessions_expires")
    _create_index(db.platform_sessions, [("revokedAt", ASCENDING)], name="idx_platform_sessions_revoked")

    _create_index(db.notifications, [("workspaceId", ASCENDING), ("userId", ASCENDING), ("createdAt", DESCENDING)], name="idx_notifications_workspace_user_created")

    _create_index(db.audit_logs, [("workspaceId", ASCENDING), ("timestamp", DESCENDING)], name="idx_audit_workspace_timestamp")
    _create_index(db.audit_logs, [("actor.id", ASCENDING), ("timestamp", DESCENDING)], name="idx_audit_actor_timestamp")
    _create_index(db.audit_logs, [("action", ASCENDING), ("timestamp", DESCENDING)], name="idx_audit_action_timestamp")
    _create_index(db.audit_logs, [("module", ASCENDING), ("timestamp", DESCENDING)], name="idx_audit_module_timestamp")
    _create_index(db.audit_logs, [("success", ASCENDING), ("timestamp", DESCENDING)], name="idx_audit_success_timestamp")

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

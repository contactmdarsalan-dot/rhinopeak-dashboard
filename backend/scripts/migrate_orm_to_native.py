"""Standalone script: migrate ORM collections (rp_*) to native MongoDB collections.

Usage:
    python scripts/migrate_orm_to_native.py
    python scripts/migrate_orm_to_native.py --dry-run

Both ORM (django_mongodb_backend) and native PyMongo data live in the same
MongoDB database. This script copies all documents from ORM rp_* collections
into native collections, transforming field names as needed.

Run with --dry-run to see counts before migrating.
"""

from __future__ import annotations

import argparse
import logging
import os
import sys
from datetime import datetime
from typing import Any

from pymongo import MongoClient
from pymongo.errors import OperationFailure

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger("migrate")


def iso_now() -> str:
    return datetime.utcnow().isoformat()


def get_client() -> MongoClient:
    uri = os.environ.get(
        "RHINOKHATA_MONGO_URI",
        os.environ.get("MONGO_URI", "mongodb://localhost:27017"),
    )
    client = MongoClient(uri, serverSelectionTimeoutMS=5000)
    client.admin.command("ping")
    return client


FIELD_MAP_WORKSPACE = {
    "name": "name",
    "category": "category",
    "address": "address",
    "plan": "plan",
    "billing_cycle": "billingCycle",
    "status": "status",
    "created_at": "createdAt",
}

FIELD_MAP_BUSINESS = {
    "name": "name",
    "category": "category",
    "address": "address",
    "created_at": "createdAt",
}

FIELD_MAP_ROLE = {
    "name": "name",
    "description": "description",
    "system_role": "systemRole",
    "permissions": "permissions",
    "created_at": "createdAt",
}

FIELD_MAP_USER = {
    "name": "name",
    "email": "email",
    "email_normalized": "emailNormalized",
    "role": "role",
    "status": "status",
    "last_active": "lastActive",
    "password_salt": "passwordSalt",
    "password_hash": "passwordHash",
    "created_at": "createdAt",
}

FIELD_MAP_SETTINGS = {
    "business_name": "businessName",
    "currency": "currency",
    "fiscal_year_start": "fiscalYearStart",
    "compact_tables": "compactTables",
    "low_stock_alerts": "lowStockAlerts",
    "daily_sales_summary": "dailySalesSummary",
    "new_customer_signup": "newCustomerSignup",
    "two_factor_enabled": "twoFactorEnabled",
    "scheduled_reports": "scheduledReports",
}

FIELD_MAP_SESSION = {
    "access_token_hash": "accessTokenHash",
    "refresh_token_hash": "refreshTokenHash",
    "expires_at": "expiresAt",
    "refresh_expires_at": "refreshExpiresAt",
    "created_at": "createdAt",
}

FIELD_MAP_PASSWORD_RESET = {
    "token_hash": "tokenHash",
    "expires_at": "expiresAt",
    "created_at": "createdAt",
}

FIELD_MAP_PLATFORM_ADMIN = {
    "name": "name",
    "email": "email",
    "email_normalized": "emailNormalized",
    "role": "role",
    "status": "status",
    "last_active": "lastActive",
    "password_salt": "passwordSalt",
    "password_hash": "passwordHash",
    "created_by": "createdBy",
    "created_at": "createdAt",
}

FIELD_MAP_PLATFORM_SESSION = {
    "access_token_hash": "accessTokenHash",
    "expires_at": "expiresAt",
    "created_at": "createdAt",
}


def remap(doc: dict[str, Any], field_map: dict[str, str], extra: dict[str, Any] | None = None) -> dict[str, Any]:
    result = {}
    for orm_key, native_key in field_map.items():
        val = doc.get(orm_key)
        if val is not None:
            if isinstance(val, datetime):
                val = val.isoformat()
            result[native_key] = val
    if extra:
        result.update(extra)
    return result


def count_orm(db, name: str) -> int:
    try:
        return db[name].count_documents({})
    except OperationFailure:
        return 0


def migrate_collection(
    db,
    orm_name: str,
    native_name: str,
    field_map: dict[str, str],
    id_field: str = "id",
    id_transform: callable | None = None,
    extra: dict[str, Any] | None = None,
    pre_filter: dict[str, Any] | None = None,
    post_process: callable | None = None,
    dry_run: bool = False,
) -> int:
    """Migrate docs from orm_name to native_name, tracking migrated count."""
    orm_coll = db[orm_name]
    native_coll = db[native_name]

    try:
        cursor = orm_coll.find(pre_filter or {})
    except OperationFailure:
        return 0

    migrated = 0
    for doc in cursor:
        doc_id = doc.get(id_field)
        if doc_id:
            doc_id = id_transform(doc_id) if id_transform else str(doc_id)
            existing = native_coll.find_one({id_field: doc_id})
            if existing:
                continue

            if dry_run:
                migrated += 1
                continue

            n_doc = remap(doc, field_map, extra)
            # Add ID
            n_doc[id_field] = doc_id
            # Run post-process hook
            if post_process:
                post_process(db, doc, n_doc)
            native_coll.insert_one(n_doc)
            native_coll.update_one({id_field: doc_id}, {"$set": {"_id": doc_id}})
            migrated += 1

    return migrated


def _post_process_user(db, orm_doc, n_doc):
    """Add user-specific fields."""
    workspace_id = str(orm_doc.get("workspace_id") or "")
    role_record_id = str(orm_doc.get("role_record_id") or "")
    n_doc["workspaceId"] = workspace_id
    n_doc["roleId"] = role_record_id
    n_doc.setdefault("phone", "")
    n_doc.setdefault("avatarUrl", "")
    n_doc.setdefault("locale", "en")
    n_doc.setdefault("isEmailVerified", False)
    n_doc.setdefault("invitedBy", "")
    n_doc.setdefault("lastLoginAt", n_doc.get("lastActive", ""))
    n_doc.setdefault("updatedAt", n_doc.get("createdAt", ""))


def _post_process_business(db, orm_doc, n_doc):
    workspace_id = str(orm_doc.get("workspace_id") or "")
    n_doc["workspaceId"] = workspace_id
    n_doc.setdefault("phone", "")
    n_doc.setdefault("email", "")
    n_doc.setdefault("taxId", "")
    n_doc.setdefault("currency", "NPR")
    n_doc.setdefault("isPrimary", True)
    n_doc.setdefault("updatedAt", n_doc.get("createdAt", ""))


def _post_process_role(db, orm_doc, n_doc):
    workspace_id = str(orm_doc.get("workspace_id") or "")
    n_doc["workspaceId"] = workspace_id
    n_doc["slug"] = (n_doc.get("name", "") or "").lower().replace(" ", "-")
    n_doc["createdBy"] = ""
    n_doc["updatedAt"] = n_doc.get("createdAt", "")


def _post_process_settings(db, orm_doc, n_doc):
    workspace_id = str(orm_doc.get("workspace_id") or "")
    n_doc["workspaceId"] = workspace_id
    n_doc.setdefault("panVatNumber", "")
    n_doc.setdefault("language", "en")
    n_doc.setdefault("timezone", "UTC")
    n_doc.setdefault("dateFormat", "YYYY-MM-DD")
    n_doc.setdefault("numberFormat", "en-US")
    n_doc.setdefault("taxRate", 13.0)
    n_doc.setdefault("invoicePrefix", "INV-")
    n_doc.setdefault("receiptFooter", "")
    n_doc.setdefault("defaultPaymentMethod", "cash")


def _post_process_session(db, orm_doc, n_doc):
    n_doc["userId"] = str(orm_doc.get("user_id") or "")
    n_doc.setdefault("userAgent", "")
    n_doc.setdefault("ipAddress", "")
    if orm_doc.get("revoked_at"):
        val = orm_doc["revoked_at"]
        n_doc["revokedAt"] = val.isoformat() if isinstance(val, datetime) else str(val)


def _post_process_password_reset(db, orm_doc, n_doc):
    n_doc["userId"] = str(orm_doc.get("user_id") or "")
    n_doc["requestedIp"] = ""
    if orm_doc.get("used_at"):
        val = orm_doc["used_at"]
        n_doc["usedAt"] = val.isoformat() if isinstance(val, datetime) else str(val)


def _post_process_platform_admin(db, orm_doc, n_doc):
    n_doc.setdefault("phone", "")
    n_doc.setdefault("permissions", [])
    n_doc.setdefault("lastLoginAt", n_doc.get("lastActive", ""))
    n_doc.setdefault("updatedAt", n_doc.get("createdAt", ""))


def _post_process_platform_session(db, orm_doc, n_doc):
    n_doc["adminId"] = str(orm_doc.get("admin_id") or "")
    n_doc.setdefault("userAgent", "")
    n_doc.setdefault("ipAddress", "")
    if orm_doc.get("revoked_at"):
        val = orm_doc["revoked_at"]
        n_doc["revokedAt"] = val.isoformat() if isinstance(val, datetime) else str(val)


def _post_process_workspace(db, orm_doc, n_doc):
    trial = orm_doc.get("trial_ends_at")
    n_doc.setdefault("country", "")
    n_doc.setdefault("timezone", "UTC")
    n_doc.setdefault("locale", "en")
    n_doc["billingCycle"] = orm_doc.get("billing_cycle", "monthly")
    n_doc["subscriptionStatus"] = "trial"
    n_doc["trialEndsAt"] = trial.isoformat() if isinstance(trial, datetime) else str(trial or "")
    n_doc["planStartedAt"] = n_doc.get("createdAt", "")
    n_doc["ownerUserId"] = ""
    n_doc["updatedAt"] = n_doc.get("createdAt", "")


def migrate_records(db, dry_run: bool = False) -> int:
    """Migrate rp_workspace_records to native records collection."""
    orm_coll = db["rp_workspace_records"]
    native_coll = db["records"]

    try:
        cursor = orm_coll.find({})
    except OperationFailure:
        return 0

    migrated = 0
    for doc in cursor:
        ws_id = str(doc.get("workspace_id") or "")
        kind = doc.get("kind") or ""
        rec_id = doc.get("id") or ""

        if not ws_id or not kind or not rec_id:
            continue

        existing = native_coll.find_one({"workspaceId": ws_id, "kind": kind, "id": rec_id})
        if existing:
            continue

        if dry_run:
            migrated += 1
            continue

        n_doc = {
            "workspaceId": ws_id,
            "kind": kind,
            "id": rec_id,
            "payload": doc.get("payload") or {},
        }

        created = doc.get("created_at")
        updated = doc.get("updated_at")

        if isinstance(created, datetime):
            n_doc["createdAt"] = created.isoformat()
        elif isinstance(created, str):
            n_doc["createdAt"] = created
        else:
            n_doc["createdAt"] = iso_now()

        if isinstance(updated, datetime):
            n_doc["updatedAt"] = updated.isoformat()
        elif isinstance(updated, str):
            n_doc["updatedAt"] = updated
        else:
            n_doc["updatedAt"] = iso_now()

        deleted = doc.get("deleted_at")
        if deleted:
            if isinstance(deleted, datetime):
                n_doc["deletedAt"] = deleted.isoformat()
            else:
                n_doc["deletedAt"] = str(deleted)

        native_coll.insert_one(n_doc)
        native_coll.update_one(
            {"workspaceId": ws_id, "kind": kind, "id": rec_id},
            {"$set": {"_id": f"{ws_id}:{kind}:{rec_id}"}},
        )
        migrated += 1

    return migrated


def ensure_indexes(db) -> None:
    from pymongo import ASCENDING, DESCENDING

    for coll_name in ["workspaces", "businesses", "roles", "users", "settings", "records"]:
        try:
            db.create_collection(coll_name)
        except Exception:
            pass

    db.workspaces.create_index([("id", ASCENDING)], unique=True)
    db.businesses.create_index([("id", ASCENDING)], unique=True)
    db.businesses.create_index([("workspaceId", ASCENDING)])
    db.roles.create_index([("id", ASCENDING)], unique=True)
    db.roles.create_index([("workspaceId", ASCENDING), ("name", ASCENDING)], unique=True)
    db.users.create_index([("id", ASCENDING)], unique=True)
    db.users.create_index([("emailNormalized", ASCENDING)], unique=True)
    db.users.create_index([("workspaceId", ASCENDING)])
    db.settings.create_index([("workspaceId", ASCENDING)], unique=True)
    db.records.create_index([("workspaceId", ASCENDING), ("kind", ASCENDING), ("id", ASCENDING)], unique=True)
    db.records.create_index([("workspaceId", ASCENDING), ("kind", ASCENDING), ("updatedAt", DESCENDING)])
    db.records.create_index([("kind", ASCENDING), ("id", ASCENDING)])

    logger.info("Indexes ensured.")


def main():
    parser = argparse.ArgumentParser(description="Migrate ORM collections to native MongoDB collections.")
    parser.add_argument("--dry-run", action="store_true", help="Show what would be migrated without writing.")
    args = parser.parse_args()

    dry_run = args.dry_run

    print("=" * 64)
    print("  RhinoKhata: ORM → Native MongoDB Migration")
    print("=" * 64)

    client = get_client()
    db_name = os.environ.get("RHINOKHATA_MONGO_DB_NAME", os.environ.get("RHINOKHATA_DB", "rhinokhata_dashboard"))
    db = client[db_name]

    print(f"\nDatabase: {db_name}")
    if dry_run:
        print("MODE: Dry run (no writes)")
    print()

    # ORM → native collection mappings
    migrations = [
        ("rp_workspaces", "workspaces", FIELD_MAP_WORKSPACE, "id", None, None, _post_process_workspace),
        ("rp_businesses", "businesses", FIELD_MAP_BUSINESS, "id", None, None, _post_process_business),
        ("rp_workspace_roles", "roles", FIELD_MAP_ROLE, "id", None, None, _post_process_role),
        ("rp_workspace_settings", "settings", FIELD_MAP_SETTINGS, "workspace_id", str, None, _post_process_settings),
        ("rp_users", "users", FIELD_MAP_USER, "id", None, None, _post_process_user),
        ("rp_sessions", "sessions", FIELD_MAP_SESSION, "access_token_hash", str, None, _post_process_session),
        ("rp_password_reset_tokens", "password_reset_tokens", FIELD_MAP_PASSWORD_RESET, "id", str, None, _post_process_password_reset),
        ("rp_platform_admins", "platform_admins", FIELD_MAP_PLATFORM_ADMIN, "id", None, None, _post_process_platform_admin),
        ("rp_platform_sessions", "platform_sessions", FIELD_MAP_PLATFORM_SESSION, "access_token_hash", str, None, _post_process_platform_session),
    ]

    print(f"{'Collection':<35} {'ORM Docs':<12} {'Native Docs':<12} {'To Migrate':<12}")
    print("-" * 71)
    total_migrated = 0

    for orm_name, native_name, field_map, id_field, id_transform, extra, post_process in migrations:
        orm_count = count_orm(db, orm_name)
        native_count = count_orm(db, native_name)

        migrated = migrate_collection(
            db, orm_name, native_name, field_map,
            id_field=id_field,
            id_transform=id_transform,
            extra=extra,
            post_process=post_process,
            dry_run=dry_run,
        )
        total_migrated += migrated
        print(f"{orm_name:<20} → {native_name:<12} {str(orm_count):<12} {str(native_count):<12} {str(migrated):<12}")

    # Migrate records (special case)
    orm_rec_count = count_orm(db, "rp_workspace_records")
    native_rec_count = count_orm(db, "records")
    rec_migrated = migrate_records(db, dry_run=dry_run)
    total_migrated += rec_migrated
    print(f"{'rp_workspace_records':<20} → {'records':<12} {str(orm_rec_count):<12} {str(native_rec_count):<12} {str(rec_migrated):<12}")

    print("-" * 71)
    if dry_run:
        print(f"\nDRY RUN: {total_migrated} documents would be migrated.")
        print("Run without --dry-run to execute the migration.")
    else:
        ensure_indexes(db)
        print(f"\n✓ Migration complete! {total_migrated} documents migrated.")
        print("\nYou can now drop old ORM collections:")
        print("  db.rp_workspaces.drop()")
        print("  db.rp_users.drop()")
        print("  db.rp_workspace_roles.drop()")
        print("  db.rp_businesses.drop()")
        print("  db.rp_workspace_settings.drop()")
        print("  db.rp_workspace_records.drop()")
        print("  db.rp_sessions.drop()")
        print("  db.rp_password_reset_tokens.drop()")
        print("  db.rp_platform_admins.drop()")
        print("  db.rp_platform_sessions.drop()")

    client.close()


if __name__ == "__main__":
    main()

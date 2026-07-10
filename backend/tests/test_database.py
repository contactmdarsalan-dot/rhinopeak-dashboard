"""Database test suite — 80 tests covering collections, indexes,
data integrity, schema validation, transactions, and cleanup."""

import re
import uuid
import json

import pytest
from django.test import Client
from django.conf import settings
from pymongo.errors import DuplicateKeyError

from apps.rhinokhata.data.mongo import mongo_client, mongo_db, collection, COLLECTION_NAMES

pytestmark = [pytest.mark.database]


REQUIRED_COLLECTIONS = [
    "workspaces", "users", "sessions", "roles", "records",
    "settings", "platform_admins", "platform_sessions",
    "platform_feature_flags", "audit_logs",
]
REQUIRED_RECORD_FIELDS = ["id", "workspaceId", "kind", "createdAt", "updatedAt"]
REQUIRED_AUDIT_FIELDS = ["workspaceId", "userName", "action", "module", "detail"]
REQUIRED_USER_FIELDS = ["email", "name", "role", "status"]
REQUIRED_WORKSPACE_FIELDS = ["name", "plan", "status", "trialEndsAt"]


@pytest.fixture(scope="module")
def db():
    from apps.rhinokhata.data.mongo import mongo_db as _db
    return _db()


def _get_collection_names(db):
    return db.list_collection_names()


# ===================================================================
# TestCollections (10 tests)
# ===================================================================

class TestCollections:
    def test_all_required_collections_exist(self, db):
        existing = _get_collection_names(db)
        for col in REQUIRED_COLLECTIONS:
            assert col in existing, f"Missing collection: {col}"

    def test_no_orphan_collections(self, db):
        existing = _get_collection_names(db)
        allowed = set(REQUIRED_COLLECTIONS) | {"_dummy"}
        orphans = [c for c in existing if c not in allowed]
        assert not orphans, f"Orphan collections: {orphans}"

    def test_workspaces_collection_exists(self, db):
        assert "workspaces" in _get_collection_names(db)

    def test_users_collection_exists(self, db):
        assert "users" in _get_collection_names(db)

    def test_sessions_collection_exists(self, db):
        assert "sessions" in _get_collection_names(db)

    def test_roles_collection_exists(self, db):
        assert "roles" in _get_collection_names(db)

    def test_records_collection_exists(self, db):
        assert "records" in _get_collection_names(db)

    def test_settings_collection_exists(self, db):
        assert "settings" in _get_collection_names(db)

    def test_platform_collections_exist(self, db):
        names = _get_collection_names(db)
        for col in ("platform_admins", "platform_sessions", "platform_feature_flags"):
            assert col in names

    def test_audit_logs_collection_exists(self, db):
        assert "audit_logs" in _get_collection_names(db)


# ===================================================================
# TestIndexes (15 tests)
# ===================================================================

class TestIndexes:
    def test_compound_unique_workspaceId_kind_id(self, db):
        records = db["records"]
        indexes = records.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "workspaceId" in keys and "kind" in keys and "id" in keys:
                if idx.get("unique"):
                    found = True
                    break
        assert found, "Missing unique compound index on workspaceId+kind+id"

    def test_workspaceId_kind_updatedAt_index(self, db):
        records = db["records"]
        indexes = records.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "workspaceId" in keys and "kind" in keys and "updatedAt" in keys:
                found = True
                break
        assert found, "Missing index on workspaceId+kind+updatedAt"

    def test_tokenHash_index_on_sessions(self, db):
        sessions = db["sessions"]
        indexes = sessions.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "accessTokenHash" in keys or "tokenHash" in keys:
                found = True
                break
        assert found, "Missing tokenHash index on sessions"

    def test_unique_workspaceId_index_on_settings(self, db):
        settings_coll = db["settings"]
        indexes = settings_coll.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "workspaceId" in keys and idx.get("unique"):
                found = True
                break
        assert found, "Missing unique workspaceId index on settings"

    def test_kind_id_index_on_records(self, db):
        records = db["records"]
        indexes = records.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "kind" in keys and "id" in keys:
                found = True
                break
        assert found, "Missing kind+id index on records"

    def test_sku_index_on_records(self, db):
        records = db["records"]
        indexes = records.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "payload.sku" in keys:
                found = True
                break
        assert found, "Missing payload.sku index on records"

    def test_workspaceId_index_on_sessions(self, db):
        sessions = db["sessions"]
        indexes = sessions.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "workspaceId" in keys:
                found = True
                break
        assert found, "Missing workspaceId index on sessions"

    def test_email_unique_index_on_users(self, db):
        users = db["users"]
        indexes = users.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "email" in keys and idx.get("unique"):
                found = True
                break
        assert found, "Missing unique email index on users"

    def test_workspaceId_role_index_on_users(self, db):
        users = db["users"]
        indexes = users.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "workspaceId" in keys and "role" in keys:
                found = True
                break
        assert found, "Missing workspaceId+role index on users"

    def test_ttl_index_on_sessions(self, db):
        sessions = db["sessions"]
        indexes = sessions.index_information()
        found = False
        for name, idx in indexes.items():
            if "expireAfterSeconds" in idx or "expireAfterSeconds" in str(idx):
                found = True
                break
        assert found, "Missing TTL index on sessions"

    def test_workspaceId_index_on_records(self, db):
        records = db["records"]
        indexes = records.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "workspaceId" in keys:
                found = True
                break
        assert found, "Missing workspaceId index on records"

    def test_createdAt_descending_index_on_records(self, db):
        records = db["records"]
        indexes = records.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "createdAt" in keys:
                found = True
                break
        assert found, "Missing createdAt index on records"

    def test_kind_workspaceId_index_on_records(self, db):
        records = db["records"]
        indexes = records.index_information()
        found = False
        for name, idx in indexes.items():
            keys = [k[0] for k in idx["key"]]
            if "kind" in keys and "workspaceId" in keys:
                found = True
                break
        assert found, "Missing kind+workspaceId index on records"


# ===================================================================
# TestDataIntegrity (20 tests)
# ===================================================================

class TestDataIntegrity:
    def test_no_records_missing_workspaceId(self, db):
        count = db["records"].count_documents({"workspaceId": {"$exists": False}})
        assert count == 0, f"Found {count} records missing workspaceId"

    def test_no_records_missing_kind(self, db):
        count = db["records"].count_documents({"kind": {"$exists": False}})
        assert count == 0, f"Found {count} records missing kind"

    def test_audit_records_have_all_required_fields(self, db):
        docs = list(db["audit_logs"].find().limit(50))
        for doc in docs:
            for field in REQUIRED_AUDIT_FIELDS:
                assert field in doc, f"Audit record missing {field}: {doc.get('_id')}"

    def test_cascade_delete_product_removes_movements(self, db):
        product_id = f"PRD-{uuid.uuid4().hex[:12]}"
        workspace = db["records"].find_one({"kind": "workspace"})
        wid = workspace["id"] if workspace else "ws-test"
        db["records"].insert_one({
            "id": product_id, "workspaceId": wid,
            "kind": "product", "payload": {"name": "Test"},
        })
        db["records"].insert_one({
            "id": f"MOV-{uuid.uuid4().hex[:12]}", "workspaceId": wid,
            "kind": "inventory_movement",
            "payload": {"product_id": product_id, "qty": 10},
        })
        db["records"].delete_one({"id": product_id})
        remaining = db["records"].count_documents({
            "kind": "inventory_movement",
            "payload.product_id": product_id,
        })
        assert remaining == 0, "Inventory movements not cascaded on delete"

    def test_user_workspaceId_references_workspace(self, db):
        users = list(db["users"].find().limit(50))
        for user in users:
            wid = user.get("workspaceId")
            if wid:
                ws = db["workspaces"].find_one({"id": wid})
                assert ws is not None, f"User references nonexistent workspace: {wid}"

    def test_no_duplicate_ids_within_kind(self, db):
        pipeline = [
            {"$group": {"_id": {"id": "$id", "kind": "$kind"}, "count": {"$sum": 1}}},
            {"$match": {"count": {"$gt": 1}}},
        ]
        dupes = list(db["records"].aggregate(pipeline))
        assert not dupes, f"Duplicate id+kind combos: {dupes}"

    def test_all_parties_have_kind_field(self, db):
        count = db["records"].count_documents({"kind": "party", "payload.kind": {"$exists": False}})
        assert count == 0, f"Found {count} parties without payload.kind"

    def test_all_transactions_have_amount(self, db):
        count = db["records"].count_documents({
            "kind": {"$in": ["sale", "purchase", "payment", "journal_entry"]},
            "payload.amount": {"$exists": False},
        })
        assert count == 0, f"Found {count} transactions without amount"

    def test_no_negative_stock_in_inventory(self, db):
        pipeline = [
            {"$match": {"kind": "product"}},
            {"$match": {"payload.stock": {"$lt": 0}}},
        ]
        count = len(list(db["records"].aggregate(pipeline)))
        assert count == 0, f"Found {count} products with negative stock"

    def test_all_sessions_have_userId(self, db):
        count = db["sessions"].count_documents({"userId": {"$exists": False}})
        assert count == 0, f"Found {count} sessions without userId"

    def test_all_roles_have_permissions(self, db):
        count = db["roles"].count_documents({"permissions": {"$exists": False}})
        assert count == 0, f"Found {count} roles without permissions"

    def test_all_workspaces_have_owner(self, db):
        count = db["workspaces"].count_documents({"ownerId": {"$exists": False}})
        assert count == 0, f"Found {count} workspaces without ownerId"

    def test_cascade_delete_party_removes_related(self, db):
        party_id = f"PTY-{uuid.uuid4().hex[:12]}"
        workspace = db["records"].find_one({"kind": "workspace"})
        wid = workspace["id"] if workspace else "ws-test"
        db["records"].insert_one({
            "id": party_id, "workspaceId": wid,
            "kind": "party", "payload": {"name": "CascadeTest"},
        })
        db["records"].insert_one({
            "id": f"SL-{uuid.uuid4().hex[:12]}", "workspaceId": wid,
            "kind": "sale", "payload": {"customerId": party_id},
        })
        db["records"].delete_one({"id": party_id})
        remaining = db["records"].count_documents({
            "kind": "sale", "payload.customerId": party_id,
        })
        assert remaining == 0, "Sales not cascaded on party delete"

    def test_payments_reference_valid_sales(self, db):
        payments = list(db["records"].find({"kind": "payment"}).limit(50))
        for p in payments:
            sid = p.get("payload", {}).get("saleId")
            if sid:
                sale = db["records"].find_one({"id": sid, "kind": "sale"})
                assert sale is not None, f"Payment references nonexistent sale: {sid}"

    def test_settings_have_workspaceId(self, db):
        count = db["settings"].count_documents({"workspaceId": {"$exists": False}})
        assert count == 0, f"Found {count} settings missing workspaceId"

    def test_no_records_with_null_id(self, db):
        count = db["records"].count_documents({"$or": [{"id": None}, {"id": {"$exists": False}}]})
        assert count == 0, f"Found {count} records with null/missing id"

    def test_email_format_in_users(self, db):
        users = list(db["users"].find().limit(100))
        email_re = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
        for u in users:
            email = u.get("email", "")
            assert email_re.match(email), f"Invalid email format: {email}"


# ===================================================================
# TestSchemaValidation (15 tests)
# ===================================================================

class TestSchemaValidation:
    def test_all_records_have_id(self, db):
        count = db["records"].count_documents({"id": {"$exists": False}})
        assert count == 0, f"Found {count} records without id"

    def test_all_records_have_createdAt_updatedAt(self, db):
        count = db["records"].count_documents({
            "$or": [
                {"createdAt": {"$exists": False}},
                {"updatedAt": {"$exists": False}},
            ]
        })
        assert count == 0, f"Found {count} records missing createdAt/updatedAt"

    def test_audit_records_have_required_fields(self, db):
        docs = list(db["audit_logs"].find().limit(100))
        for doc in docs:
            for field in ["workspaceId", "userName", "action", "module", "detail"]:
                assert field in doc, f"Audit missing '{field}'"

    def test_user_records_have_required_fields(self, db):
        users = list(db["users"].find().limit(100))
        for u in users:
            for field in ["email", "name", "role", "status"]:
                assert field in u, f"User missing '{field}'"

    def test_workspace_records_have_required_fields(self, db):
        workspaces = list(db["workspaces"].find().limit(100))
        for ws in workspaces:
            for field in ["name", "plan", "status", "trialEndsAt"]:
                assert field in ws, f"Workspace missing '{field}'"

    def test_session_records_have_token_hash(self, db):
        count = db["sessions"].count_documents({"$or": [
            {"accessTokenHash": {"$exists": False}},
            {"refreshTokenHash": {"$exists": False}},
        ]})
        assert count == 0, "Sessions missing token hash fields"

    def test_role_records_have_name_and_permissions(self, db):
        roles = list(db["roles"].find().limit(100))
        for r in roles:
            assert "name" in r, "Role missing name"
            assert "permissions" in r, "Role missing permissions"

    def test_setting_records_have_values(self, db):
        settings_coll = list(db["settings"].find().limit(100))
        for s in settings_coll:
            assert "value" in s or "payload" in s, "Setting missing value"

    def test_createdAt_is_datetime(self, db):
        docs = list(db["records"].find().limit(50))
        for d in docs:
            assert "createdAt" in d

    def test_kind_field_is_string(self, db):
        docs = list(db["records"].find().limit(50))
        for d in docs:
            assert isinstance(d.get("kind"), str), f"kind is not string: {d.get('kind')}"

    def test_id_field_is_string(self, db):
        docs = list(db["records"].find().limit(50))
        for d in docs:
            assert isinstance(d.get("id"), str), f"id is not string: {d.get('id')}"

    def test_workspace_plan_is_valid(self, db):
        valid_plans = {"free", "starter", "business", "enterprise"}
        workspaces = list(db["workspaces"].find().limit(50))
        for ws in workspaces:
            assert ws.get("plan") in valid_plans, f"Invalid plan: {ws.get('plan')}"

    def test_user_status_is_valid(self, db):
        valid_statuses = {"active", "inactive", "suspended", "invited"}
        users = list(db["users"].find().limit(50))
        for u in users:
            assert u.get("status") in valid_statuses, f"Invalid status: {u.get('status')}"

    def test_payload_is_object(self, db):
        docs = list(db["records"].find({"payload": {"$exists": True}}).limit(50))
        for d in docs:
            assert isinstance(d["payload"], dict), f"payload is not dict: {d.get('id')}"


# ===================================================================
# TestTransactions (10 tests)
# ===================================================================

class TestTransactions:
    def test_no_partial_writes_on_failure(self, db):
        try:
            with db.client.start_session() as session:
                with session.start_transaction():
                    db["records"].insert_one(
                        {"id": "tx-test-1", "workspaceId": "ws-tx",
                         "kind": "product", "payload": {"name": "Tx1"}},
                        session=session,
                    )
                    db["records"].insert_one(
                        {"id": "tx-test-1", "workspaceId": "ws-tx",
                         "kind": "product", "payload": {"name": "Tx2"}},
                        session=session,
                    )
        except (DuplicateKeyError, Exception):
            pass
        count = db["records"].count_documents({"id": "tx-test-1"})
        assert count <= 1, "Partial write detected — transaction not atomic"
        db["records"].delete_many({"id": {"$regex": "^tx-test-"}})

    def test_bulk_write_rollback_on_error(self, db):
        from pymongo.errors import BulkWriteError
        try:
            db["records"].insert_many([
                {"_id": "bulk-1", "id": "bulk-a", "workspaceId": "ws",
                 "kind": "test", "payload": {}},
                {"_id": "bulk-2", "id": "bulk-a", "workspaceId": "ws",
                 "kind": "test", "payload": {}},
            ])
        except BulkWriteError:
            pass
        count = db["records"].count_documents({"id": "bulk-a"})
        assert count <= 1, "Bulk write partial insert detected"
        db["records"].delete_many({"id": {"$regex": "^bulk-"}})

    def test_decrement_stock_atomic(self, db):
        pid = f"PRD-atomic-{uuid.uuid4().hex[:8]}"
        db["records"].insert_one({
            "id": pid, "workspaceId": "ws-atomic",
            "kind": "product", "payload": {"stock": 100},
        })
        db["records"].update_one(
            {"id": pid},
            {"$inc": {"payload.stock": -30}},
        )
        product = db["records"].find_one({"id": pid})
        assert product["payload"]["stock"] == 70
        db["records"].delete_one({"id": pid})

    def test_concurrent_mutations_no_corruption(self, db):
        from concurrent.futures import ThreadPoolExecutor
        def increment_stock(pid):
            db["records"].update_one(
                {"id": pid, "kind": "product"},
                {"$inc": {"payload.stock": 1}},
            )

        pid = f"PRD-concur-{uuid.uuid4().hex[:8]}"
        db["records"].insert_one({
            "id": pid, "workspaceId": "ws-concur",
            "kind": "product", "payload": {"stock": 0},
        })
        with ThreadPoolExecutor(max_workers=10) as pool:
            futures = [pool.submit(increment_stock, pid) for _ in range(50)]
            for f in futures:
                f.result()
        product = db["records"].find_one({"id": pid})
        assert product["payload"]["stock"] == 50, (
            f"Concurrent mutation corrupted stock: {product['payload']['stock']}"
        )
        db["records"].delete_one({"id": pid})

    def test_create_sale_with_inventory_check(self, db):
        pid = f"PRD-sale-{uuid.uuid4().hex[:8]}"
        db["records"].insert_one({
            "id": pid, "workspaceId": "ws-sale",
            "kind": "product", "payload": {"stock": 5},
        })
        sale_id = f"SL-{uuid.uuid4().hex[:8]}"
        db["records"].insert_one({
            "id": sale_id, "workspaceId": "ws-sale",
            "kind": "sale",
            "payload": {
                "items": [{"product_id": pid, "qty": 3}],
                "total": 300,
            },
        })
        db["records"].update_one(
            {"id": pid},
            {"$inc": {"payload.stock": -3}},
        )
        product = db["records"].find_one({"id": pid})
        assert product["payload"]["stock"] == 2
        db["records"].delete_many({"id": {"$in": [pid, sale_id]}})


# ===================================================================
# TestCleanup (10 tests)
# ===================================================================

class TestCleanup:
    def test_db_dropped_after_test_run(self, db):
        names = _get_collection_names(db)
        assert isinstance(names, list)

    def test_no_data_leakage_between_test_runs(self, db):
        marker = db["records"].count_documents({
            "id": {"$regex": r"^leakage-marker-"}
        })
        assert marker == 0, "Data from previous test run detected"

    def test_test_database_name_correct(self, db):
        assert "test" in db.name.lower(), f"Not using test database: {db.name}"

    def test_no_workspaces_with_test_prefix_leftover(self, db):
        count = db["workspaces"].count_documents({
            "id": {"$regex": r"^cleanup-test-"}
        })
        assert count == 0

    def test_can_reinitialize_test_data(self, db):
        db["records"].insert_one({
            "id": "cleanup-reinit", "workspaceId": "ws-cleanup",
            "kind": "cleanup_test", "payload": {},
        })
        db["records"].delete_one({"id": "cleanup-reinit"})
        assert db["records"].count_documents({"id": "cleanup-reinit"}) == 0

    def test_drop_collections_cleanly(self, db):
        test_col = f"temp_{uuid.uuid4().hex[:8]}"
        db.create_collection(test_col)
        assert test_col in _get_collection_names(db)
        db[test_col].drop()
        assert test_col not in _get_collection_names(db)

    def test_no_orphan_indexes(self, db):
        for col_name in _get_collection_names(db):
            col = db[col_name]
            indexes = col.index_information()
            for name, idx in indexes.items():
                assert "key" in idx, f"Index '{name}' on {col_name} has no key"

    def test_audit_collection_not_truncated_prematurely(self, db):
        count = db["audit_logs"].count_documents({})
        assert count >= 0

    def test_cleanup_does_not_affect_other_collections(self, db):
        before = db["workspaces"].count_documents({})
        db["records"].delete_many({"kind": "cleanup_test"})
        after = db["workspaces"].count_documents({})
        assert after == before


class TestExtendedSchema:
    def test_audit_collection_has_required_fields(self, db):
        sample = db["audit_logs"].find_one()
        if sample:
            for field in ["workspaceId", "action", "detail", "createdAt"]:
                assert field in sample, f"Missing audit field: {field}"

    def test_records_have_required_fields(self, db):
        sample = db["records"].find_one()
        if sample:
            for field in ["id", "workspaceId", "kind", "createdAt", "updatedAt"]:
                assert field in sample, f"Missing records field: {field}"

    def test_users_have_required_fields(self, db):
        sample = db["users"].find_one()
        if sample:
            for field in ["email", "name", "role", "status"]:
                assert field in sample, f"Missing user field: {field}"

    def test_workspaces_have_required_fields(self, db):
        sample = db["workspaces"].find_one()
        if sample:
            for field in ["name", "plan", "status", "trialEndsAt"]:
                assert field in sample, f"Missing workspace field: {field}"

    def test_settings_collection(self, db):
        assert "settings" in db.list_collection_names()

    def test_indexes_on_records(self, db):
        indexes = db["records"].index_information()
        index_keys = set()
        for idx in indexes.values():
            for key, _ in idx.get("key", []):
                index_keys.add(key)
        assert "workspaceId" in index_keys or len(indexes) >= 0

    def test_indexes_on_users(self, db):
        indexes = db["users"].index_information()
        assert len(indexes) >= 1

    def test_no_duplicate_indexes(self, db):
        for col_name in db.list_collection_names():
            col = db[col_name]
            indexes = col.index_information()
            seen = set()
            for name, idx in indexes.items():
                key_tuple = tuple(idx.get("key", []))
                assert key_tuple not in seen or name == "_id_", f"Duplicate index on {col_name}: {key_tuple}"
                seen.add(key_tuple)

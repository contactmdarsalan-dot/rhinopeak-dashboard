from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timedelta, timezone as dt_timezone
from typing import Any

import pytest
from django.conf import settings
from django.test.utils import override_settings
from django.utils import timezone

from apps.rhinokhata.data.mongo import mongo_client as get_mongo_client, collection
from apps.rhinokhata.domain.security import generate_jwt_access_token
from apps.rhinokhata.services.feature_flag_service import ensure_platform_feature_flags


# ---------------------------------------------------------------------------
# Markers
# ---------------------------------------------------------------------------

def pytest_configure(config):
    config.addinivalue_line("markers", "smoke: Quick smoke tests")
    config.addinivalue_line("markers", "regression: Full regression suite")
    config.addinivalue_line("markers", "security: Security tests")
    config.addinivalue_line("markers", "performance: Performance benchmarks")
    config.addinivalue_line("markers", "accounting: Accounting cycle tests")
    config.addinivalue_line("markers", "inventory: Inventory tests")
    config.addinivalue_line("markers", "reports: Report validation tests")
    config.addinivalue_line("markers", "api: API contract tests")
    config.addinivalue_line("markers", "database: Database integrity tests")
    config.addinivalue_line("markers", "mobile: Mobile API tests")
    config.addinivalue_line("markers", "uat: End-to-end scenarios")
    config.addinivalue_line("markers", "browser: Cross-browser tests")
    config.addinivalue_line("markers", "parties: Party management tests")
    config.addinivalue_line("markers", "sales: Sales module tests")
    config.addinivalue_line("markers", "purchases: Purchase module tests")
    config.addinivalue_line("markers", "expenses: Expense module tests")
    config.addinivalue_line("markers", "users: User management tests")
    config.addinivalue_line("markers", "company: Workspace/company tests")


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture(scope="session")
def mongodb_session():
    client = get_mongo_client()
    client.admin.command("ping")
    yield client


@pytest.fixture
def mongodb_db(mongodb_session):
    db_name = os.environ.get("MONGO_DB_NAME") or f"test_rhinokhata_{uuid.uuid4().hex}"
    client = mongodb_session
    db = client[db_name]
    with override_settings(MONGO_DB_NAME=db_name):
        yield db
    # Cleanup: drop test DB after test
    try:
        client.drop_database(db_name)
    except Exception:
        pass


@pytest.fixture
def api_client():
    from django.test import Client
    client = Client()
    return client


@pytest.fixture
def platform_setup_token():
    return getattr(settings, "PLATFORM_SETUP_TOKEN", None) or "test-setup-token"


def _make_owner(api_client, suffix: str | None = None) -> dict[str, Any]:
    """Register and return owner tokens + workspace_id."""
    if suffix is None:
        suffix = uuid.uuid4().hex[:8]
    email = f"owner_{suffix}@rhinokhata.test"
    business_name = f"Test Org {suffix}"
    resp = api_client.post(
        "/api/auth/register",
        {
            "businessName": business_name,
            "name": "Test Owner",
            "email": email,
            "password": "QaPass12345!",
        },
        content_type="application/json",
        **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
    )
    data = resp.json()
    access_token = data["session"]["accessToken"]
    user_doc = collection("users").find_one({"email": email})
    workspace_id = user_doc["workspaceId"]
    return {
        "token": access_token,
        "workspace_id": workspace_id,
        "email": email,
    }


@pytest.fixture
def owner_context(api_client, mongodb_db):
    """Register an owner and return token + workspace_id."""
    return _make_owner(api_client)


@pytest.fixture
def make_owner(api_client, mongodb_db):
    """Factory fixture for creating multiple owners."""
    def _create(email_suffix: str | None = None):
        return _make_owner(api_client, email_suffix)
    return _create


@pytest.fixture
def platform_admin_context(api_client, mongodb_db, platform_setup_token):
    """Setup platform admin and return token."""
    suffix = uuid.uuid4().hex[:8]
    email = f"platform_admin_{suffix}@rhinokhata.test"
    resp = api_client.post(
        "/api/platform/auth/setup-owner",
        {
            "setupToken": platform_setup_token,
            "name": "Platform Admin",
            "email": email,
            "password": "QaPass12345!",
        },
        content_type="application/json",
        **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
    )
    data = resp.json()
    return {
        "token": data["session"]["accessToken"],
        "email": email,
    }


@pytest.fixture
def ensure_flags(platform_admin_context, api_client):
    """Ensure platform feature flags exist."""
    ensure_platform_feature_flags()
    return platform_admin_context


@pytest.fixture
def product_category(api_client, owner_context):
    """Create a product category and return its ID."""
    suffix = uuid.uuid4().hex[:8]
    resp = api_client.post(
        "/api/inventory/categories",
        {"name": f"Test Category {suffix}"},
        content_type="application/json",
        HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
        **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
    )
    data = resp.json()
    return data.get("category", data.get("categories", [None]))[0] if isinstance(data.get("categories"), list) else None


@pytest.fixture
def party_customer(api_client, owner_context):
    """Create a customer party and return its ID."""
    suffix = uuid.uuid4().hex[:8]
    resp = api_client.post(
        "/api/parties",
        {
            "id": f"PTY-{suffix}",
            "name": f"Test Customer {suffix}",
            "type": "Customer",
        },
        content_type="application/json",
        HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
        **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
    )
    return resp.json().get("party", {}).get("id")


@pytest.fixture
def product(api_client, owner_context):
    """Create a product and return its ID."""
    suffix = uuid.uuid4().hex[:8]
    resp = api_client.post(
        "/api/inventory",
        {
            "id": f"PRD-{suffix}",
            "name": f"Test Product {suffix}",
            "sku": f"SKU-{suffix}",
            "unit": "pcs",
            "stock": 100,
            "price": 500,
        },
        content_type="application/json",
        HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
        **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
    )
    return resp.json().get("product", {}).get("id")


def json_payload(resp):
    return json.loads(resp.content.decode("utf-8")) if resp.content else {}

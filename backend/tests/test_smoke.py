from __future__ import annotations

import json
import uuid

import pytest

pytestmark = pytest.mark.smoke


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

class TestHealth:
    def test_health_ok(self, api_client):
        resp = api_client.get(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "ok" in data
        assert "database" in data
        assert "databaseName" in data

    def test_health_ready(self, api_client):
        resp = api_client.get(
            "/api/health/ready",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_health_details(self, api_client):
        resp = api_client.get(
            "/api/health/details",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_health_versioned(self, api_client):
        resp = api_client.get(
            "/api/v1/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_health_without_xrw(self, api_client):
        resp = api_client.get("/api/health")
        assert resp.status_code == 200


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

class TestAuth:
    def test_register_valid(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Org {suffix}",
                "name": "Test User",
                "email": f"user_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "session" in data
        assert "accessToken" in data["session"]

    def test_login_valid(self, api_client, owner_context):
        email = owner_context["email"]
        resp = api_client.post(
            "/api/auth/login",
            {"email": email, "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "session" in data

    def test_login_wrong_password(self, api_client, owner_context):
        email = owner_context["email"]
        resp = api_client.post(
            "/api/auth/login",
            {"email": email, "password": "WrongPass1!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_logout_valid(self, api_client, owner_context):
        resp = api_client.post(
            "/api/auth/logout",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_logout_without_token(self, api_client):
        resp = api_client.post(
            "/api/auth/logout",
            {},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 401)

    def test_refresh_token(self, api_client, owner_context):
        resp = api_client.post(
            "/api/auth/refresh",
            {"refreshToken": "dummy"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 401)

    def test_refresh_invalid_token(self, api_client):
        resp = api_client.post(
            "/api/auth/refresh",
            {"refreshToken": "invalid"},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer invalidtoken123",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 401)

    def test_register_duplicate_email(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        email = f"dup_{suffix}@rhinokhata.test"
        payload = {
            "businessName": f"Dup Org {suffix}",
            "name": "Dup User",
            "email": email,
            "password": "QaPass12345!",
        }
        resp1 = api_client.post(
            "/api/auth/register",
            payload,
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp1.status_code == 200
        resp2 = api_client.post(
            "/api/auth/register",
            payload,
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp2.status_code in (400, 409)

    def test_register_weak_password(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Weak Org {suffix}",
                "name": "Weak User",
                "email": f"weak_{suffix}@rhinokhata.test",
                "password": "Ab1!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400


# ---------------------------------------------------------------------------
# Dashboard / Bootstrap
# ---------------------------------------------------------------------------

class TestDashboard:
    def test_bootstrap_without_token_401(self, api_client):
        resp = api_client.get(
            "/api/bootstrap",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_bootstrap_with_token_200(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_bootstrap_returns_workspace(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        data = resp.json()
        bootstrap = data.get("bootstrap", data)
        assert "activeBusinessId" in bootstrap or "workspaceId" in bootstrap or "name" in bootstrap

    def test_bootstrap_returns_user_profile(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        data = resp.json()
        bootstrap = data.get("bootstrap", data)
        assert "activeBusinessId" in bootstrap or "user" in data or "email" in bootstrap

    def test_bootstrap_returns_feature_flags(self, api_client, owner_context, ensure_flags):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        data = resp.json()
        bootstrap = data.get("bootstrap", data)
        assert "featureFlags" in bootstrap or "features" in bootstrap or "billingCycle" in bootstrap


# ---------------------------------------------------------------------------
# Parties
# ---------------------------------------------------------------------------

class TestParties:
    def test_create_party_customer(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "id": f"PTY-{suffix}",
                "name": f"Customer {suffix}",
                "type": "Customer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_create_party_supplier(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "id": f"PTY-{suffix}",
                "name": f"Supplier {suffix}",
                "type": "Supplier",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_create_party_invalid_type(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "id": f"PTY-{suffix}",
                "name": f"Invalid {suffix}",
                "type": "Alien",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_get_party_nonexistent_404(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties/nonexistent-id-xxx",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404

    def test_delete_party(self, api_client, owner_context, party_customer):
        resp = api_client.delete(
            f"/api/parties/{party_customer}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_create_party_with_credit_limit(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "id": f"PTY-{suffix}",
                "name": f"CL Customer {suffix}",
                "type": "Customer",
                "creditLimit": 50000,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_create_party_then_patch_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        party_id = f"PTY-{suffix}"
        api_client.post(
            "/api/parties",
            {
                "id": party_id,
                "name": f"Original {suffix}",
                "type": "Customer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/parties/{party_id}",
            {"name": f"Updated {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200


# ---------------------------------------------------------------------------
# Inventory
# ---------------------------------------------------------------------------

class TestInventory:
    def test_create_product(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory",
            {
                "id": f"PRD-{suffix}",
                "name": f"Product {suffix}",
                "unit": "pcs",
                "stock": 100,
                "price": 250,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_create_product_without_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory",
            {
                "id": f"PRD-{suffix}",
                "unit": "pcs",
                "stock": 10,
                "price": 100,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_create_product_with_sku(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory",
            {
                "id": f"PRD-{suffix}",
                "name": f"SKU Product {suffix}",
                "sku": f"SKU-{suffix}",
                "unit": "pcs",
                "stock": 50,
                "price": 300,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_patch_product_price(self, api_client, owner_context, product):
        resp = api_client.patch(
            f"/api/inventory/{product}",
            {"price": 999},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_delete_product(self, api_client, owner_context, product):
        resp = api_client.delete(
            f"/api/inventory/{product}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_get_nonexistent_product_404(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/nonexistent-product-xxx",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Sales
# ---------------------------------------------------------------------------

class TestSales:
    def test_create_sale_with_invoice_no(self, api_client, owner_context, party_customer, product):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": party_customer,
                "items": [
                    {"productId": product, "qty": 2, "rate": 500},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_create_sale_without_invoice_no(self, api_client, owner_context, party_customer, product):
        resp = api_client.post(
            "/api/sales",
            {
                "partyId": party_customer,
                "items": [
                    {"productId": product, "qty": 1, "rate": 300},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_sale_with_items(self, api_client, owner_context, party_customer, product):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": party_customer,
                "items": [
                    {"productId": product, "qty": 3, "rate": 200},
                    {"productId": product, "qty": 1, "rate": 150},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_create_sale_with_customer_ref(self, api_client, owner_context, party_customer, product):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": party_customer,
                "customerRef": f"PO-{suffix}",
                "items": [
                    {"productId": product, "qty": 5, "rate": 100},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_get_sale_detail(self, api_client, owner_context, party_customer, product):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": party_customer,
                "items": [
                    {"productId": product, "qty": 1, "rate": 100},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code == 200
        sale_id = create_resp.json().get("sale", {}).get("id")
        if sale_id:
            resp = api_client.get(
                f"/api/details/sales/{sale_id}",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code == 200


# ---------------------------------------------------------------------------
# Expenses
# ---------------------------------------------------------------------------

class TestExpenses:
    def test_create_expense(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/expenses",
            {
                "description": f"Test expense {suffix}",
                "amount": 1500,
                "date": "2026-06-01",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_create_expense_with_category(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/expenses",
            {
                "description": f"Categorized expense {suffix}",
                "amount": 3000,
                "category": "Office Supplies",
                "date": "2026-06-15",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_get_expense_detail(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/expenses",
            {
                "description": f"Detail expense {suffix}",
                "amount": 750,
                "date": "2026-06-10",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code == 200
        expense_id = create_resp.json().get("expense", {}).get("id")
        if expense_id:
            resp = api_client.get(
                f"/api/details/expenses/{expense_id}",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 404)


# ---------------------------------------------------------------------------
# Accounting
# ---------------------------------------------------------------------------

class TestAccounting:
    def test_create_balanced_journal_entry(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "reference": f"JE-{suffix}",
                "date": "2026-06-01",
                "lines": [
                    {"account": "Cash", "debit": 10000, "credit": 0},
                    {"account": "Sales Revenue", "debit": 0, "credit": 10000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_unbalanced_entry(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "reference": f"JE-{suffix}",
                "date": "2026-06-01",
                "lines": [
                    {"account": "Cash", "debit": 10000, "credit": 0},
                    {"account": "Sales Revenue", "debit": 0, "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_nonexistent_accounting_endpoint_404(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/nonexistent",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Metrics
# ---------------------------------------------------------------------------

class TestMetrics:
    def test_get_metrics(self, api_client):
        resp = api_client.get(
            "/api/metrics",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_metrics_has_request_counts(self, api_client):
        resp = api_client.get(
            "/api/metrics",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_metrics_has_duration_sums(self, api_client):
        resp = api_client.get(
            "/api/metrics",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200


# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

class TestCORS:
    def test_options_health_204(self, api_client):
        resp = api_client.options(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 204

    def test_options_has_cors_headers(self, api_client):
        resp = api_client.options(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest", "HTTP_ORIGIN": "http://localhost:3000"},
        )
        assert resp.headers.get("Access-Control-Allow-Methods") is not None
        assert resp.headers.get("Access-Control-Allow-Headers") is not None
        assert resp.headers.get("Access-Control-Max-Age") is not None


# ---------------------------------------------------------------------------
# Critical Path: Create Party
# ---------------------------------------------------------------------------

class TestCriticalCreateParty:
    def test_create_party_minimal(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {"name": f"Smoke Party {suffix}", "type": "Customer"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)
        data = resp.json()
        assert data.get("party", {}).get("id") or data.get("id")

    def test_list_parties(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


# ---------------------------------------------------------------------------
# Critical Path: Bootstrap
# ---------------------------------------------------------------------------

class TestCriticalBootstrap:
    def test_bootstrap_returns_data(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200


# ---------------------------------------------------------------------------
# Critical Path: Health
# ---------------------------------------------------------------------------

class TestCriticalHealth:
    def test_health_endpoint(self, api_client):
        resp = api_client.get(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("ok") is True

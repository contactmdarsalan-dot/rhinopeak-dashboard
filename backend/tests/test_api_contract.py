from __future__ import annotations

import json
import uuid

import pytest

pytestmark = [pytest.mark.api, pytest.mark.regression]


class TestHealthEndpoints:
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
        data = resp.json()
        assert isinstance(data, dict)

    def test_health_details(self, api_client):
        resp = api_client.get(
            "/api/health/details",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, dict)

    def test_health_versioned(self, api_client):
        resp = api_client.get(
            "/api/v1/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_health_without_xrw(self, api_client):
        resp = api_client.get("/api/health")
        assert resp.status_code == 200


class TestErrorHandling:
    def test_nonexistent_route_404(self, api_client):
        resp = api_client.get(
            "/api/nonexistent-route-xyz",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404

    def test_method_not_allowed(self, api_client):
        resp = api_client.post(
            "/api/health",
            {},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 405)

    def test_invalid_json_body(self, api_client, owner_context):
        resp = api_client.generic(
            "POST",
            "/api/auth/register",
            "not-json-at-all{{{",
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 500)


class TestPagination:
    def test_list_with_pagination(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_default_pagination(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_invalid_page(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties?page=-1",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_list_oversized_pagesize(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties?pageSize=9999",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)


class TestResponseHeaders:
    def test_content_type_json(self, api_client):
        resp = api_client.get(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        ctype = resp.headers.get("Content-Type", "")
        assert "application/json" in ctype


class TestCorsHeaders:
    def test_cors_origin_header(self, api_client):
        resp = api_client.get(
            "/api/health",
            HTTP_ORIGIN="https://app.rhinokhata.com",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        assert resp.headers.get("Access-Control-Allow-Methods") is not None


class TestRateLimiting:
    def test_general_rate_limit(self, api_client, owner_context):
        responses = []
        for _ in range(5):
            resp = api_client.get(
                "/api/parties",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            responses.append(resp.status_code)
        assert all(s == 200 for s in responses)

    def test_rate_limit_auth_endpoint(self, api_client, owner_context):
        email = owner_context["email"]
        responses = []
        for _ in range(12):
            resp = api_client.post(
                "/api/auth/login",
                {"email": email, "password": "WrongPass1!"},
                content_type="application/json",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            responses.append(resp.status_code)
        assert all(s == 401 for s in responses)


class TestApiContractAuth:
    def test_login_valid_returns_tokens(self, api_client, owner_context):
        email = owner_context["email"]
        resp = api_client.post(
            "/api/auth/login",
            {"email": email, "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        session = data.get("session", {})
        assert session.get("accessToken")
        assert session.get("refreshToken")

    def test_login_wrong_password_401(self, api_client, owner_context):
        email = owner_context["email"]
        resp = api_client.post(
            "/api/auth/login",
            {"email": email, "password": "WrongPass1!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401
        data = resp.json()
        error = data.get("error", data.get("detail", ""))
        assert isinstance(error, str)

    def test_login_nonexistent_401(self, api_client):
        resp = api_client.post(
            "/api/auth/login",
            {"email": "nobody@void.test", "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_register_with_valid_fields(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Contract Test {suffix}",
                "name": "Contract User",
                "email": f"contract_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("session", {}).get("accessToken")
        assert data.get("user", {}).get("id", "").startswith("usr-")

    def test_register_duplicate_409(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        email = f"dup_contract_{suffix}@rhinokhata.test"
        api_client.post(
            "/api/auth/register",
            {
                "businessName": f"First {suffix}",
                "name": "First",
                "email": email,
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Second {suffix}",
                "name": "Second",
                "email": email,
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 409)


class TestApiCrudEndpoints:
    def test_parties_endpoint(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.get(
            "/api/parties",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_inventory_endpoint(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_sales_endpoint(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_purchases_endpoint(self, api_client, owner_context):
        resp = api_client.get(
            "/api/purchases",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_expenses_endpoint(self, api_client, owner_context):
        resp = api_client.get(
            "/api/expenses",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_users_endpoint(self, api_client, owner_context):
        resp = api_client.get(
            "/api/users",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_roles_endpoint(self, api_client, owner_context):
        resp = api_client.get(
            "/api/roles",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_unauthorized_access_401(self, api_client):
        resp = api_client.get(
            "/api/parties",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_wrong_method_returns_405(self, api_client, owner_context):
        resp = api_client.put(
            "/api/parties",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 405)

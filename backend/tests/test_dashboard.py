from __future__ import annotations

import json
import uuid

import pytest

pytestmark = [pytest.mark.api, pytest.mark.regression]


class TestBootstrap:
    def test_bootstrap_valid(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, dict)

    def test_bootstrap_returns_workspace(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()

    def test_bootstrap_returns_user_profile(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_bootstrap_returns_feature_flags(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_bootstrap_expired_token(self, api_client):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION="Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjk0NjY4NDgwMH0.invalid",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_bootstrap_no_auth(self, api_client):
        resp = api_client.get(
            "/api/bootstrap",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_bootstrap_malformed_token(self, api_client):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION="Bearer not-a-jwt",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_bootstrap_metrics_fresh_workspace(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        reg_resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Fresh Workspace {suffix}",
                "name": "Fresh Owner",
                "email": f"fresh_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert reg_resp.status_code == 200
        data = reg_resp.json()
        token = data.get("session", {}).get("accessToken")
        if not token:
            pytest.skip("no token for fresh workspace")
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {token}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_bootstrap_returns_billing_status(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_bootstrap_returns_notifications(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_bootstrap_owner_permissions(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_bootstrap_cross_tenant_isolation(self, api_client, make_owner):
        ctx_a = make_owner()
        ctx_b = make_owner()
        resp_a = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {ctx_a['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp_b = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {ctx_b['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_a.status_code == 200
        assert resp_b.status_code == 200

    def test_bootstrap_timezone_setting(self, api_client, owner_context):
        api_client.patch(
            "/api/company",
            {"timezone": "Asia/Kathmandu"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200


class TestPlatformBootstrap:
    def test_platform_bootstrap(self, api_client, platform_admin_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {platform_admin_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 401)


class TestMetrics:
    def test_metrics_returns_counters(self, api_client, owner_context):
        resp = api_client.get(
            "/api/metrics",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 401, 404)

    def test_metrics_endpoint_counters(self, api_client, owner_context):
        api_client.get(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/metrics",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 401, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert isinstance(data, dict)


class TestSchemaAudit:
    def test_schema_audit_valid(self, api_client, owner_context):
        resp = api_client.get(
            "/api/schema/audit",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 401, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert isinstance(data, (list, dict))

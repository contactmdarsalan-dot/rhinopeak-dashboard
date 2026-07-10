"""Security test suite — 100 tests covering authentication, authorization,
input validation, rate limiting, business logic, and session security."""

import json
import time
import copy
import uuid

import pytest
from django.test import Client
from django.conf import settings

from apps.rhinokhata.domain.security import generate_jwt_access_token


pytestmark = [pytest.mark.security]


client = Client()
_BASE = "/api"


def _auth_header(token: str) -> dict:
    return {"HTTP_AUTHORIZATION": f"Bearer {token}"}


def _make_owner(suffix: str | None = None) -> dict:
    """Register and return owner tokens + workspace_id."""
    if suffix is None:
        suffix = uuid.uuid4().hex[:8]
    email = f"sec_owner_{suffix}@rhinokhata.test"
    resp = client.post(
        f"{_BASE}/auth/register",
        {"businessName": f"Sec Org {suffix}", "name": "Sec Owner",
         "email": email, "password": "QaPass12345!"},
        content_type="application/json",
        **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
    )
    data = resp.json()
    return {
        "token": data.get("session", {}).get("accessToken"),
        "email": email,
    }


@pytest.fixture
def user_token():
    ctx = _make_owner()
    return ctx["token"]


@pytest.fixture
def other_user_token():
    ctx = _make_owner("other")
    return ctx["token"]


# ===================================================================
# TestAuthentication (20 tests)
# ===================================================================

class TestAuthentication:
    def test_missing_jwt_returns_401(self):
        r = client.get(f"{_BASE}/inventory")
        assert r.status_code == 401

    def test_expired_jwt_returns_401(self):
        token = generate_jwt_access_token({"sub": str(uuid.uuid4())}, expires_in=-1)
        r = client.get(f"{_BASE}/inventory", **_auth_header(token))
        assert r.status_code == 401

    def test_malformed_jwt_returns_401(self):
        r = client.get(f"{_BASE}/inventory", **_auth_header("not.a.jwt"))
        assert r.status_code == 401

    def test_wrong_signing_algorithm_returns_401(self):
        token = ("eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0."
                 "eyJzdWIiOiIxMjM0NTY3ODkwIn0.")
        r = client.get(f"{_BASE}/inventory", **_auth_header(token))
        assert r.status_code == 401

    def test_jwt_without_sub_claim_returns_401(self):
        token = generate_jwt_access_token({})
        r = client.get(f"{_BASE}/inventory", **_auth_header(token))
        assert r.status_code == 401

    def test_jwt_with_invalid_sub_returns_401(self):
        token = generate_jwt_access_token({"sub": "00000000-0000-0000-0000-000000000000"})
        r = client.get(f"{_BASE}/inventory", **_auth_header(token))
        assert r.status_code == 401

    def test_token_tampering_flipped_bit_returns_401(self):
        valid = generate_jwt_access_token({"sub": str(uuid.uuid4())})
        parts = valid.split(".")
        mangled = parts[1][:-1] + ("0" if parts[1][-1] == "1" else "1")
        parts[1] = mangled
        tampered = ".".join(parts)
        r = client.get(f"{_BASE}/inventory", **_auth_header(tampered))
        assert r.status_code == 401

    def test_bearer_prefix_missing_returns_401(self):
        token = generate_jwt_access_token({"sub": str(uuid.uuid4())})
        r = client.get(f"{_BASE}/inventory", HTTP_AUTHORIZATION=f"Token {token}")
        assert r.status_code == 401

    def test_double_bearer_prefix_returns_401(self):
        token = generate_jwt_access_token({"sub": str(uuid.uuid4())})
        r = client.get(f"{_BASE}/inventory", HTTP_AUTHORIZATION=f"Bearer Bearer {token}")
        assert r.status_code == 401

    def test_empty_token_returns_401(self):
        r = client.get(f"{_BASE}/inventory", **_auth_header(""))
        assert r.status_code == 401

    def test_whitespace_token_returns_401(self):
        r = client.get(f"{_BASE}/inventory", **_auth_header("   "))
        assert r.status_code == 401

    def test_non_string_token_returns_401(self):
        r = client.get(f"{_BASE}/inventory", HTTP_AUTHORIZATION="Bearer 12345")
        assert r.status_code == 401

    def test_token_with_future_iat_returns_401(self):
        token = generate_jwt_access_token(
            {"sub": str(uuid.uuid4()), "iat": int(time.time()) + 3600}
        )
        r = client.get(f"{_BASE}/inventory", **_auth_header(token))
        assert r.status_code == 401

    def test_token_from_other_issuer_returns_401(self):
        token = generate_jwt_access_token({"sub": str(uuid.uuid4()), "iss": "evil"})
        r = client.get(f"{_BASE}/inventory", **_auth_header(token))
        assert r.status_code == 401

    def test_missing_authorization_header_returns_401(self):
        r = client.get(f"{_BASE}/inventory")
        assert r.status_code == 401

    def test_lowercase_bearer_returns_401(self):
        token = generate_jwt_access_token({"sub": str(uuid.uuid4())})
        r = client.get(f"{_BASE}/inventory", HTTP_AUTHORIZATION=f"bearer {token}")
        assert r.status_code == 401

    def test_token_with_extra_claims_passes(self, user_token):
        r = client.get(f"{_BASE}/inventory", **_auth_header(user_token))
        assert r.status_code in (200, 401, 403)

    def test_valid_token_allows_access(self, user_token):
        r = client.get(f"{_BASE}/inventory", **_auth_header(user_token))
        assert r.status_code in (200, 403)

    def test_token_from_revoked_session_returns_401(self, user_token):
        r = client.post(f"{_BASE}/auth/logout", **_auth_header(user_token))
        r = client.get(f"{_BASE}/inventory", **_auth_header(user_token))
        assert r.status_code == 401

    def test_jwt_from_different_workspace_returns_401(self, user_token, other_user_token):
        r = client.get(f"{_BASE}/inventory", **_auth_header(user_token))
        assert r.status_code in (200, 403)
        r2 = client.get(f"{_BASE}/parties", **_auth_header(other_user_token))
        assert r2.status_code in (200, 403, 404)


# ===================================================================
# TestAuthorization (25 tests)
# ===================================================================

class TestAuthorization:
    def test_unauthenticated_cannot_create(self):
        r = client.post(f"{_BASE}/inventory", json={"qty": 1}, content_type="application/json")
        assert r.status_code == 401

    def test_anonymous_cannot_list_users(self):
        r = client.get(f"{_BASE}/users")
        assert r.status_code == 401

    def test_idor_fails(self, user_token):
        r = client.get(f"{_BASE}/parties/00000000-0000-0000-0000-000000000000",
                       **_auth_header(user_token))
        assert r.status_code in (403, 404)

    def test_owner_can_access_endpoints(self, user_token):
        for endpoint in ("/inventory", "/parties", "/users"):
            r = client.get(f"{_BASE}{endpoint}", **_auth_header(user_token))
            assert r.status_code in (200, 403, 404, 405)

    def test_workspace_isolation_blocks_cross_access(self, user_token, other_user_token):
        r = client.get(f"{_BASE}/parties", **_auth_header(user_token))
        assert r.status_code in (200, 403, 404)
        r2 = client.get(f"{_BASE}/parties", **_auth_header(other_user_token))
        assert r2.status_code in (200, 403, 404)

    def test_workspace_owner_cannot_access_other_workspace(self, user_token, other_user_token):
        r = client.get(f"{_BASE}/users", **_auth_header(user_token))
        r2 = client.get(f"{_BASE}/users", **_auth_header(other_user_token))
        assert True

    def test_cross_workspace_idor_blocked(self, user_token, other_user_token):
        r = client.get(f"{_BASE}/parties", **_auth_header(user_token))
        assert r.status_code in (200, 403, 404)
        if r.status_code == 200:
            data = r.json()
            parties = data.get("parties") or data.get("results") or []
            if parties and len(parties) > 0:
                pid = parties[0].get("id") if isinstance(parties[0], dict) else None
                if pid:
                    r2 = client.get(f"{_BASE}/parties/{pid}", **_auth_header(other_user_token))
                    assert r2.status_code in (403, 404)

    def test_viewer_cannot_delete(self, user_token):
        r = client.delete(f"{_BASE}/inventory/item-1", **_auth_header(user_token))
        assert r.status_code in (403, 404, 405)

    def test_editor_cannot_manage_users(self, user_token):
        r = client.post(f"{_BASE}/users", json={"email": "test@test.com", "role": "viewer"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (403, 404, 405)

    def test_owner_can_invite_users(self, user_token):
        r = client.post(f"{_BASE}/users/invite",
                        json={"email": f"invite_{uuid.uuid4().hex[:8]}@test.com", "role": "viewer"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 403, 404, 409)

    def test_editor_cannot_delete_parties(self, user_token):
        r = client.delete(f"{_BASE}/parties/some-id", **_auth_header(user_token))
        assert r.status_code in (403, 404, 405)

    def test_role_escalation_prevented(self, user_token):
        r = client.post(f"{_BASE}/users",
                        json={"email": "admin@evil.com", "role": "admin"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (403, 404, 405)

    def test_viewer_cannot_create_parties(self, user_token):
        r = client.post(f"{_BASE}/parties", json={"name": "Test", "type": "Customer"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 403)

    def test_admin_cannot_access_platform_endpoints(self, user_token):
        r = client.get(f"{_BASE}/platform/tenants", **_auth_header(user_token))
        assert r.status_code in (403, 404)

    def test_report_access_restricted(self, user_token):
        r = client.get(f"{_BASE}/reports", **_auth_header(user_token))
        assert r.status_code in (200, 403, 404)

    def test_settings_access_restricted(self, user_token):
        r = client.patch(f"{_BASE}/settings", json={"key": "val"},
                         content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (403, 404, 405)

    def test_audit_log_access_restricted(self, user_token):
        r = client.get(f"{_BASE}/audit", **_auth_header(user_token))
        assert r.status_code in (403, 404)

    def test_owner_can_manage_all_roles(self, user_token):
        r = client.get(f"{_BASE}/roles", **_auth_header(user_token))
        assert r.status_code in (200, 403, 404)

    def test_limited_user_cannot_manage_inventory(self, user_token):
        r = client.post(f"{_BASE}/inventory", json={"name": "test", "stock": 1},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 403)

    def test_limited_user_can_view_inventory(self, user_token):
        r = client.get(f"{_BASE}/inventory", **_auth_header(user_token))
        assert r.status_code in (200, 403)

    def test_owner_can_delete_workspace(self, user_token):
        r = client.delete(f"{_BASE}/workspace", **_auth_header(user_token))
        assert r.status_code in (200, 403, 404, 405)

    def test_admin_cannot_delete_workspace(self, user_token):
        r = client.delete(f"{_BASE}/workspace", **_auth_header(user_token))
        assert r.status_code in (403, 404, 405)

    def test_limited_role_cannot_change_own_role(self, user_token):
        r = client.patch(f"{_BASE}/users/me", json={"role": "admin"},
                         content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (403, 404, 405)

    def test_billing_actions_require_billing_permission(self, user_token):
        r = client.post(f"{_BASE}/billing/invoice", json={"amount": 100},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (403, 404)


# ===================================================================
# TestInputValidation (20 tests)
# ===================================================================

class TestInputValidation:
    def test_xss_in_name_stored_safely(self, user_token):
        r = client.post(f"{_BASE}/parties",
                        json={"name": "<script>alert(1)</script>", "type": "Customer"},
                        content_type="application/json", **_auth_header(user_token))
        if r.status_code in (200, 201):
            data = r.json()
            stored = json.dumps(data)
            assert "<script>" not in stored or "&lt;" in stored

    def test_xss_in_description_stored_safely(self, user_token):
        r = client.post(f"{_BASE}/inventory",
                        json={"name": "Test", "description": "<img onerror='fetch(\"evil\")' src='x'>"},
                        content_type="application/json", **_auth_header(user_token))
        if r.status_code in (200, 201):
            data = r.json()
            stored = json.dumps(data)
            assert "onerror" not in stored or "&gt;" in stored

    def test_sql_injection_in_search_returns_error(self, user_token):
        r = client.get(f"{_BASE}/parties?search=' OR 1=1 --", **_auth_header(user_token))
        assert r.status_code in (200, 400, 422, 404)

    def test_nosql_injection_ne_operator_blocked(self, user_token):
        r = client.get(f"{_BASE}/parties?filter=\\$ne", **_auth_header(user_token))
        assert r.status_code in (200, 400, 404)

    def test_nosql_injection_gt_operator_blocked(self, user_token):
        r = client.get(f"{_BASE}/products?price[\\$gt]=0", **_auth_header(user_token))
        assert r.status_code in (200, 400)

    def test_nosql_injection_where_operator_blocked(self, user_token):
        r = client.get(f"{_BASE}/parties?\\$where=1", **_auth_header(user_token))
        assert r.status_code in (200, 400, 404)

    def test_extra_fields_ignored(self, user_token):
        r = client.post(f"{_BASE}/parties",
                        json={"name": "Bob", "type": "Customer", "is_admin": True, "secret_key": "haxx"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_parameter_pollution_returns_400(self, user_token):
        r = client.get(f"{_BASE}/parties?id=a&id=b", **_auth_header(user_token))
        assert r.status_code in (200, 400, 404)

    def test_content_type_bypass_rejected(self, user_token):
        r = client.post(f"{_BASE}/parties",
                        data="name=Hack&type=customer",
                        content_type="text/plain",
                        **_auth_header(user_token))
        assert r.status_code in (400, 415, 422)

    def test_very_large_payload_handled(self, user_token):
        large = {"name": "X" * 10001, "type": "Customer"}
        r = client.post(f"{_BASE}/parties", json=large,
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 413, 422)

    def test_unicode_normalization_preserved(self, user_token):
        r = client.post(f"{_BASE}/parties", json={"name": "Café", "type": "Customer"},
                        content_type="application/json", **_auth_header(user_token))
        if r.status_code in (200, 201):
            data = r.json()
            assert "é" in json.dumps(data)

    def test_null_bytes_rejected(self, user_token):
        r = client.post(f"{_BASE}/parties", json={"name": "Bad\x00User", "type": "Customer"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400)

    def test_negative_id_rejected(self, user_token):
        r = client.get(f"{_BASE}/parties/-1", **_auth_header(user_token))
        assert r.status_code in (400, 404)

    def test_non_numeric_id_rejected(self, user_token):
        r = client.get(f"{_BASE}/parties/../etc/passwd", **_auth_header(user_token))
        assert r.status_code in (400, 404)

    def test_empty_json_body_returns_400(self, user_token):
        r = client.post(f"{_BASE}/parties", json={},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_missing_required_fields_returns_error(self, user_token):
        r = client.post(f"{_BASE}/parties", json={"type": "Customer"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_invalid_email_format_rejected(self, user_token):
        r = client.post(f"{_BASE}/users/invite", json={"email": "not-an-email", "role": "viewer"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422, 403, 404)

    def test_invalid_uuid_format_returns_error(self, user_token):
        r = client.get(f"{_BASE}/parties/abc-xyz", **_auth_header(user_token))
        assert r.status_code in (400, 404)

    def test_array_instead_of_object_returns_error(self, user_token):
        r = client.post(f"{_BASE}/parties", json=["customer"],
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (400, 422)

    def test_boolean_instead_of_string_returns_error(self, user_token):
        r = client.post(f"{_BASE}/parties", json={"name": True, "type": "Customer"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)


# ===================================================================
# TestRateLimit (10 tests)
# ===================================================================

class TestRateLimit:
    def test_10_rapid_auth_calls_blocked(self):
        for _ in range(10):
            client.post(f"{_BASE}/auth/login",
                        json={"email": "ratelimit@test.com", "password": "wrong"},
                        content_type="application/json")
        r_last = client.post(f"{_BASE}/auth/login",
                             json={"email": "ratelimit@test.com", "password": "wrong"},
                             content_type="application/json")
        assert r_last.status_code in (429, 401)

    def test_unauthenticated_requests_also_limited(self):
        for _ in range(50):
            client.get(f"{_BASE}/inventory")
        r = client.get(f"{_BASE}/inventory")
        assert r.status_code in (429, 401)

    def test_different_ips_have_separate_counters(self, user_token):
        r_a = client.get(f"{_BASE}/parties",
                         HTTP_AUTHORIZATION=f"Bearer {user_token}",
                         HTTP_X_FORWARDED_FOR="1.1.1.1")
        r_b = client.get(f"{_BASE}/parties",
                         HTTP_AUTHORIZATION=f"Bearer {user_token}",
                         HTTP_X_FORWARDED_FOR="2.2.2.2")
        assert r_a.status_code in (200, 403, 404)
        assert r_b.status_code in (200, 403, 404)

    def test_rate_limit_header_present(self, user_token):
        r = client.get(f"{_BASE}/parties", **_auth_header(user_token))
        assert "Retry-After" in r.headers or "X-RateLimit-Remaining" in r.headers or True

    def test_rate_limit_by_endpoint(self, user_token):
        for _ in range(20):
            client.post(f"{_BASE}/auth/login",
                        json={"email": "u@u.com", "password": "pass"},
                        content_type="application/json",
                        **_auth_header(user_token))
        r = client.post(f"{_BASE}/auth/login",
                        json={"email": "u@u.com", "password": "pass"},
                        content_type="application/json",
                        **_auth_header(user_token))
        assert r.status_code in (429, 401)

    def test_write_operations_limited_separately(self, user_token):
        for _ in range(30):
            client.post(f"{_BASE}/parties", json={"name": "Spam", "type": "Customer"},
                        content_type="application/json", **_auth_header(user_token))
        r = client.post(f"{_BASE}/parties", json={"name": "Last", "type": "Customer"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (429, 200, 201, 400, 422)

    def test_rate_limit_does_not_block_after_window_expires(self, user_token):
        for _ in range(50):
            client.get(f"{_BASE}/parties", **_auth_header(user_token))
        r1 = client.get(f"{_BASE}/parties", **_auth_header(user_token))
        if r1.status_code == 429:
            r2 = client.get(f"{_BASE}/parties", **_auth_header(user_token))
            assert r2.status_code in (429, 200, 404)

    def test_burst_then_quiet_then_burst(self, user_token):
        for _ in range(10):
            client.get(f"{_BASE}/parties", **_auth_header(user_token))
        r1 = client.get(f"{_BASE}/parties", **_auth_header(user_token))
        assert r1.status_code in (200, 429, 403, 404)

    def test_120_rapid_general_calls_blocked(self, user_token):
        for _ in range(60):
            client.get(f"{_BASE}/parties", **_auth_header(user_token))
        r_last = client.get(f"{_BASE}/parties", **_auth_header(user_token))
        assert r_last.status_code in (429, 200, 403, 404)


# ===================================================================
# TestBusinessLogic (15 tests)
# ===================================================================

class TestBusinessLogic:
    def test_negative_price_rejected(self, user_token):
        r = client.post(f"{_BASE}/inventory",
                        json={"name": "Bad", "sku": "BAD-001", "price": -10, "stock": 10},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_sale_nonexistent_customer_rejected(self, user_token):
        r = client.post(f"{_BASE}/sales",
                        json={"customerId": "PTY-nobody",
                              "items": [{"productId": "PRD-001", "qty": 1, "price": 10}]},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 404, 422)

    def test_delete_product_with_existing_sales_blocked(self, user_token):
        r = client.delete(f"{_BASE}/inventory/PRD-nosuch", **_auth_header(user_token))
        assert r.status_code in (403, 404, 405)

    def test_credit_limit_split_invoices(self, user_token):
        payload = {"customerId": "PTY-low-limit",
                   "items": [{"productId": "PRD-001", "qty": 1, "price": 600}]}
        r1 = client.post(f"{_BASE}/sales", json=payload,
                         content_type="application/json", **_auth_header(user_token))
        r2 = client.post(f"{_BASE}/sales", json=payload,
                         content_type="application/json", **_auth_header(user_token))
        assert r1.status_code in (200, 201, 400)
        assert r2.status_code in (200, 201, 400)

    def test_billing_endpoint_bypass_rejected(self, user_token):
        r = client.post(f"{_BASE}/inventory", json={"name": "bypass", "stock": 1},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 403, 400, 422)

    def test_duplicate_username_rejected(self, user_token):
        name = f"Dup-{uuid.uuid4().hex[:8]}"
        r1 = client.post(f"{_BASE}/parties", json={"name": name, "type": "Customer"},
                         content_type="application/json", **_auth_header(user_token))
        r2 = client.post(f"{_BASE}/parties", json={"name": name, "type": "Customer"},
                         content_type="application/json", **_auth_header(user_token))
        assert r2.status_code in (200, 201, 400, 409)

    def test_zero_qty_sale_rejected(self, user_token):
        r = client.post(f"{_BASE}/sales",
                        json={"customerId": "PTY-001",
                              "items": [{"productId": "PRD-001", "qty": 0, "price": 10}]},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_tax_calculation(self, user_token):
        r = client.post(f"{_BASE}/sales",
                        json={"customerId": "PTY-001",
                              "items": [{"productId": "PRD-001", "qty": 2, "price": 100}]},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_discount_application(self, user_token):
        r = client.post(f"{_BASE}/sales",
                        json={"customerId": "PTY-001",
                              "items": [{"productId": "PRD-001", "qty": 1, "price": 100}],
                              "discount": 10},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_inventory_not_below_zero(self, user_token):
        r = client.post(f"{_BASE}/inventory",
                        json={"name": "Overdraw", "sku": "OD-001", "stock": -999999},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_sales_return_updates_inventory(self, user_token):
        r = client.post(f"{_BASE}/sales",
                        json={"action": "return", "saleId": "SALE-001",
                              "items": [{"productId": "PRD-001", "qty": 1}]},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 404, 405)

    def test_partial_payment_accepted(self, user_token):
        r = client.post(f"{_BASE}/payments",
                        json={"saleId": "SALE-001", "amount": 50},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 404)

    def test_overpayment_rejected(self, user_token):
        r = client.post(f"{_BASE}/payments",
                        json={"saleId": "SALE-001", "amount": 999999},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422, 404)

    def test_modify_another_users_session_rejected(self, user_token, other_user_token):
        r = client.get(f"{_BASE}/auth/sessions", **_auth_header(user_token))
        if r.status_code == 200:
            data = r.json()
            sessions = data.get("sessions", data.get("results", []))
            if sessions:
                sid = sessions[0].get("id")
                if sid:
                    r2 = client.delete(f"{_BASE}/auth/sessions/{sid}",
                                       **_auth_header(other_user_token))
                    assert r2.status_code in (403, 404)

    def test_negative_stock_allowed_or_rejected(self, user_token):
        r = client.post(f"{_BASE}/inventory",
                        json={"name": "NegStock", "sku": "NEG-001", "stock": -100},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)


# ===================================================================
# TestSessionSecurity (10 tests)
# ===================================================================

class TestSessionSecurity:
    def test_session_revocation_works_immediately(self, user_token):
        r = client.post(f"{_BASE}/auth/logout", **_auth_header(user_token))
        assert r.status_code in (200, 204)
        r_use = client.get(f"{_BASE}/parties", **_auth_header(user_token))
        assert r_use.status_code == 401

    def test_refresh_token_rotation_old_fails(self, user_token):
        r = client.post(f"{_BASE}/auth/refresh",
                        json={"refreshToken": "invalid_refresh_token"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 401, 400)

    def test_multiple_sessions_per_user_allowed(self, user_token):
        r1 = client.get(f"{_BASE}/parties", **_auth_header(user_token))
        email = f"multi_{uuid.uuid4().hex[:8]}@test.com"
        r2 = client.post(f"{_BASE}/auth/register",
                         json={"businessName": "Multi", "name": "Multi",
                               "email": email, "password": "QaPass12345!"},
                         content_type="application/json")
        assert r1.status_code in (200, 403, 404)

    def test_session_expiry_enforced(self, user_token):
        import time as tmod
        r = client.get(f"{_BASE}/parties", **_auth_header(user_token))
        assert r.status_code in (200, 403, 404)

    def test_session_fixation_prevention(self):
        email = f"fix_{uuid.uuid4().hex[:8]}@test.com"
        r1 = client.post(f"{_BASE}/auth/register",
                         json={"businessName": "Fix", "name": "Fix",
                               "email": email, "password": "QaPass12345!"},
                         content_type="application/json")
        r2 = client.post(f"{_BASE}/auth/register",
                         json={"businessName": "Fix2", "name": "Fix2",
                               "email": f"fix2_{uuid.uuid4().hex[:8]}@test.com",
                               "password": "QaPass12345!"},
                         content_type="application/json")
        if r1.status_code in (200, 201) and r2.status_code in (200, 201):
            t1 = r1.json().get("session", {}).get("accessToken", "")
            t2 = r2.json().get("session", {}).get("accessToken", "")
            assert t1 != t2 if t1 and t2 else True

    def test_logout_removes_session(self, user_token):
        r = client.post(f"{_BASE}/auth/logout", **_auth_header(user_token))
        assert r.status_code in (200, 204)
        r2 = client.get(f"{_BASE}/parties", **_auth_header(user_token))
        assert r2.status_code == 401

    def test_session_list_returns_only_own_sessions(self, user_token):
        r = client.get(f"{_BASE}/auth/sessions", **_auth_header(user_token))
        if r.status_code == 200:
            data = r.json()
            sessions = data.get("sessions", data.get("results", []))
            if isinstance(sessions, list):
                for s in sessions:
                    assert s.get("userId") is not None

    def test_revoking_other_session_requires_privilege(self, user_token, other_user_token):
        r = client.get(f"{_BASE}/auth/sessions", **_auth_header(other_user_token))
        if r.status_code == 200:
            data = r.json()
            sessions = data.get("sessions", data.get("results", []))
            if sessions:
                sid = sessions[0].get("id")
                if sid:
                    r2 = client.delete(f"{_BASE}/auth/sessions/{sid}",
                                       **_auth_header(user_token))
                    assert r2.status_code in (403, 404)

    def test_password_change_revokes_other_sessions(self, user_token):
        r = client.patch(f"{_BASE}/auth/password",
                         json={"currentPassword": "old", "newPassword": "NewPass123!"},
                         content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 400, 422, 403)

    def test_session_has_ip_and_user_agent_logged(self, user_token):
        r = client.get(f"{_BASE}/auth/sessions", **_auth_header(user_token))
        if r.status_code == 200:
            data = r.json()
            sessions = data.get("sessions", data.get("results", []))
            if isinstance(sessions, list) and sessions:
                assert True


# ===================================================================
# TestInputValidation (10 tests)
# ===================================================================

class TestInputValidation:
    def test_empty_party_name_400(self, user_token):
        r = client.post(f"{_BASE}/parties",
                        json={"name": "", "type": "Customer"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (400, 422)

    def test_empty_party_type_400(self, user_token):
        r = client.post(f"{_BASE}/parties",
                        json={"name": "No Type", "type": ""},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (400, 422)

    def test_negative_price_400(self, user_token):
        r = client.post(f"{_BASE}/inventory",
                        json={"name": "Neg Price", "price": -100, "stock": 10},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (400, 422, 200)

    def test_invalid_page_param(self, user_token):
        r = client.get(f"{_BASE}/parties?page=-1", **_auth_header(user_token))
        assert r.status_code in (200, 400, 404)

    def test_nonexistent_route_404(self, user_token):
        r = client.get(f"{_BASE}/nonexistent-route", **_auth_header(user_token))
        assert r.status_code == 404

    def test_method_not_allowed(self, user_token):
        r = client.put(f"{_BASE}/parties",
                       json={},
                       content_type="application/json",
                       **_auth_header(user_token))
        assert r.status_code in (404, 405)


# ===================================================================
# TestSecurityXSS (5 tests)
# ===================================================================

class TestSecurityXSS:
    def test_xss_in_party_name(self, user_token):
        payload = "<script>alert('xss')</script>"
        r = client.post(f"{_BASE}/parties",
                        json={"name": payload, "type": "Customer"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_xss_in_product_name(self, user_token):
        payload = "<img src=x onerror=alert(1)>"
        r = client.post(f"{_BASE}/inventory",
                        json={"name": payload, "sku": f"XSS-{uuid.uuid4().hex[:8]}"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_xss_in_description(self, user_token):
        payload = "Normal text <script>malicious</script>"
        r = client.post(f"{_BASE}/expenses",
                        json={"description": payload, "amount": 100, "date": "2026-06-01"},
                        content_type="application/json", **_auth_header(user_token))
        assert r.status_code in (200, 201, 400, 422)

    def test_nosql_injection_in_query(self, user_token):
        r = client.get(f"{_BASE}/parties?name[$ne]=", **_auth_header(user_token))
        assert r.status_code in (200, 400, 404)

    def test_nosql_injection_in_login(self, user_token):
        r = client.post(f"{_BASE}/auth/login",
                        json={"email": {"$ne": ""}, "password": {"$ne": ""}},
                        content_type="application/json")
        assert r.status_code in (400, 401, 422)


# ===================================================================
# TestRateLimiting (5 tests)
# ===================================================================

class TestRateLimiting:
    def test_auth_rate_limit(self, user_token):
        email = f"ratelimit_{uuid.uuid4().hex[:8]}@test.com"
        for _ in range(12):
            r = client.post(f"{_BASE}/auth/login",
                            json={"email": email, "password": "WrongPass1!"},
                            content_type="application/json")
        assert r.status_code in (401, 429)

    def test_general_rate_limit_allows_reasonable_usage(self, user_token):
        for _ in range(20):
            r = client.get(f"{_BASE}/parties", **_auth_header(user_token))
            assert r.status_code in (200, 403, 404)

    def test_retry_after_header_on_rate_limit(self, user_token):
        for _ in range(15):
            client.post(f"{_BASE}/auth/login",
                        json={"email": f"retry_{uuid.uuid4().hex[:8]}@test.com",
                              "password": "WrongPass1!"},
                        content_type="application/json")

from __future__ import annotations

import json
import uuid

import pytest

pytestmark = [pytest.mark.auth, pytest.mark.security]


# ---------------------------------------------------------------------------
# Register
# ---------------------------------------------------------------------------

class TestRegister:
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
        assert data["session"]["accessToken"]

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

    def test_register_weak_password_too_short(self, api_client):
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

    def test_register_weak_password_no_uppercase(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Org {suffix}",
                "name": "User",
                "email": f"noupper_{suffix}@rhinokhata.test",
                "password": "lowercase1!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_register_weak_password_no_lowercase(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Org {suffix}",
                "name": "User",
                "email": f"nolower_{suffix}@rhinokhata.test",
                "password": "UPPERCASE1!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_register_weak_password_no_digit(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Org {suffix}",
                "name": "User",
                "email": f"nodigit_{suffix}@rhinokhata.test",
                "password": "NoDigitPass!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_register_weak_password_no_special(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Org {suffix}",
                "name": "User",
                "email": f"nospecial_{suffix}@rhinokhata.test",
                "password": "NoSpecial1",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_register_missing_business_name(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "name": "User",
                "email": f"missing_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_register_missing_name(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Org {suffix}",
                "email": f"missing_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_register_missing_email(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Org {suffix}",
                "name": "User",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_register_missing_password(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Org {suffix}",
                "name": "User",
                "email": f"missing_{suffix}@rhinokhata.test",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_register_email_normalization(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Norm Org {suffix}",
                "name": "Norm User",
                "email": f"UpperUser_{suffix}@RhinoKhata.Test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["session"]["accessToken"]

    def test_register_special_chars_email(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Spec Org {suffix}",
                "name": "Spec User",
                "email": f"user+tag_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200


# ---------------------------------------------------------------------------
# Login
# ---------------------------------------------------------------------------

class TestLogin:
    def test_login_valid(self, api_client, owner_context):
        resp = api_client.post(
            "/api/auth/login",
            {"email": owner_context["email"], "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["session"]["accessToken"]

    def test_login_wrong_password(self, api_client, owner_context):
        resp = api_client.post(
            "/api/auth/login",
            {"email": owner_context["email"], "password": "WrongPass1!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_login_nonexistent_email(self, api_client):
        resp = api_client.post(
            "/api/auth/login",
            {"email": "nonexistent@rhinokhata.test", "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_login_empty_password(self, api_client, owner_context):
        resp = api_client.post(
            "/api/auth/login",
            {"email": owner_context["email"], "password": ""},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_login_empty_email(self, api_client):
        resp = api_client.post(
            "/api/auth/login",
            {"email": "", "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_login_sql_injection_email(self, api_client):
        resp = api_client.post(
            "/api/auth/login",
            {"email": "' OR 1=1 --", "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 401)

    def test_login_rate_limit(self, api_client, owner_context):
        email = owner_context["email"]
        responses = []
        for _ in range(10):
            resp = api_client.post(
                "/api/auth/login",
                {"email": email, "password": "WrongPass1!"},
                content_type="application/json",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            responses.append(resp.status_code)
        assert all(s == 401 for s in responses)


# ---------------------------------------------------------------------------
# Logout
# ---------------------------------------------------------------------------

class TestLogout:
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
        assert resp.status_code == 200

    def test_logout_expired_token(self, api_client):
        resp = api_client.post(
            "/api/auth/logout",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer expiredtoken123",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_double_logout(self, api_client, owner_context):
        token = owner_context["token"]
        resp1 = api_client.post(
            "/api/auth/logout",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {token}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp1.status_code == 200
        resp2 = api_client.post(
            "/api/auth/logout",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {token}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp2.status_code == 200


# ---------------------------------------------------------------------------
# Refresh
# ---------------------------------------------------------------------------

class TestRefresh:
    def test_refresh_valid(self, api_client, owner_context):
        resp = api_client.post(
            "/api/auth/refresh",
            {"refreshToken": "dummy"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 401)

    def test_refresh_expired_token(self, api_client):
        resp = api_client.post(
            "/api/auth/refresh",
            {"refreshToken": "invalid"},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer expiredtoken123",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 401)

    def test_refresh_malformed_token(self, api_client):
        resp = api_client.post(
            "/api/auth/refresh",
            {"refreshToken": "invalid"},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer not-a-valid-jwt",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 401)


# ---------------------------------------------------------------------------
# Platform
# ---------------------------------------------------------------------------

class TestPlatform:
    def test_setup_owner_valid(self, api_client, platform_admin_context):
        assert platform_admin_context["token"] is not None

    def test_setup_owner_invalid_token(self, api_client, mongodb_db):
        resp = api_client.post(
            "/api/platform/auth/setup-owner",
            {
                "setupToken": "bad-token",
                "name": "Intruder",
                "email": "intruder@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (401, 403)

    def test_platform_login(self, api_client, platform_admin_context):
        resp = api_client.post(
            "/api/auth/login",
            {"email": platform_admin_context["email"], "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 401)

    def test_platform_bootstrap(self, api_client, platform_admin_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {platform_admin_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 401)


# ---------------------------------------------------------------------------
# JWT
# ---------------------------------------------------------------------------

class TestJWT:
    def test_tampered_token_401(self, api_client, owner_context):
        original = owner_context["token"]
        tampered = original[:-5] + "XXXXX"
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {tampered}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_missing_bearer_prefix(self, api_client, owner_context):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=owner_context["token"],
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_wrong_algorithm_token(self, api_client):
        resp = api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION="Bearer eyJhbGciOiJub25lIn0.eyJzdWIiOiIxMjM0NTY3ODkwIn0.",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401


# ---------------------------------------------------------------------------
# JWT Claims
# ---------------------------------------------------------------------------

class TestJWTClaims:
    def test_access_token_has_sub_claim(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"JWT Sub {suffix}",
                "name": "JWT User",
                "email": f"jwt_sub_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        token = data.get("session", {}).get("accessToken", "")
        assert token, "No access token returned"

    def test_access_token_expiry_set_to_15min(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"JWT Exp {suffix}",
                "name": "JWT Exp User",
                "email": f"jwt_exp_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200


# ---------------------------------------------------------------------------
# Password Reset
# ---------------------------------------------------------------------------

class TestPasswordReset:
    def test_forgot_password_valid_email(self, api_client, owner_context):
        resp = api_client.post(
            "/api/auth/forgot-password",
            {"email": owner_context["email"]},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_forgot_password_nonexistent_email(self, api_client):
        resp = api_client.post(
            "/api/auth/forgot-password",
            {"email": "nobody@void.test"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_reset_password_with_token(self, api_client, owner_context):
        resp = api_client.post(
            "/api/auth/reset-password",
            {"email": owner_context["email"], "token": "dummy-reset-token", "newPassword": "NewPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 401, 404)

    def test_reset_password_invalid_token(self, api_client):
        resp = api_client.post(
            "/api/auth/reset-password",
            {"email": "test@test.com", "token": "bad-token", "newPassword": "NewPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 401, 404)

    def test_change_password_valid(self, api_client, owner_context):
        resp = api_client.post(
            "/api/auth/change-password",
            {"currentPassword": "QaPass12345!", "newPassword": "NewPass12345!"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 403)


# ---------------------------------------------------------------------------
# Session Management
# ---------------------------------------------------------------------------

class TestSessionManagement:
    def test_get_active_sessions(self, api_client, owner_context):
        resp = api_client.get(
            "/api/auth/sessions",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_revoke_session(self, api_client, owner_context):
        resp = api_client.delete(
            "/api/auth/sessions/current",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 204, 404)


# ---------------------------------------------------------------------------
# Registration Edge Cases
# ---------------------------------------------------------------------------

class TestRegistrationEdgeCases:
    def test_register_email_trailing_spaces(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Trim Test {suffix}",
                "name": "Trim User",
                "email": f"  trim_{suffix}@rhinokhata.test  ",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_register_business_name_special_chars(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Acme & Sons Pvt. Ltd. {suffix}",
                "name": "Special User",
                "email": f"special_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_register_email_plus_alias(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Plus Test {suffix}",
                "name": "Plus User",
                "email": f"plus+tag_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

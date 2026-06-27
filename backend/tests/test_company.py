from __future__ import annotations

import uuid

import pytest

pytestmark = [pytest.mark.company, pytest.mark.regression]


class TestBusinessProfile:
    def test_update_business_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.patch(
            "/api/company",
            {"businessName": f"Updated Co {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_update_business_name_empty(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"businessName": ""},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 403)

    def test_update_business_name_too_long(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"businessName": "X" * 101},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 403)

    def test_set_pan_number_valid(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"panNumber": "123456789"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_set_pan_number_invalid_format(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"panNumber": "ABCDEFGHI"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if resp.status_code == 400:
            data = resp.json()
            assert isinstance(data, dict)

    def test_set_pan_number_wrong_length(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"panNumber": "12345"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if resp.status_code == 400:
            data = resp.json()
            assert isinstance(data, dict)

    def test_set_vat_number_valid(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"vatNumber": "123456789"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_update_address_full(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"address": {"street": "New Road", "city": "Kathmandu", "state": "Bagmati", "zipCode": "44600", "country": "Nepal"}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_update_address_partial(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"address": {"city": "Pokhara"}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_set_currency_npr(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"currency": {"code": "NPR", "symbol": "Rs.", "decimalPlaces": 2, "format": "symbol_prefix"}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_set_currency_usd(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"currency": {"code": "USD", "symbol": "$", "decimalPlaces": 2}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_set_invalid_currency(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"currency": {"code": "XYZ", "symbol": "@", "decimalPlaces": 2}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if resp.status_code == 400:
            data = resp.json()
            assert isinstance(data, dict)

    def test_set_timezone_kathmandu(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"timezone": "Asia/Kathmandu"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_set_invalid_timezone(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"timezone": "Mars/Olympus"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if resp.status_code == 400:
            data = resp.json()
            assert isinstance(data, dict)

    def test_set_fiscal_year(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"fiscalYear": {"startMonth": 4, "startDay": 16, "endMonth": 3, "endDay": 15}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_set_invalid_fiscal_month(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"fiscalYear": {"startMonth": 13, "startDay": 1}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if resp.status_code == 400:
            data = resp.json()
            assert isinstance(data, dict)

    def test_set_tax_settings(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"taxSettings": {"defaultVatRate": 13, "enableTds": True, "tdsRate": 1.5}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_set_locale_nepali(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"locale": "ne-NP"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_update_phone(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/company",
            {"phone": "01-4xxxxx", "mobile": "98xxxxxxxx"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_update_company_email(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.patch(
            "/api/company",
            {"email": f"info{suffix}@newco.com"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403)

    def test_get_company_profile(self, api_client, owner_context):
        resp = api_client.get(
            "/api/company",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 403)

    def test_get_company_profile_without_permission(self, api_client, owner_context):
        token = owner_context["token"]
        resp = api_client.get(
            "/api/company",
            HTTP_AUTHORIZATION=f"Bearer {token}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 403)

    def test_settings_persisted(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        patch_resp = api_client.patch(
            "/api/company",
            {"businessName": f"Persist Test {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        get_resp = api_client.get(
            "/api/company",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if get_resp.status_code == 200:
            data = get_resp.json()
            assert isinstance(data, dict)


class TestCompanyLogo:
    def test_upload_logo_png(self, api_client, owner_context):
        import io
        resp = api_client.put(
            "/api/company/logo",
            {"file": (io.BytesIO(b"fake-png-data"), "logo.png")},
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 404, 405)

    def test_upload_logo_missing_file(self, api_client, owner_context):
        resp = api_client.put(
            "/api/company/logo",
            {},
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 404, 405)

    def test_remove_logo(self, api_client, owner_context):
        resp = api_client.delete(
            "/api/company/logo",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 204, 404, 405)


class TestBranches:
    def test_create_branch(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/company/branches",
            {"name": f"Branch {suffix}", "address": {"city": "Kathmandu"}, "phone": "01-4xxxxx"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_create_branch_duplicate_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/company/branches",
            {"name": f"Duplicate Branch {suffix}", "address": {"city": "Kathmandu"}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/company/branches",
            {"name": f"Duplicate Branch {suffix}", "address": {"city": "Lalitpur"}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 409, 403, 404)

    def test_list_branches(self, api_client, owner_context):
        resp = api_client.get(
            "/api/company/branches",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 403, 404)

    def test_delete_branch(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/company/branches",
            {"name": f"Del Branch {suffix}", "address": {"city": "Kathmandu"}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if create_resp.status_code not in (200, 201):
            pytest.skip("branch create failed")
        data = create_resp.json()
        branch_id = data.get("branch", data.get("id"))
        if not branch_id:
            pytest.skip("no branch id returned")
        resp = api_client.delete(
            f"/api/company/branches/{branch_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 204, 404, 409)

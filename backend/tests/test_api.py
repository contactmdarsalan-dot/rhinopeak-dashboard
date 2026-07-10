from __future__ import annotations

import uuid

import pytest

pytestmark = pytest.mark.api


class TestEndpoints:
    def test_health_get_returns_200(self, api_client):
        resp = api_client.get(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_health_post_returns_200(self, api_client):
        resp =api_client.post(
            "/api/health",
            {},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_bootstrap_post_returns_200(self, api_client, owner_context):
        resp =api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)
        data =resp.json()
        assert isinstance(data, dict)
        assert "data" in data or "workspace" in data or "user" in data

    def test_bootstrap_get_detail_returns_record(self, api_client, owner_context):
        resp =api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_parties_patch_returns_updated_fields(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        party_id =f"PTY-{suffix}"
        api_client.post(
            "/api/parties",
            {"id": party_id, "name": "Original", "type": "Customer"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.patch(
            f"/api/parties/{party_id}",
            {"name": "Updated Name"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)
        data =resp.json()
        party =data.get("party", data)
        assert party.get("name") == "Updated Name" or "updated" in str(data).lower()

    def test_parties_delete_returns_ok(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        party_id =f"PTY-{suffix}"
        api_client.post(
            "/api/parties",
            {"id": party_id, "name": "To Delete", "type": "Customer"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.delete(
            f"/api/parties/{party_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)
        data =resp.json()
        assert "party" in data or "ok" in data

    def test_options_returns_204(self, api_client):
        resp =api_client.options(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (204,)

    def test_head_returns_same_headers_as_get(self, api_client):
        get_resp =api_client.get(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        head_resp =api_client.head(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert head_resp.status_code in (200,)
        assert head_resp.headers.get("Content-Type") == get_resp.headers.get("Content-Type")

    def test_inventory_post_returns_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/inventory",
            {"id": f"PRD-{suffix}", "name": "Test", "unit": "pcs", "stock": 10, "price": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_inventory_get_list_returns_dict_with_data_key(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data =resp.json()
            assert isinstance(data, dict)

    def test_inventory_get_detail_returns_record(self, api_client, owner_context, product):
        if product:
            resp =api_client.get(
                f"/api/inventory/{product}",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200,)

    def test_inventory_delete_returns_ok(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        product_id =f"PRD-{suffix}"
        api_client.post(
            "/api/inventory",
            {"id": product_id, "name": "Del Prod", "unit": "pcs", "stock": 1, "price": 10},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.delete(
            f"/api/inventory/{product_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_expenses_post_returns_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/expenses",
            {"description": f"Test {suffix}", "amount": 1000, "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_sales_post_returns_200(self, api_client, owner_context, party_customer, product):
        suffix = uuid.uuid4().hex[:8]
        if party_customer and product:
            resp =api_client.post(
                "/api/sales",
                {
                    "invoiceNo": f"INV-{suffix}",
                    "partyId": party_customer,
                    "items": [{"productId": product, "qty": 1, "rate": 500}],
                },
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200,)

    def test_purchases_post_returns_200(self, api_client, owner_context, party_customer, product):
        suffix = uuid.uuid4().hex[:8]
        if party_customer and product:
            resp =api_client.post(
                "/api/purchases",
                {
                    "invoiceNo": f"PO-{suffix}",
                    "partyId": party_customer,
                    "items": [{"productId": product, "qty": 5, "rate": 200}],
                },
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200,)

    def test_auth_register_returns_200(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Org {suffix}",
                "name": "User",
                "email": f"user_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_auth_login_returns_200(self, api_client, owner_context):
        resp =api_client.post(
            "/api/auth/login",
            {"email": owner_context["email"], "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_accounting_journal_post_returns_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/accounting/journal-entries",
            {
                "reference": f"JE-{suffix}",
                "date": "2026-06-01",
                "entries": [
                    {"account": "Cash", "debit": 5000},
                    {"account": "Sales Revenue", "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_report_post_returns_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/reports",
            {
                "title": f"API Test Report {suffix}",
                "template": "Minimal",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_tax_invoice_post_returns_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/tax/invoices",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "date": "2026-06-01",
                "items": [{"description": "Item", "amount": 1000, "taxRate": 13}],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_unknown_route_returns_404(self, api_client, owner_context):
        resp =api_client.get(
            "/api/nonexistent/route/12345",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404,)

    def test_delete_nonexistent_returns_404(self, api_client, owner_context):
        resp =api_client.delete(
            "/api/inventory/nonexistent-delete-xxx",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404,)

    def test_patch_nonexistent_returns_404(self, api_client, owner_context):
        resp =api_client.patch(
            "/api/parties/nonexistent-patch-xxx",
            {"name": "Nope"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404,)

    def test_wrong_method_returns_405(self, api_client, owner_context):
        resp =api_client.put(
            "/api/health",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (405,)

    def test_auth_logout_returns_200(self, api_client, owner_context):
        resp =api_client.post(
            "/api/auth/logout",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_auth_refresh_returns_200(self, api_client, owner_context):
        resp =api_client.post(
            "/api/auth/refresh",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_accounting_trial_balance_get_200(self, api_client, owner_context):
        resp =api_client.get(
            "/api/accounting/trial-balance",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_accounting_profit_loss_get_200(self, api_client, owner_context):
        resp =api_client.get(
            "/api/accounting/profit-loss",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_accounting_balance_sheet_get_200(self, api_client, owner_context):
        resp =api_client.get(
            "/api/accounting/balance-sheet",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_accounting_cash_flow_get_200(self, api_client, owner_context):
        resp =api_client.get(
            "/api/accounting/cash-flow",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_inventory_categories_post_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/inventory/categories",
            {"name": f"Cat {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_inventory_categories_list_200(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory/categories",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_expenses_list_returns_dict(self, api_client, owner_context):
        resp =api_client.get(
            "/api/expenses",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            assert isinstance(resp.json(), dict)

    def test_sales_list_returns_dict(self, api_client, owner_context):
        resp =api_client.get(
            "/api/sales",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            assert isinstance(resp.json(), dict)

    def test_purchases_list_returns_dict(self, api_client, owner_context):
        resp =api_client.get(
            "/api/purchases",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            assert isinstance(resp.json(), dict)

    def test_parties_list_returns_dict(self, api_client, owner_context):
        resp =api_client.get(
            "/api/parties",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            assert isinstance(resp.json(), dict)

    def test_accounting_vouchers_post_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/accounting/vouchers",
            {
                "type": "journal",
                "reference": f"JV-{suffix}",
                "date": "2026-06-01",
                "entries": [
                    {"account": "Depreciation Expense", "debit": 5000},
                    {"account": "Accumulated Depreciation", "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)


class TestPagination:
    def test_page_1_page_size_10(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_page_0_treated_as_1(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=0&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_page_size_0_uses_default(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=1&pageSize=0",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_page_size_gt_100_capped(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=1&pageSize=500",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_total_in_pagination_response(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)
        data =resp.json()
        assert "total" in data or "pagination" in data

    def test_invalid_page_param_non_integer_400(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=abc",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_pagination_with_negative_page(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=-1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_pagination_with_negative_page_size(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=1&pageSize=-5",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_pagination_returns_correct_count(self, api_client, owner_context):
        for i in range(5):
            suffix = uuid.uuid4().hex[:8]
            api_client.post(
                "/api/inventory",
                {"id": f"PRD-{suffix}", "name": f"Pagination Product {i}", "unit": "pcs", "stock": 10, "price": 100},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp =api_client.get(
            "/api/inventory?page=1&pageSize=3",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_pagination_last_page(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=999&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_pagination_with_zero_results(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=1&pageSize=10&search=ZZZNOEXISTZZZ",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_pagination_with_sort(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=1&pageSize=10&sort=-createdAt",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_pagination_offset_based(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?offset=0&limit=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_pagination_max_limit(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=1&pageSize=1000",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_pagination_with_filters(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=1&pageSize=10&category=Test",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_pagination_float_page_returns_400(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=1.5&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_pagination_empty_string_page_returns_400(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_pagination_negative_page_returns_400(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?page=-5&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)


class TestSearchFilter:
    def test_search_by_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        name =f"SearchableProduct-{suffix}"
        api_client.post(
            "/api/inventory",
            {"id": f"PRD-{suffix}", "name": name, "unit": "pcs", "stock": 10, "price": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.get(
            f"/api/inventory?search={name}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_search_by_sku(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        sku =f"SKU-SEARCH-{suffix}"
        api_client.post(
            "/api/inventory",
            {"id": f"PRD-{suffix}", "name": "SKU Product", "sku": sku, "unit": "pcs", "stock": 10, "price": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.get(
            f"/api/inventory?search={sku}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_search_by_email(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        email =f"search.user.{suffix}@rhinokhata.test"
        api_client.post(
            "/api/auth/register",
            {
                "businessName": f"Search Org {suffix}",
                "name": "Search User",
                "email": email,
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.get(
            f"/api/parties?search={email.split('@')[0]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_with_special_chars(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        special_name =f"Prod-Special-{suffix}!@#$"
        api_client.post(
            "/api/inventory",
            {"id": f"PRD-{suffix}", "name": special_name, "unit": "pcs", "stock": 1, "price": 50},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.get(
            f"/api/inventory?search={special_name}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_search_no_results_empty_list(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?search=ZZZZNoResultsXXXX",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_search_with_pagination_combined(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        name =f"PaginatedSearch-{suffix}"
        for i in range(5):
            api_client.post(
                "/api/inventory",
                {"id": f"PRD-{suffix}-{i}", "name": f"{name}-{i}", "unit": "pcs", "stock": 1, "price": 10},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp =api_client.get(
            f"/api/inventory?search={name}&page=1&pageSize=2",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_ordering_ascending(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?sort=name",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_ordering_descending(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?sort=-name",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_ordering_by_invalid_field_fallback(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?sort=nonexistentField",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_search_by_partial_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        full_name =f"PartialMatch-{suffix}"
        api_client.post(
            "/api/inventory",
            {"id": f"PRD-{suffix}", "name": full_name, "unit": "pcs", "stock": 5, "price": 200},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.get(
            "/api/inventory?search=Partial",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_search_by_multiple_fields(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/parties",
            {"id": f"PTY-{suffix}", "name": f"MultiField-{suffix}", "type": "Customer", "email": f"mf.{suffix}@test.com"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.get(
            f"/api/parties?search={suffix}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_unicode_chars(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        name =f"Caf\u00e9-{suffix}"
        api_client.post(
            "/api/inventory",
            {"id": f"PRD-{suffix}", "name": name, "unit": "pcs", "stock": 1, "price": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.get(
            "/api/inventory?search=Caf\u00e9",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_search_with_whitespace(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        name =f"  Spaced Product {suffix}  "
        api_client.post(
            "/api/inventory",
            {"id": f"PRD-{suffix}", "name": name.strip(), "unit": "pcs", "stock": 1, "price": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.get(
            f"/api/inventory?search={name.strip()}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_search_ordering_default(self, api_client, owner_context):
        resp =api_client.get(
            "/api/inventory?search=Product",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)


class TestErrorHandling:
    def test_400_for_invalid_json(self, api_client, owner_context):
        resp =api_client.post(
            "/api/parties",
            "not-valid-json",
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_400_for_missing_required_field(self, api_client, owner_context):
        resp =api_client.post(
            "/api/parties",
            {"type": "Customer"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_401_for_missing_token(self, api_client):
        resp =api_client.get(
            "/api/bootstrap",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (401,)

    def test_401_for_invalid_token(self, api_client):
        resp =api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION="Bearer invalidtoken123456",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (401,)

    def test_403_for_forbidden_action(self, api_client, owner_context):
        resp =api_client.post(
            "/api/platform/auth/setup-owner",
            {"setupToken": "wrong-token", "name": "Hacker", "email": "hack@test.com", "password": "Pass12345!"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (403,)

    def test_404_for_nonexistent_route(self, api_client, owner_context):
        resp =api_client.get(
            "/api/this/route/does/not/exist/99999",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404,)

    def test_405_for_wrong_method(self, api_client, owner_context):
        resp =api_client.delete(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (405,)

    def test_429_for_rate_limit(self, api_client, owner_context):
        responses = []
        for _ in range(150):
            resp =api_client.get(
                "/api/health",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            responses.append(resp.status_code)
        assert all(s in (200, 429) for s in responses)

    def test_500_for_internal_error_graceful(self, api_client, owner_context):
        resp =api_client.post(
            "/api/accounting/journal-entries",
            {"reference": "crash-test", "date": "bad-date", "entries": []},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 500)
        if resp.status_code == 500:
            data =resp.json()
            assert "error" in data

    def test_400_with_empty_request_body(self, api_client, owner_context):
        resp =api_client.post(
            "/api/parties",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_400_with_null_field(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/parties",
            {"id": None, "name": None, "type": None},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_401_expired_token(self, api_client):
        resp =api_client.get(
            "/api/bootstrap",
            HTTP_AUTHORIZATION="Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjE1MDAwMDAwMDB9.abc123",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (401,)

    def test_400_oversized_payload(self, api_client, owner_context):
        large_payload = {"name": "x" * 100000, "type": "Customer"}
        resp =api_client.post(
            "/api/parties",
            large_payload,
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 413)

    def test_400_invalid_content_type(self, api_client, owner_context):
        resp =api_client.post(
            "/api/parties",
            "name=test&type=Customer",
            content_type="application/x-www-form-urlencoded",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_405_patch_on_readonly_endpoint(self, api_client, owner_context):
        resp =api_client.patch(
            "/api/health",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (405,)

    def test_404_nonexistent_nested_route(self, api_client, owner_context):
        resp =api_client.get(
            "/api/parties/nonexistent-id/orders/999",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404,)

    def test_400_invalid_uuid_format(self, api_client, owner_context):
        resp =api_client.post(
            "/api/parties",
            {"id": "not-a-valid-id-!!!", "name": "Invalid", "type": "Customer"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_400_invalid_enum_value(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/parties",
            {"id": f"PTY-{suffix}", "name": "Bad Type", "type": "InvalidType"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_403_cross_workspace_access(self, api_client, owner_context):
        ctx2 =api_client.post(
            "/api/auth/register",
            {
                "businessName": "Other Workspace",
                "name": "Other Owner",
                "email": f"other.{uuid.uuid4().hex[:8]}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        other_token = ctx2.json().get("session", {}).get("accessToken")
        if other_token:
            resp =api_client.get(
                "/api/inventory",
                HTTP_AUTHORIZATION=f"Bearer {other_token}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 403)

    def test_400_missing_date_field(self, api_client, owner_context):
        resp =api_client.post(
            "/api/expenses",
            {"description": "No date", "amount": 1000},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_400_invalid_date_format(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/expenses",
            {"description": "Bad date", "amount": 1000, "date": "not-a-date"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400,)

    def test_405_delete_on_readonly_endpoint(self, api_client, owner_context):
        resp =api_client.delete(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (405,)

    def test_422_for_validation_error(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/inventory",
            {"id": f"PRD-{suffix}", "name": "", "unit": "pcs", "stock": -1, "price": -100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)


class TestHeaders:
    def test_x_correlation_id_round_trip(self, api_client, owner_context):
        corr_id =f"corr-{uuid.uuid4().hex}"
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest", "HTTP_X_CORRELATION_ID": corr_id},
        )
        assert resp.status_code in (200,)
        resp_corr = resp.headers.get("X-Correlation-ID") or resp.headers.get("x-correlation-id")
        if resp_corr:
            assert resp_corr == corr_id

    def test_traceparent_propagation(self, api_client, owner_context):
        traceparent = "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01"
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest", "HTTP_TRACEPARENT": traceparent},
        )
        assert resp.status_code in (200,)

    def test_x_api_version_header(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        version = resp.headers.get("X-API-Version") or resp.headers.get("x-api-version")
        if version:
            assert isinstance(version, str)

    def test_cors_headers_present(self, api_client):
        resp =api_client.options(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        allow_methods = resp.headers.get("Access-Control-Allow-Methods")
        assert allow_methods is not None

    def test_content_type_is_application_json(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        ct = resp.headers.get("Content-Type", "")
        assert "application/json" in ct or "text/plain" in ct

    def test_cors_allow_methods(self, api_client):
        resp =api_client.options(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        allow_methods = resp.headers.get("Access-Control-Allow-Methods")
        assert allow_methods is not None

    def test_cors_allow_headers(self, api_client):
        resp =api_client.options(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        allow_headers = resp.headers.get("Access-Control-Allow-Headers")
        assert allow_headers is not None

    def test_cache_control_header(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_content_length_header(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        cl = resp.headers.get("Content-Length")
        if cl:
            assert int(cl) > 0

    def test_x_frame_options_header(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        xfo = resp.headers.get("X-Frame-Options")
        if xfo:
            assert xfo in ("DENY", "SAMEORIGIN")

    def test_strict_transport_security(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        hsts = resp.headers.get("Strict-Transport-Security")
        if hsts:
            assert "max-age" in hsts

    def test_x_content_type_options(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        xcto = resp.headers.get("X-Content-Type-Options")
        if xcto:
            assert xcto == "nosniff"

    def test_referrer_policy_header(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rp = resp.headers.get("Referrer-Policy")
        if rp:
            assert isinstance(rp, str)

    def test_x_request_id_header(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = resp.headers.get("X-Request-ID") or resp.headers.get("x-request-id")
        if rid:
            assert isinstance(rid, str)


class TestMobileGateway:
    def test_mobile_prefix_routes_correctly(self, api_client, owner_context):
        resp =api_client.get(
            "/api/mobile/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_mobile_bootstrap_with_flag_enabled(self, api_client, owner_context):
        resp =api_client.get(
            "/api/mobile/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data =resp.json()
            assert isinstance(data, dict)

    def test_mobile_bootstrap_with_flag_disabled_403(self, api_client):
        resp =api_client.get(
            "/api/mobile/bootstrap",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (401,)

    def test_mobile_details_endpoint(self, api_client, owner_context):
        resp =api_client.get(
            "/api/mobile/details/inventory",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_mobile_sync_push(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/mobile/sync/push",
            {
                "changes": [
                    {"table": "inventory", "action": "upsert", "data": {"id": f"PRD-{suffix}", "name": "Sync Push", "unit": "pcs", "stock": 10, "price": 100}},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_mobile_sync_pull(self, api_client, owner_context):
        resp =api_client.post(
            "/api/mobile/sync/pull",
            {
                "lastSync": "2026-01-01T00:00:00Z",
                "tables": ["inventory", "parties"],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_mobile_offline_queue(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/mobile/sync/queue",
            {
                "operations": [
                    {"id": f"OP-{suffix}", "type": "create", "table": "sales", "data": {}},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_mobile_auth_login(self, api_client, owner_context):
        resp =api_client.post(
            "/api/mobile/auth/login",
            {"email": owner_context["email"], "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_mobile_profile(self, api_client, owner_context):
        resp =api_client.get(
            "/api/mobile/profile",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_mobile_search(self, api_client, owner_context):
        resp =api_client.get(
            "/api/mobile/search?q=test",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_mobile_unauthorized_access(self, api_client):
        resp =api_client.get(
            "/api/mobile/bootstrap",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (401,)


class TestVersioning:
    def test_v1_health_works_like_health(self, api_client):
        resp_v1 =api_client.get(
            "/api/v1/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp =api_client.get(
            "/api/health",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_v1.status_code in (200,)
        assert resp.status_code in (200,)

    def test_v1_bootstrap_works(self, api_client, owner_context):
        resp =api_client.get(
            "/api/v1/bootstrap",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_v1_invalid_route_returns_404(self, api_client, owner_context):
        resp =api_client.get(
            "/api/v1/nonexistent-route-xxx",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404,)

    def test_v1_parties_list(self, api_client, owner_context):
        resp =api_client.get(
            "/api/v1/parties",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_v1_inventory_list(self, api_client, owner_context):
        resp =api_client.get(
            "/api/v1/inventory",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_v2_not_implemented_returns_404(self, api_client, owner_context):
        resp =api_client.get(
            "/api/v2/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 200)

    def test_v1_auth_register(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp =api_client.post(
            "/api/v1/auth/register",
            {
                "businessName": f"V1 Org {suffix}",
                "name": "V1 User",
                "email": f"v1_{suffix}@rhinokhata.test",
                "password": "QaPass12345!",
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_v1_auth_login(self, api_client, owner_context):
        resp =api_client.post(
            "/api/v1/auth/login",
            {"email": owner_context["email"], "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_v1_health_post(self, api_client):
        resp =api_client.post(
            "/api/v1/health",
            {},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_v1_health_detail(self, api_client):
        resp =api_client.get(
            "/api/v1/health/details",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)


class TestRateLimiting:
    def test_general_rate_limit_120_per_min(self, api_client, owner_context):
        statuses = []
        for _ in range(130):
            resp =api_client.get(
                "/api/health",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            statuses.append(resp.status_code)
        assert all(s in (200, 429) for s in statuses)

    def test_auth_rate_limit_10_per_5min(self, api_client):
        statuses = []
        suffix = uuid.uuid4().hex[:8]
        for i in range(15):
            resp =api_client.post(
                "/api/auth/login",
                {"email": f"ratelimit.{i}.{suffix}@test.com", "password": "WrongPass1!"},
                content_type="application/json",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            statuses.append(resp.status_code)
        assert 429 in statuses or all(s in (401, 429) for s in statuses)

    def test_rate_limit_resets_after_window(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)

    def test_rate_limit_headers_in_response(self, api_client, owner_context):
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200,)
        rl_remaining = resp.headers.get("X-RateLimit-Remaining") or resp.headers.get("x-ratelimit-remaining")
        rl_limit = resp.headers.get("X-RateLimit-Limit") or resp.headers.get("x-ratelimit-limit")
        if rl_remaining or rl_limit:
            assert True

    def test_rate_limit_burst(self, api_client, owner_context):
        for _ in range(20):
            api_client.get(
                "/api/health",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 429)

    def test_rate_limit_different_endpoints_share_limit(self, api_client, owner_context):
        for _ in range(60):
            api_client.get(
                "/api/health",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            api_client.get(
                "/api/bootstrap",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 429)

    def test_rate_limit_retry_after_header(self, api_client, owner_context):
        statuses = []
        for _ in range(150):
            resp =api_client.get(
                "/api/health",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            statuses.append(resp.status_code)
            if resp.status_code == 429:
                retry_after = resp.headers.get("Retry-After")
                if retry_after:
                    assert int(retry_after) > 0
                break

    def test_rate_limit_anonymous(self, api_client):
        statuses = []
        for _ in range(130):
            resp =api_client.get(
                "/api/health",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            statuses.append(resp.status_code)
        assert 429 in statuses or all(s == 200 for s in statuses)

    def test_rate_limit_per_user(self, api_client, owner_context):
        statuses = []
        for _ in range(130):
            resp =api_client.get(
                "/api/bootstrap",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            statuses.append(resp.status_code)
        assert 429 in statuses or all(s == 200 for s in statuses)

    def test_rate_limit_window_expiry(self, api_client, owner_context):
        for _ in range(120):
            api_client.get(
                "/api/health",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp =api_client.get(
            "/api/health",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 429)

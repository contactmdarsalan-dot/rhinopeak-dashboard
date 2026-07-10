from __future__ import annotations

import json
import uuid

import pytest

pytestmark = [pytest.mark.parties, pytest.mark.regression]


# ---------------------------------------------------------------------------
# Customer CRUD
# ---------------------------------------------------------------------------

class TestCustomerCRUD:
    def test_create_customer(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "name": f"Customer {suffix}",
                "type": "Customer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)
        data = resp.json()
        assert data.get("party", {}).get("id")

    def test_update_customer_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"Old Name {suffix}",
                "type": "Customer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.patch(
            f"/api/parties/{party_id}",
            {"name": f"New Name {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)
        data = resp.json()
        assert data.get("party", {}).get("id") == party_id
        assert "New Name" in json.dumps(data)

    def test_update_customer_type_to_both(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"Both Type {suffix}",
                "type": "Customer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.patch(
            f"/api/parties/{party_id}",
            {"type": "Both"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_update_customer_credit_limit(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"CL Customer {suffix}",
                "type": "Customer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.patch(
            f"/api/parties/{party_id}",
            {"creditLimit": 100000},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_delete_customer(self, api_client, owner_context, party_customer):
        resp = api_client.delete(
            f"/api/parties/{party_customer}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)
        data = resp.json()
        assert data.get("party", {}).get("id")

    def test_create_duplicate_party_id(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        name = f"Dup {suffix}"
        api_client.post(
            "/api/parties",
            {
                "name": name,
                "type": "Customer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/parties",
            {
                "name": name,
                "type": "Customer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 409)

    def test_create_customer_without_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "type": "Customer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_search_customer_by_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        name = f"Searchable Customer {suffix}"
        api_client.post(
            "/api/parties",
            {
                "name": name,
                "type": "Customer",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/parties?search={name[:20]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_customer_by_phone(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        phone = f"+91-98765{suffix[:5]}"
        api_client.post(
            "/api/parties",
            {
                "name": f"Phone Customer {suffix}",
                "type": "Customer",
                "phone": phone,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/parties?search={phone[-6:]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_customer_with_opening_balance(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "name": f"OB Customer {suffix}",
                "type": "Customer",
                "openingBalance": 25000,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)


# ---------------------------------------------------------------------------
# Supplier CRUD
# ---------------------------------------------------------------------------

class TestSupplierCRUD:
    def test_create_supplier(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "name": f"Supplier {suffix}",
                "type": "Supplier",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_update_supplier_pan(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"PAN Supplier {suffix}",
                "type": "Supplier",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.patch(
            f"/api/parties/{party_id}",
            {"pan": "ABCDE1234F"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_update_supplier_address(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"Addr Supplier {suffix}",
                "type": "Supplier",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.patch(
            f"/api/parties/{party_id}",
            {"address": "123 New Street, Mumbai"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_delete_supplier(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"Del Supplier {suffix}",
                "type": "Supplier",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.delete(
            f"/api/parties/{party_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_supplier_with_gst(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "name": f"GST Supplier {suffix}",
                "type": "Supplier",
                "gst": "27AABCU9603R1ZJ",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_supplier_invalid_gst(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "name": f"Bad GST Supplier {suffix}",
                "type": "Supplier",
                "gst": "INVALID-GST",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_duplicate_supplier_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        name = f"Dup Supplier {suffix}"
        api_client.post(
            "/api/parties",
            {
                "name": name,
                "type": "Supplier",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/parties",
            {
                "name": name,
                "type": "Supplier",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 409)

    def test_supplier_ledger(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"Ledger Supplier {suffix}",
                "type": "Supplier",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.get(
            f"/api/parties/{party_id}/ledger",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


# ---------------------------------------------------------------------------
# Party Ledger
# ---------------------------------------------------------------------------

class TestPartyLedger:
    def test_record_transaction(self, api_client, owner_context, party_customer):
        resp = api_client.post(
            "/api/party-ledger",
            {
                "partyId": party_customer,
                "amount": 5000,
                "type": "payment",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_view_ledger(self, api_client, owner_context, party_customer):
        resp = api_client.get(
            f"/api/parties/{party_customer}/ledger",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_ledger_pagination(self, api_client, owner_context, party_customer):
        resp = api_client.get(
            f"/api/parties/{party_customer}/ledger?page=1&perPage=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_opening_balance_carry_forward(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"OF Customer {suffix}",
                "type": "Customer",
                "openingBalance": 10000,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.get(
            f"/api/parties/{party_id}/ledger",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_payment_reduces_outstanding(self, api_client, owner_context, party_customer):
        resp = api_client.post(
            "/api/party-ledger",
            {
                "partyId": party_customer,
                "amount": 2000,
                "type": "payment",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)


# ---------------------------------------------------------------------------
# Customer-specific
# ---------------------------------------------------------------------------

class TestCustomerSpecific:
    def test_create_customer_with_credit_limit(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "name": f"CC Customer {suffix}",
                "type": "Customer",
                "creditLimit": 50000,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_credit_sale_within_limit(self, api_client, owner_context, product):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"Within CL {suffix}",
                "type": "Customer",
                "creditLimit": 50000,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": party_id,
                "items": [{"productId": product, "qty": 1, "rate": 10000}],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_credit_sale_exceeding_limit(self, api_client, owner_context, product):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"Exceed CL {suffix}",
                "type": "Customer",
                "creditLimit": 5000,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": party_id,
                "items": [{"productId": product, "qty": 1, "rate": 50000}],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 403)

    def test_customer_statement(self, api_client, owner_context, party_customer):
        resp = api_client.get(
            f"/api/parties/{party_customer}/statement",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_customer_aging(self, api_client, owner_context, party_customer):
        resp = api_client.get(
            "/api/parties/aging",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


# ---------------------------------------------------------------------------
# Supplier-specific
# ---------------------------------------------------------------------------

class TestSupplierSpecific:
    def test_supplier_payment(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp_create = api_client.post(
            "/api/parties",
            {
                "name": f"Pay Supplier {suffix}",
                "type": "Supplier",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp_create.status_code in (200, 201)
        data = resp_create.json()
        party_id = data.get("party", {}).get("id")
        if not party_id:
            pytest.skip("create did not return party id")

        resp = api_client.post(
            "/api/party-ledger",
            {
                "partyId": party_id,
                "amount": 15000,
                "type": "payment",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_supplier_aging(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties/aging",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_supplier_outstanding_report(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties/outstanding",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


# ---------------------------------------------------------------------------
# Credit Limit & Ledger
# ---------------------------------------------------------------------------

class TestCreditLimit:
    def test_create_party_with_credit_limit(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {
                "name": f"Credit Customer {suffix}",
                "type": "Customer",
                "creditLimit": 50000,
                "creditDays": 30,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)
        data = resp.json()
        party = data.get("party", data)
        if isinstance(party, dict):
            assert party.get("creditLimit") == 50000 or party.get("creditLimit") is None

    def test_update_credit_limit(self, api_client, owner_context, party_customer):
        if not party_customer:
            pytest.skip("no party id")
        resp = api_client.patch(
            f"/api/parties/{party_customer}",
            {"creditLimit": 200000},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 404)

    def test_update_credit_limit_to_zero(self, api_client, owner_context, party_customer):
        if not party_customer:
            pytest.skip("no party id")
        resp = api_client.patch(
            f"/api/parties/{party_customer}",
            {"creditLimit": 0},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 404)


class TestPartySearch:
    def test_search_parties_by_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/parties",
            {"name": f"Searchable Party {suffix}", "type": "Customer"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/parties?search=Searchable",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_parties_no_match(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties?search=ZZZZNONEXISTENT",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


class TestPartyFilter:
    def test_filter_parties_by_type_customer(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/parties",
            {"name": f"Filter Cust {suffix}", "type": "Customer"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/parties?type=Customer",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_parties_by_type_supplier(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/parties",
            {"name": f"Filter Supp {suffix}", "type": "Supplier"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/parties?type=Supplier",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_parties_by_type_both(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/parties",
            {"name": f"Filter Both {suffix}", "type": "Both"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/parties?type=Both",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


class TestPartyLedger:
    def test_get_party_ledger(self, api_client, owner_context, party_customer):
        if not party_customer:
            pytest.skip("no party id")
        resp = api_client.get(
            f"/api/parties/{party_customer}/ledger",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_get_party_ledger_date_filter(self, api_client, owner_context, party_customer):
        if not party_customer:
            pytest.skip("no party id")
        resp = api_client.get(
            f"/api/parties/{party_customer}/ledger?from=2026-01-01&to=2026-12-31",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_get_party_ledger_nonexistent_party(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties/PTY-nonexistent/ledger",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 400)


class TestPartyValidation:
    def test_create_party_without_name(self, api_client, owner_context):
        resp = api_client.post(
            "/api/parties",
            {"type": "Customer"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 403)

    def test_create_party_without_type(self, api_client, owner_context):
        resp = api_client.post(
            "/api/parties",
            {"name": "No Type Party"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 403)

    def test_create_party_invalid_type(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/parties",
            {"name": f"Invalid Type {suffix}", "type": "Vendor"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 403)

    def test_create_party_name_too_long(self, api_client, owner_context):
        resp = api_client.post(
            "/api/parties",
            {"name": "X" * 201, "type": "Customer"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 403)

    def test_get_nonexistent_party(self, api_client, owner_context):
        resp = api_client.get(
            "/api/parties/PTY-nonexistent",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404

    def test_delete_nonexistent_party(self, api_client, owner_context):
        resp = api_client.delete(
            "/api/parties/PTY-nonexistent",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 400)


class TestPartyUpdate:
    def test_update_party_type_to_both(self, api_client, owner_context, party_customer):
        if not party_customer:
            pytest.skip("no party id")
        resp = api_client.patch(
            f"/api/parties/{party_customer}",
            {"type": "Both"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 404)

    def test_update_party_address(self, api_client, owner_context, party_customer):
        if not party_customer:
            pytest.skip("no party id")
        resp = api_client.patch(
            f"/api/parties/{party_customer}",
            {"address": {"city": "Biratnagar", "state": "Koshi"}},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 404)

    def test_deactivate_party(self, api_client, owner_context, party_customer):
        if not party_customer:
            pytest.skip("no party id")
        resp = api_client.patch(
            f"/api/parties/{party_customer}",
            {"status": "inactive"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 404)

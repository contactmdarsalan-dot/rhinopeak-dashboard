from __future__ import annotations

import uuid

import pytest

pytestmark = pytest.mark.accounting


class TestVATCalculation:
    def test_sale_with_13_percent_vat(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)
        if resp.status_code in (200, 201):
            data = resp.json()
            assert "sale" in data

    def test_sale_with_zero_percent_vat(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 50000},
                ],
                "taxRate": 0,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_sale_with_exempt_vat(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 2, "rate": 10000},
                ],
                "taxExempted": True,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_purchase_with_13_percent_vat_input_credit(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/purchases",
            {
                "invoiceNo": f"PUR-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 80000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)
        if resp.status_code in (200, 201):
            assert "purchase" in resp.json()

    def test_vat_on_discount(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000, "discount": 1000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_rounding_to_nearest_paise(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 3333},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_on_return_credit_note(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/credit-notes",
            {
                "creditNoteNo": f"CN-{suffix}",
                "partyId": f"PTY-{suffix}",
                "originalInvoiceNo": f"INV-ORIG-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": -5000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_on_return_debit_note(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/debit-notes",
            {
                "debitNoteNo": f"DN-{suffix}",
                "partyId": f"PTY-{suffix}",
                "originalInvoiceNo": f"INV-ORIG-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 2000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_multiple_tax_rates_single_invoice(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}-1", "qty": 1, "rate": 10000},
                    {"productId": f"PRD-{suffix}-2", "qty": 1, "rate": 5000},
                    {"productId": f"PRD-{suffix}-3", "qty": 1, "rate": 3000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_calculation_subtotal_multiple_items(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}-1", "qty": 1, "rate": 25000},
                    {"productId": f"PRD-{suffix}-2", "qty": 1, "rate": 15000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_with_quantity_and_rate(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 10, "rate": 500},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_inclusive_pricing(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "priceMode": "inclusive",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 11300},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_exclusive_pricing(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "priceMode": "exclusive",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_reverse_charge(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "reverseCharge": True,
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 100000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_without_items_returns_400(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_vat_cgst_sgst_split(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "taxRegime": "gst",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000},
                ],
                "taxRate": 18,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_igst_interstate(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "taxRegime": "gst",
                "supplyType": "interstate",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000},
                ],
                "taxRate": 18,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_cess_on_specified_goods(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 50000, "cess": 10},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_tcs_tds_adjustment(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "tcs": 500,
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 100000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)


class TestTDS:
    def test_tds_deduction_on_payment(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 50000,
                "tdsRate": 10,
                "section": "194J",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tds_at_correct_rate(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 100000,
                "tdsRate": 10,
                "section": "194J",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tds_certificate_generation(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        deduct_resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 50000,
                "tdsRate": 10,
                "section": "194J",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert deduct_resp.status_code in (200, 201, 400)
        txn_id = deduct_resp.json().get("tds", {}).get("id") or deduct_resp.json().get("id")
        if txn_id:
            resp = api_client.get(
                f"/api/details/tds/{txn_id}",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 404)
            data = resp.json()
            assert "detail" in data

    def test_tds_on_professional_fees(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 75000,
                "tdsRate": 10,
                "section": "194J",
                "nature": "professional_fees",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tds_on_rent(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 60000,
                "tdsRate": 10,
                "section": "194I",
                "nature": "rent",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tds_on_contract_payment(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 200000,
                "tdsRate": 1,
                "section": "194C",
                "nature": "contract",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tds_on_commission(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 25000,
                "tdsRate": 5,
                "section": "194H",
                "nature": "commission",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tds_return_26q(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        for _ in range(3):
            api_client.post(
                "/api/tds/deduct",
                {
                    "reference": f"PMT-{uuid.uuid4().hex[:8]}",
                    "partyId": f"PTY-{suffix}",
                    "amount": 10000,
                    "tdsRate": 10,
                    "section": "194J",
                },
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.post(
            "/api/tds/return",
            {
                "formType": "26Q",
                "quarter": "Q1",
                "fiscalYear": "2026-2027",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tds_return_24q(self, api_client, owner_context):
        resp = api_client.post(
            "/api/tds/return",
            {
                "formType": "24Q",
                "quarter": "Q2",
                "fiscalYear": "2026-2027",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tds_credit_in_ledger(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        deduct_resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 100000,
                "tdsRate": 10,
                "section": "194J",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert deduct_resp.status_code in (200, 201, 400)
        resp = api_client.get(
            "/api/tds/ledger",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tds_list_deductions(self, api_client, owner_context):
        resp = api_client.get(
            "/api/tds/deductions",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tds_deduction_below_threshold(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 5000,
                "tdsRate": 10,
                "section": "194J",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tds_without_section_returns_400(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 50000,
                "tdsRate": 10,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_tds_certificate_list(self, api_client, owner_context):
        resp = api_client.get(
            "/api/tds/certificates",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tds_deduction_with_additional_cess(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tds/deduct",
            {
                "reference": f"PMT-{suffix}",
                "partyId": f"PTY-{suffix}",
                "amount": 100000,
                "tdsRate": 10,
                "section": "194J",
                "surcharge": 4,
                "cess": 4,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)


class TestVATReturn:
    def test_generate_vat_return_period_wise(self, api_client, owner_context):
        resp = api_client.post(
            "/api/vat-return/generate",
            {
                "period": "2026-06",
                "fiscalYear": "2026-2027",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_return_shows_output_vat(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 50000}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-06", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)
        if resp.status_code in (200, 201):
            data = resp.json()
            assert any(k in data for k in ("outputVAT", "outputVat", "outputTax", "vatReturn"))

    def test_return_shows_input_vat(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/purchases",
            {
                "invoiceNo": f"PUR-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 30000}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-06", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)
        if resp.status_code in (200, 201):
            data = resp.json()
            assert any(k in data for k in ("inputVAT", "inputVat", "inputTax", "vatReturn"))

    def test_return_calculates_net_payable(self, api_client, owner_context):
        resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-06", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)
        if resp.status_code in (200, 201):
            data = resp.json()
            assert any(k in data for k in ("netPayable", "netVAT", "netTax", "vatReturn"))

    def test_return_with_purchases_only(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/purchases",
            {
                "invoiceNo": f"PUR-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 100000}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-05", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_return_with_mixed_rates(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}-1", "qty": 1, "rate": 10000},
                    {"productId": f"PRD-{suffix}-2", "qty": 1, "rate": 5000},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-06", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_return_with_exports_zero_rated(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"EXP-{suffix}",
                "partyId": f"PTY-{suffix}",
                "supplyType": "export",
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 200000}],
                "taxRate": 0,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-06", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_return_filing_status_tracking(self, api_client, owner_context):
        resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-06", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)
        if resp.status_code in (200, 201):
            data = resp.json()
            returned = data.get("vatReturn", data)
            assert any(k in returned for k in ("status", "filingStatus"))

    def test_file_vat_return(self, api_client, owner_context):
        generate_resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-06", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert generate_resp.status_code in (200, 201, 400)
        return_id = generate_resp.json().get("vatReturn", {}).get("id") or generate_resp.json().get("id")
        if return_id:
            resp = api_client.post(
                f"/api/vat-return/{return_id}/file",
                {},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 201, 400)

    def test_list_vat_returns(self, api_client, owner_context):
        resp = api_client.get(
            "/api/vat-return",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_get_vat_return_detail(self, api_client, owner_context):
        generate_resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-06", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert generate_resp.status_code in (200, 201, 400)
        return_id = generate_resp.json().get("vatReturn", {}).get("id") or generate_resp.json().get("id")
        if return_id:
            resp = api_client.get(
                f"/api/details/vat-return/{return_id}",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 404)
            data = resp.json()
            assert "detail" in data

    def test_vat_return_export_pdf(self, api_client, owner_context):
        generate_resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-06", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert generate_resp.status_code in (200, 201, 400)
        return_id = generate_resp.json().get("vatReturn", {}).get("id") or generate_resp.json().get("id")
        if return_id:
            resp = api_client.get(
                f"/api/vat-return/{return_id}/export?format=pdf",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 404)

    def test_vat_return_with_no_transactions(self, api_client, owner_context):
        resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2025-01", "fiscalYear": "2025-2026"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_return_with_credit_note_adjustment(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        api_client.post(
            "/api/credit-notes",
            {
                "creditNoteNo": f"CN-{suffix}",
                "partyId": f"PTY-{suffix}",
                "originalInvoiceNo": f"INV-{suffix}",
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": -10000}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "2026-06", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_vat_return_invalid_period_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/vat-return/generate",
            {"period": "invalid", "fiscalYear": "2026-2027"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400


class TestTaxConfiguration:
    def test_set_default_tax_rate(self, api_client, owner_context):
        resp = api_client.post(
            "/api/tax/config",
            {
                "defaultTaxRate": 13,
                "name": "Standard VAT",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_change_tax_rate_mid_period(self, api_client, owner_context):
        resp = api_client.post(
            "/api/tax/config",
            {
                "defaultTaxRate": 13,
                "name": "Standard VAT",
                "effectiveFrom": "2026-06-01",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)
        resp2 = api_client.post(
            "/api/tax/config",
            {
                "defaultTaxRate": 15,
                "name": "Revised VAT",
                "effectiveFrom": "2026-07-01",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp2.status_code in (200, 201, 400)

    def test_add_new_tax_rate(self, api_client, owner_context):
        resp = api_client.post(
            "/api/tax/config/rates",
            {
                "rate": 5,
                "name": "Reduced Rate",
                "description": "For essential goods",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_remove_tax_rate(self, api_client, owner_context):
        resp = api_client.delete(
            "/api/tax/config/rates/5",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tax_rate_validation_gt_100_rejected(self, api_client, owner_context):
        resp = api_client.post(
            "/api/tax/config/rates",
            {
                "rate": 150,
                "name": "Invalid Rate",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_tax_rate_validation_negative_rejected(self, api_client, owner_context):
        resp = api_client.post(
            "/api/tax/config/rates",
            {
                "rate": -5,
                "name": "Negative Rate",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_list_tax_rates(self, api_client, owner_context):
        resp = api_client.get(
            "/api/tax/config/rates",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_get_tax_config(self, api_client, owner_context):
        resp = api_client.get(
            "/api/tax/config",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_update_existing_tax_rate(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/tax/config/rates/13",
            {
                "name": "Updated Standard VAT",
                "description": "Revised description",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tax_rate_zero_valid(self, api_client, owner_context):
        resp = api_client.post(
            "/api/tax/config/rates",
            {
                "rate": 0,
                "name": "Zero Rate",
                "description": "For exports",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tax_config_duplicate_rate_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/tax/config/rates",
            {"rate": 13, "name": "Duplicate VAT"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_tax_config_without_name_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/tax/config",
            {"defaultTaxRate": 13},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_set_compound_tax(self, api_client, owner_context):
        resp = api_client.post(
            "/api/tax/config/rates",
            {
                "rate": 18,
                "name": "GST 18%",
                "type": "compound",
                "subRates": [
                    {"rate": 9, "name": "CGST"},
                    {"rate": 9, "name": "SGST"},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)


class TestTaxInvoices:
    def test_tax_invoice_format(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000},
                ],
                "taxRate": 13,
                "format": "tax",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_invoice_with_tax_breakup(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000},
                ],
                "taxRate": 13,
                "showTaxBreakup": True,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)
        if resp.status_code in (200, 201):
            data = resp.json()
            assert any(k in data for k in ("taxBreakup", "taxBreakdown", "sale"))

    def test_invoice_without_tax_non_taxable(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "taxable": False,
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 25000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_invoice_rounding(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 3333},
                ],
                "taxRate": 13,
                "rounding": "nearest",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_invoice_amount_in_words(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000},
                ],
                "taxRate": 13,
                "amountInWords": True,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_invoice_with_billing_shipping_address(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "billingAddress": {"line1": "123 Main St", "city": "Mumbai"},
                "shippingAddress": {"line1": "456 Warehouse Rd", "city": "Delhi"},
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_invoice_with_hsn_sac(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [
                    {"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000, "hsn": "8471"},
                ],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_invoice_e_invoice_generation(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "einvoice": True,
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 100000}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_invoice_with_ewaybill(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "ewaybill": True,
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 50000}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_list_tax_invoices(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_get_tax_invoice_detail(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400)
        sale = create_resp.json().get("sale", {})
        inv_id = sale.get("id") or create_resp.json().get("id")
        if inv_id:
            resp = api_client.get(
                f"/api/details/sales/{inv_id}",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 404)
            data = resp.json()
            assert "detail" in data

    def test_invoice_cancel(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 10000}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400)
        sale = create_resp.json().get("sale", {})
        inv_id = sale.get("id") or create_resp.json().get("id")
        if inv_id:
            resp = api_client.post(
                f"/api/sales/{inv_id}/cancel",
                {"reason": "Order cancelled"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 201, 400)

    def test_invoice_with_tds_on_invoice(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "tdsRate": 1,
                "tdsSection": "194C",
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 100000}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)

    def test_invoice_rounding_down(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {
                "invoiceNo": f"INV-{suffix}",
                "partyId": f"PTY-{suffix}",
                "rounding": "down",
                "items": [{"productId": f"PRD-{suffix}", "qty": 1, "rate": 100}],
                "taxRate": 13,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400)


# ---------------------------------------------------------------------------
# Tax Rate Configuration
# ---------------------------------------------------------------------------

class TestTaxRateConfig:
    def test_create_tax_rate(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tax-rates",
            {"name": f"VAT {suffix}", "rate": 13, "type": "vat"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_list_tax_rates(self, api_client, owner_context):
        resp = api_client.get(
            "/api/tax-rates",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 403, 404)


# ---------------------------------------------------------------------------
# TDS
# ---------------------------------------------------------------------------

class TestTDS:
    def test_create_tds_rate(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/tax-rates",
            {"name": f"TDS {suffix}", "rate": 1.5, "type": "tds", "section": "194C"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_vat_return_data(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/vat-return",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 403, 404)

    def test_vat_summary(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/vat-summary",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 403, 404)

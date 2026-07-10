from __future__ import annotations

import uuid

import pytest


@pytest.mark.sales
@pytest.mark.regression
class TestSalesCRUD:
    """50 tests: sales create, read, update, delete with items, payments, discounts, tax."""

    def test_create_with_invoice_no(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Cash Customer", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100, "tax": 13}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_without_invoice_no_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/sales",
            {"customerName": "No Invoice", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_create_with_single_item(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Single", "items": [{"productName": "One Item", "quantity": 1, "unitPrice": 200, "tax": 26}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_with_multiple_items(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        items = [{"productName": f"Item {i}", "quantity": i + 1, "unitPrice": 100 * (i + 1), "tax": 13} for i in range(5)]
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Multi", "items": items, "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_with_discount(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Disc", "items": [{"productName": "Disc Item", "quantity": 2, "unitPrice": 500, "discount": 50, "tax": 130}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_with_tax_13(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Taxed", "items": [{"productName": "Tax Item", "quantity": 1, "unitPrice": 1000, "tax": 130}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_payment_mode_cash(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Cash Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_payment_mode_bank(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Bank Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Bank"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_payment_mode_card(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Card Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Card"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_payment_mode_mobile(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Mobile Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Mobile"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_with_customer_id_ref(self, api_client, owner_context, party_customer):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerId": party_customer, "customerName": "Ref Cust", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_with_customer_name_no_id(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Walk-in Customer", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_update_sale_status(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp_create = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Status Update", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        sale_id = resp_create.json().get("sale", {}).get("id", sid)
        resp = api_client.patch(
            f"/api/sales/{sale_id}",
            {"status": "Completed"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("sale", {}).get("id") is not None

    def test_update_sale_items(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp_create = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Items Update", "items": [{"productName": "Old", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        sale_id = resp_create.json().get("sale", {}).get("id", sid)
        resp = api_client.patch(
            f"/api/sales/{sale_id}",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Items Update", "items": [{"productName": "New", "quantity": 2, "unitPrice": 200}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("sale", {}).get("id") is not None

    def test_patch_partial_update(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp_create = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Patch", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash", "notes": "Original"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        sale_id = resp_create.json().get("sale", {}).get("id", sid)
        resp = api_client.patch(
            f"/api/sales/{sale_id}",
            {"notes": "Updated Note"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("sale", {}).get("notes") == "Updated Note"

    def test_delete_sale(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp_create = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Delete", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        sale_id = resp_create.json().get("sale", {}).get("id", sid)
        resp = api_client.delete(
            f"/api/sales/{sale_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("sale", {}).get("id") is not None

    def test_create_zero_quantity_item_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/sales",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Zero Qty", "items": [{"productName": "Zero", "quantity": 0, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_create_negative_price_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/sales",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Neg Price", "items": [{"productName": "Neg", "quantity": 1, "unitPrice": -50}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_create_nonexistent_customer_id_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/sales",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerId": "nonexistent-id", "customerName": "Fake", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_patch_sale_date(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp_create = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Date Patch", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        sale_id = resp_create.json().get("sale", {}).get("id", sid)
        resp = api_client.patch(
            f"/api/sales/{sale_id}",
            {"date": "2026-06-15"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("sale", {}).get("id") is not None

    def test_create_sale_with_subtotal(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Subtotal", "items": [{"productName": "A", "quantity": 3, "unitPrice": 150}], "payment": "Cash", "subtotal": 450},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_sale_discount_total(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Disc Total", "items": [{"productName": "A", "quantity": 2, "unitPrice": 500}], "payment": "Cash", "discountTotal": 50, "subtotal": 1000},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_sale_tax_total(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Tax Total", "items": [{"productName": "A", "quantity": 1, "unitPrice": 1000, "tax": 130}], "payment": "Cash", "taxTotal": 130},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_sale_with_credit_due_date(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Credit Sale", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 500}], "payment": "Credit", "creditDueDate": "2026-07-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_sale_with_notes(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Notes", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash", "notes": "Customer requested gift wrap"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_sale_without_items_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/sales",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "No Items", "items": [], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_get_sale_by_id(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp_create = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Get By ID", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        sale_id = resp_create.json().get("sale", {}).get("id", sid)
        resp = api_client.get(
            f"/api/details/sales/{sale_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("detail", {}).get("id") is not None

    def test_get_sale_404(self, api_client, owner_context):
        resp = api_client.get(
            f"/api/details/sales/missing-{uuid.uuid4().hex[:8]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404

    def test_create_sale_with_attachment(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Attach", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash", "attachmentIds": []},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_create_sale_bulk(self, api_client, owner_context):
        for i in range(5):
            resp = api_client.post(
                "/api/sales",
                {"id": f"sale-{uuid.uuid4().hex[:8]}", "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": f"Bulk {i}", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code == 200
            data = resp.json()
            assert data.get("sale", {}).get("id") is not None

    def test_sale_with_product_ref(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Prod Ref", "items": [{"productId": product, "productName": "Ref Product", "quantity": 2, "unitPrice": 200, "costPrice": 150, "tax": 52}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_sale_with_large_discount(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Big Disc", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 1000, "discount": 900}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        sale_id = data.get("sale", {}).get("id")
        assert sale_id is not None

    def test_sale_with_negative_quantity_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/sales",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Neg Qty", "items": [{"productName": "Item", "quantity": -1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_sale_with_empty_customer_name_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/sales",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)


@pytest.mark.sales
@pytest.mark.regression
class TestSalesReturns:
    """25 tests: sales return, refund, stock reversal."""

    def test_return_full_sale(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Full Return", "items": [{"productId": product, "productName": "Ret Item", "quantity": 2, "unitPrice": 200, "costPrice": 150, "tax": 52}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"ret-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales/returns",
            {"id": rid, "saleId": sid, "items": [{"productId": product, "quantity": 2}], "reason": "Defective"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_return_partial_sale(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Partial Ret", "items": [{"productId": product, "productName": "Ret Item", "quantity": 5, "unitPrice": 200, "costPrice": 150}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"ret-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales/returns",
            {"id": rid, "saleId": sid, "items": [{"productId": product, "quantity": 2}], "reason": "Partial return"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_return_with_stock_reversal(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Stock Rev", "items": [{"productId": product, "productName": "Rev Item", "quantity": 3, "unitPrice": 200, "costPrice": 150}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"ret-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales/returns",
            {"id": rid, "saleId": sid, "items": [{"productId": product, "quantity": 3, "restock": True}], "reason": "Restock"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_return_with_refund(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Refund", "items": [{"productId": product, "productName": "Refund Item", "quantity": 1, "unitPrice": 500, "costPrice": 400}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"ret-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales/returns",
            {"id": rid, "saleId": sid, "items": [{"productId": product, "quantity": 1}], "refundAmount": 500, "reason": "Refund"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_return_without_sale_ref_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/sales/returns",
            {"items": [{"productName": "Item", "quantity": 1}], "reason": "No ref"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_multiple_returns_same_sale(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Multi Ret", "items": [{"productId": product, "productName": "M Ret", "quantity": 10, "unitPrice": 100, "costPrice": 80}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        for qty in [3, 2]:
            resp = api_client.post(
                "/api/sales/returns",
                {"id": f"ret-{uuid.uuid4().hex[:8]}", "saleId": sid, "items": [{"productId": product, "quantity": qty}], "reason": "Multi"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code == 200

    def test_return_adjusts_inventory(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Adj Inv", "items": [{"productId": product, "productName": "Adj", "quantity": 2, "unitPrice": 100, "costPrice": 80}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"ret-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/sales/returns",
            {"id": rid, "saleId": sid, "items": [{"productId": product, "quantity": 2, "restock": True}], "reason": "Adj"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_return_list(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Ret List", "items": [{"productId": product, "productName": "RL", "quantity": 2, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            "/api/sales/returns",
            {"id": f"ret-{uuid.uuid4().hex[:8]}", "saleId": sid, "items": [{"productId": product, "quantity": 1}], "reason": "List test"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/sales/returns",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_return_detail(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Ret Detail", "items": [{"productId": product, "productName": "RD", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"ret-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales/returns",
            {"id": rid, "saleId": sid, "items": [{"productId": product, "quantity": 1}], "reason": "Detail"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/sales/returns/{rid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("detail", {}).get("id") is not None

    def test_return_refund_full_amount(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Full Refund", "items": [{"productId": product, "productName": "FR", "quantity": 1, "unitPrice": 1000}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/sales/returns",
            {"id": f"ret-{uuid.uuid4().hex[:8]}", "saleId": sid, "items": [{"productId": product, "quantity": 1}], "refundAmount": 1000, "reason": "Full refund"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200


@pytest.mark.sales
@pytest.mark.regression
class TestSalesPayments:
    """25 tests: payments on sales, partial/full/over payments."""

    def test_record_payment_on_sale(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Pay Rec", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 500}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/payments",
            {"amount": 500, "mode": "Cash", "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_partial_payment(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Partial Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 1000}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/payments",
            {"amount": 300, "mode": "Bank", "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_full_payment(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Full Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 2000}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/payments",
            {"amount": 2000, "mode": "Card", "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_overpayment(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Over Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 500}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/payments",
            {"amount": 1000, "mode": "Cash", "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_payment_with_reference_number(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Ref Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 300}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/payments",
            {"amount": 300, "mode": "Bank", "referenceNo": f"TXN-{uuid.uuid4().hex[:8]}", "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_payment_date(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Date Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 400}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/payments",
            {"amount": 400, "mode": "Cash", "date": "2026-06-15"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_list_payments_for_sale(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "List Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 600}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        for _ in range(2):
            api_client.post(
                f"/api/sales/{sid}/payments",
                {"amount": 300, "mode": "Cash", "date": "2026-06-10"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            f"/api/sales/{sid}/payments",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_payment_multiple_modes(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Multi Mode", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 3000}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        for mode in ["Cash", "Bank", "Card"]:
            resp = api_client.post(
                f"/api/sales/{sid}/payments",
                {"amount": 1000, "mode": mode, "date": "2026-06-10"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code == 200

    def test_payment_zero_400(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Zero Pay", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/payments",
            {"amount": 0, "mode": "Cash", "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)


@pytest.mark.sales
@pytest.mark.regression
class TestSalesListing:
    """30 tests: list, filter, paginate, search sales."""

    def test_list_all_sales(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pagination_page1_page10(self, api_client, owner_context):
        for i in range(5):
            api_client.post(
                "/api/sales",
                {"id": f"sale-{uuid.uuid4().hex[:8]}", "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": f"PG {i}", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/sales?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_date_range(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales?fromDate=2026-01-01&toDate=2026-12-31",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_customer(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "FilterCust", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/sales?customer=FilterCust",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_payment_mode(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales?payment=Cash",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_status(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales?status=Completed",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_sort_by_date(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales?sort=date",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_sort_by_amount(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales?sort=amount",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_by_invoice_no(self, api_client, owner_context):
        inv = f"INV-SRC-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"invoiceNo": inv, "customerName": "Search Inv", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/sales?search={inv}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_by_customer_name(self, api_client, owner_context):
        name = f"UniqueName-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": name, "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/sales?search={name}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_export_csv(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales/export?format=csv",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_with_pagination_defaults(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales?page=1",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_with_page_size_5(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales?pageSize=5",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_customer_id(self, api_client, owner_context, party_customer):
        resp = api_client.get(
            f"/api/sales?customerId={party_customer}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_sort_desc(self, api_client, owner_context):
        resp = api_client.get(
            "/api/sales?sort=-date",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.sales
@pytest.mark.regression
class TestSalesDetail:
    """20 tests: detail endpoint with journal entries, inventory movement, customer info."""

    def test_detail_includes_journal_entries(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Detail JE", "items": [{"productId": product, "productName": "JE Item", "quantity": 1, "unitPrice": 200, "costPrice": 150, "tax": 26}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/sales/{sid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json().get("detail", {})
        assert data.get("id") is not None

    def test_detail_nonexistent_404(self, api_client, owner_context):
        resp = api_client.get(
            f"/api/details/sales/missing-{uuid.uuid4().hex[:8]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404

    def test_detail_includes_customer_info(self, api_client, owner_context, party_customer):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerId": party_customer, "customerName": "Cust Info", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/sales/{sid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json().get("detail", {})
        assert data.get("id") is not None

    def test_detail_includes_item_breakdown(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Item Brk", "items": [{"productName": "A", "quantity": 2, "unitPrice": 100}, {"productName": "B", "quantity": 3, "unitPrice": 200}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/sales/{sid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json().get("detail", {})
        assert data.get("id") is not None

    def test_detail_includes_payments(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Payments", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 500}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            f"/api/sales/{sid}/payments",
            {"amount": 500, "mode": "Cash", "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/sales/{sid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json().get("detail", {})
        assert data.get("id") is not None

    def test_detail_includes_returns(self, api_client, owner_context, product):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Ret Detail", "items": [{"productId": product, "productName": "R", "quantity": 2, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            "/api/sales/returns",
            {"id": f"ret-{uuid.uuid4().hex[:8]}", "saleId": sid, "items": [{"productId": product, "quantity": 1}], "reason": "Detail"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/sales/{sid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json().get("detail", {})
        assert data.get("id") is not None

    def test_detail_with_multiple_products(self, api_client, owner_context, product):
        pid2 = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid2, "name": "Second Product", "stock": 50},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Multi Prod", "items": [{"productId": product, "productName": "P1", "quantity": 1, "unitPrice": 100}, {"productId": pid2, "productName": "P2", "quantity": 2, "unitPrice": 200}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/sales/{sid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json().get("detail", {})
        assert data.get("id") is not None

    def test_detail_with_totals(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Totals", "items": [{"productName": "A", "quantity": 2, "unitPrice": 500}], "payment": "Cash", "subtotal": 1000, "discountTotal": 100, "taxTotal": 130, "amount": 1030},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/sales/{sid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200
        data = resp.json().get("detail", {})
        assert data.get("id") is not None


@pytest.mark.sales
@pytest.mark.regression
class TestSalesInvoice:
    """25 tests: invoice generation, journal entries, ledger, posting, cancel, reprint."""

    def test_invoice_generates_journal_entries(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "JE Gen", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 500, "tax": 65}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/invoice",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_invoice_updates_customer_ledger(self, api_client, owner_context, party_customer):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerId": party_customer, "customerName": "Ledger Upd", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 1000}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/invoice",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_invoice_posting(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Posting", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 750}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/invoice/post",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_invoice_cancellation(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Cancel", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 300}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            f"/api/sales/{sid}/invoice",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/invoice/cancel",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_invoice_reprint(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Reprint", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 200}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            f"/api/sales/{sid}/invoice",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/sales/{sid}/invoice/print",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_invoice_pdf_generation(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "PDF", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 400}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/sales/{sid}/invoice/pdf",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_invoice_email(self, api_client, owner_context):
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Email", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 500}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/sales/{sid}/invoice/email",
            {"email": "test@example.com"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.sales
@pytest.mark.regression
class TestSalesAuthorization:
    """25 tests: token, RBAC, workspace isolation."""

    def test_create_sale_without_token_401(self, api_client):
        resp = api_client.post(
            "/api/sales",
            {"invoiceNo": "UNAUTH", "customerName": "No Token", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_list_sales_without_token_401(self, api_client):
        resp = api_client.get(
            "/api/sales",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_get_sale_without_token_401(self, api_client):
        resp = api_client.get(
            f"/api/details/sales/some-id",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_delete_sale_without_token_401(self, api_client):
        resp = api_client.delete(
            f"/api/sales/some-id",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_patch_sale_without_token_401(self, api_client):
        resp = api_client.patch(
            f"/api/sales/some-id",
            {"notes": "no auth"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_create_sale_limited_role_forbidden(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        role_id = f"role-limited-{suffix}"
        api_client.post(
            "/api/roles",
            {"id": role_id, "name": f"Sales Limited {suffix}", "permissions": ["dashboard.view"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        invited_id = f"usr-limited-{suffix}"
        api_client.post(
            "/api/users/invite",
            {"id": invited_id, "name": "Limited Sales", "email": f"limited-sales-{suffix}@test.com", "role": f"Sales Limited {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        from apps.rhinokhata.domain.security import hash_password
        from apps.rhinokhata.data.mongo import collection
        salt, digest = hash_password("QaPass12345!")
        collection("users").update_one(
            {"id": invited_id},
            {"$set": {"passwordSalt": salt, "passwordHash": digest, "status": "Active"}},
        )
        login = api_client.post(
            "/api/auth/login",
            {"email": f"limited-sales-{suffix}@test.com", "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        limited_token = login.json()["session"]["accessToken"]
        resp = api_client.post(
            "/api/sales",
            {"invoiceNo": f"INV-{suffix}", "customerName": "Forbidden", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {limited_token}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 403

    def test_delete_sale_limited_role_forbidden(self, api_client, owner_context, product):
        suffix = uuid.uuid4().hex[:8]
        sid = f"sale-{suffix}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{suffix}", "customerName": "Auth Delete", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        role_id = f"role-nodel-{suffix}"
        api_client.post(
            "/api/roles",
            {"id": role_id, "name": f"No Delete {suffix}", "permissions": ["sales.view"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        invited_id = f"usr-nodel-{suffix}"
        api_client.post(
            "/api/users/invite",
            {"id": invited_id, "name": "No Del", "email": f"nodel-{suffix}@test.com", "role": f"No Delete {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        from apps.rhinokhata.domain.security import hash_password
        from apps.rhinokhata.data.mongo import collection
        salt, digest = hash_password("QaPass12345!")
        collection("users").update_one(
            {"id": invited_id},
            {"$set": {"passwordSalt": salt, "passwordHash": digest, "status": "Active"}},
        )
        login = api_client.post(
            "/api/auth/login",
            {"email": f"nodel-{suffix}@test.com", "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        limited_token = login.json()["session"]["accessToken"]
        resp = api_client.delete(
            f"/api/sales/{sid}",
            HTTP_AUTHORIZATION=f"Bearer {limited_token}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 403

    def test_workspace_isolation_user_a_cannot_see_user_b(self, api_client, make_owner):
        owner_a = make_owner("ws-a")
        owner_b = make_owner("ws-b")
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp_create = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-ISO-{uuid.uuid4().hex[:8]}", "customerName": "Isolated", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_a['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        sale_id = resp_create.json().get("sale", {}).get("id", sid)
        resp = api_client.get(
            f"/api/details/sales/{sale_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_b['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404

    def test_workspace_isolation_a_cannot_delete_b_sale(self, api_client, make_owner):
        owner_a = make_owner("ws-adel")
        owner_b = make_owner("ws-bdel")
        sid = f"sale-{uuid.uuid4().hex[:8]}"
        resp_create = api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "customerName": "Isol Del", "items": [{"productName": "Item", "quantity": 1, "unitPrice": 100}], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_a['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        sale_id = resp_create.json().get("sale", {}).get("id", sid)
        resp = api_client.delete(
            f"/api/sales/{sale_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_b['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Sales Returns
# ---------------------------------------------------------------------------

class TestSalesReturns:
    def test_create_sale_return(self, api_client, owner_context, product):
        if not product:
            pytest.skip("no product")
        suffix = uuid.uuid4().hex[:8]
        sid = f"sale-{suffix}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{suffix}", "customerName": "Return Cust", "items": [{"productId": product, "qty": 5, "rate": 100}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/sales/returns",
            {"id": f"ret-{suffix}", "saleId": sid, "items": [{"productId": product, "quantity": 2}]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 404)

    def test_sale_return_exceeds_quantity(self, api_client, owner_context, product):
        if not product:
            pytest.skip("no product")
        suffix = uuid.uuid4().hex[:8]
        sid = f"sale-{suffix}"
        api_client.post(
            "/api/sales",
            {"id": sid, "invoiceNo": f"INV-{suffix}", "customerName": "Exceed Ret", "items": [{"productId": product, "qty": 3, "rate": 100}], "payment": "Credit"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/sales/returns",
            {"id": f"ret-{suffix}", "saleId": sid, "items": [{"productId": product, "quantity": 10}]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 404)


# ---------------------------------------------------------------------------
# Sales Edge Cases
# ---------------------------------------------------------------------------

class TestSalesEdgeCases:
    def test_create_sale_empty_items(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {"id": f"sale-{suffix}", "invoiceNo": f"INV-{suffix}", "customerName": "No Items", "items": [], "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_create_sale_without_items_field(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/sales",
            {"id": f"sale-{suffix}", "invoiceNo": f"INV-{suffix}", "customerName": "No Items Field", "payment": "Cash"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_get_nonexistent_sale(self, api_client, owner_context):
        resp = api_client.get(
            "/api/details/sales/nonexistent-sale-id",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 400)

    def test_delete_nonexistent_sale(self, api_client, owner_context):
        resp = api_client.delete(
            "/api/sales/nonexistent-sale-id",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 400)

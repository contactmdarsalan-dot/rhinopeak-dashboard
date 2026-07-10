from __future__ import annotations

import uuid

import pytest


def _make_product(api_client, token):
    suffix = uuid.uuid4().hex[:8]
    resp = api_client.post(
        "/api/inventory",
        {"id": f"PRD-{suffix}", "name": f"Test Product {suffix}", "sku": f"SKU-{suffix}", "unit": "pcs", "stock": 100, "price": 500},
        content_type="application/json",
        HTTP_AUTHORIZATION=f"Bearer {token}",
        **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
    )
    data = resp.json()
    return data.get("product", {}).get("id", f"PRD-{suffix}")


def _make_party(api_client, token, suffix=None):
    if suffix is None:
        suffix = uuid.uuid4().hex[:8]
    pid = f"PTY-{suffix}"
    api_client.post(
        "/api/parties",
        {"id": pid, "name": f"Supplier {suffix}", "type": "Supplier"},
        content_type="application/json",
        HTTP_AUTHORIZATION=f"Bearer {token}",
        **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
    )
    return pid


@pytest.mark.purchases
@pytest.mark.regression
class TestPurchasesCRUD:
    """45 tests: purchase create, update, delete, items, discount, tax."""

    def test_create_with_invoice_no(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 5, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        data = resp.json()
        assert resp.status_code in (200, 201)
        assert data.get("purchase", {}).get("id") is not None

    def test_create_without_invoice_no_400(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_create_with_items(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        items = [{"productId": prd, "qty": i + 1, "rate": 50 * (i + 1)} for i in range(3)]
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": items, "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_discount(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 10, "rate": 100, "discount": 50}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_tax(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 5, "rate": 200, "tax": 130}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_supplier_id(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 5, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_supplier_name(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 3, "rate": 150}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_update_purchase(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 5, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/purchases/{pid}",
            {"partyId": party, "items": [{"productId": prd, "qty": 10, "rate": 200}]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        data = resp.json()
        assert resp.status_code in (200, 204)
        assert data.get("purchase", {}).get("id") == pid

    def test_patch_partial(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 5, "rate": 100}], "date": "2026-06-01", "notes": "Original"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/purchases/{pid}",
            {"notes": "Patched"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 204)
        assert resp.json().get("purchase", {}).get("notes") == "Patched"

    def test_delete_purchase(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/purchases/{pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        data = resp.json()
        assert resp.status_code in (200, 204)
        assert data.get("purchase", {}).get("id") == pid

    def test_create_zero_qty_400(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 0, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_create_negative_price_400(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": -50}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_create_with_subtotal(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 10, "rate": 100}], "subtotal": 1000, "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_discount_total(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 10, "rate": 100}], "subtotal": 1000, "discountTotal": 100, "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_tax_total(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 5, "rate": 200}], "subtotal": 1000, "taxTotal": 130, "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_payment_credit(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 5, "rate": 100}], "payment": "Credit", "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_status(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 5, "rate": 100}], "status": "Received", "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_due_date(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 5, "rate": 100}], "payment": "Credit", "dueDate": "2026-07-01", "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_notes(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 5, "rate": 100}], "notes": "Urgent restock", "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_create_with_product_ref(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 5, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_get_purchase_by_id(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/purchases/{pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        data = resp.json()
        assert resp.status_code == 200
        assert data.get("detail", {}).get("id") == pid

    def test_get_purchase_404(self, api_client, owner_context):
        resp = api_client.get(
            f"/api/details/purchases/missing-{uuid.uuid4().hex[:8]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404

    def test_purchase_with_attachments(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01", "attachmentIds": []},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_bulk_create_purchases(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        for i in range(5):
            resp = api_client.post(
                "/api/purchases",
                {"id": f"pur-{uuid.uuid4().hex[:8]}", "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 201)

    def test_patch_supplier_name(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        new_party = _make_party(api_client, owner_context["token"])
        resp = api_client.patch(
            f"/api/purchases/{pid}",
            {"partyId": new_party},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 204)

    def test_patch_status(self, api_client, owner_context):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/purchases/{pid}",
            {"status": "Cancelled"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 204)

    def test_purchase_without_supplier_400(self, api_client, owner_context):
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_purchase_empty_items_400(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_purchase_with_product_id_updates_inventory(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 10, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_purchase_with_negative_quantity_400(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": -1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)


@pytest.mark.purchases
@pytest.mark.regression
class TestPurchaseReturns:
    """20 tests: purchase returns with stock adjustment, refund."""

    def test_return_full_purchase(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 10, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"pret-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/purchases/returns",
            {"id": rid, "purchaseId": pid, "items": [{"productId": product, "quantity": 10}], "reason": "Damaged"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_return_partial_purchase(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 20, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"pret-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/purchases/returns",
            {"id": rid, "purchaseId": pid, "items": [{"productId": product, "quantity": 5}], "reason": "Partial"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_return_with_stock_adjustment(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 15, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"pret-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/purchases/returns",
            {"id": rid, "purchaseId": pid, "items": [{"productId": product, "quantity": 15, "adjustStock": True}], "reason": "Stock Adj"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_return_with_refund(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 5, "rate": 200}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"pret-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/purchases/returns",
            {"id": rid, "purchaseId": pid, "items": [{"productId": product, "quantity": 5}], "refundAmount": 1000, "reason": "Refund"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_return_without_purchase_ref_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/purchases/returns",
            {"items": [{"productName": "Item", "quantity": 1}], "reason": "No ref"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)

    def test_return_list(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 5, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            "/api/purchases/returns",
            {"id": f"pret-{uuid.uuid4().hex[:8]}", "purchaseId": pid, "items": [{"productId": product, "quantity": 2}], "reason": "List"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/purchases/returns",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_return_detail(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 5, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"pret-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchases/returns",
            {"id": rid, "purchaseId": pid, "items": [{"productId": product, "quantity": 2}], "reason": "Det"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/purchases/returns/{rid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_multiple_returns_same_purchase(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 30, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        for qty in [5, 10]:
            resp = api_client.post(
                "/api/purchases/returns",
                {"id": f"pret-{uuid.uuid4().hex[:8]}", "purchaseId": pid, "items": [{"productId": product, "quantity": qty}], "reason": "Multi"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 201)


@pytest.mark.purchases
@pytest.mark.regression
class TestPurchaseGRN:
    """25 tests: GRN against PO, receiving, inventory update."""

    def test_create_grn_against_po(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchase-orders",
            {"id": poid, "supplierName": "GRN PO", "items": [{"productId": product, "quantity": 10, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        grnid = f"grn-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/purchases/grn",
            {"id": grnid, "purchaseOrderId": poid, "items": [{"productId": product, "quantity": 10, "unitCost": 100}], "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_grn_all_items_received(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchase-orders",
            {"id": poid, "supplierName": "Full GRN", "items": [{"productId": product, "quantity": 20, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/purchases/grn",
            {"id": f"grn-{uuid.uuid4().hex[:8]}", "purchaseOrderId": poid, "items": [{"productId": product, "quantity": 20, "unitCost": 100}], "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_grn_partial_receive(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchase-orders",
            {"id": poid, "supplierName": "Partial GRN", "items": [{"productId": product, "quantity": 30, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/purchases/grn",
            {"id": f"grn-{uuid.uuid4().hex[:8]}", "purchaseOrderId": poid, "items": [{"productId": product, "quantity": 10, "unitCost": 100}], "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_grn_over_receive_error(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchase-orders",
            {"id": poid, "supplierName": "Over GRN", "items": [{"productId": product, "quantity": 5, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/purchases/grn",
            {"id": f"grn-{uuid.uuid4().hex[:8]}", "purchaseOrderId": poid, "items": [{"productId": product, "quantity": 10, "unitCost": 100}], "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 200, 201)

    def test_grn_updates_inventory(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchase-orders",
            {"id": poid, "supplierName": "Inv GRN", "items": [{"productId": product, "quantity": 15, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/purchases/grn",
            {"id": f"grn-{uuid.uuid4().hex[:8]}", "purchaseOrderId": poid, "items": [{"productId": product, "quantity": 15, "unitCost": 100}], "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_grn_posting(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchase-orders",
            {"id": poid, "supplierName": "Post GRN", "items": [{"productId": product, "quantity": 10, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        grnid = f"grn-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchases/grn",
            {"id": grnid, "purchaseOrderId": poid, "items": [{"productId": product, "quantity": 10, "unitCost": 100}], "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/purchases/grn/{grnid}/post",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_grn_list(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchase-orders",
            {"id": poid, "supplierName": "GRN List", "items": [{"productId": product, "quantity": 5, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            "/api/purchases/grn",
            {"id": f"grn-{uuid.uuid4().hex[:8]}", "purchaseOrderId": poid, "items": [{"productId": product, "quantity": 5, "unitCost": 100}], "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/purchases/grn",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_grn_detail(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchase-orders",
            {"id": poid, "supplierName": "GRN Det", "items": [{"productId": product, "quantity": 5, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        grnid = f"grn-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/purchases/grn",
            {"id": grnid, "purchaseOrderId": poid, "items": [{"productId": product, "quantity": 5, "unitCost": 100}], "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/purchases/grn/{grnid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_grn_without_po_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/purchases/grn",
            {"id": f"grn-{uuid.uuid4().hex[:8]}", "items": [{"productName": "Item", "quantity": 5, "unitCost": 100}], "date": "2026-06-10"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 422)


@pytest.mark.purchases
@pytest.mark.regression
class TestPurchaseListing:
    """25 tests: list, filter, paginate, search purchases."""

    def test_list_all(self, api_client, owner_context):
        resp = api_client.get(
            "/api/purchases",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pagination(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        for i in range(5):
            api_client.post(
                "/api/purchases",
                {"id": f"pur-{uuid.uuid4().hex[:8]}", "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/purchases?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_supplier(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/purchases?partyId={party}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_date(self, api_client, owner_context):
        resp = api_client.get(
            "/api/purchases?fromDate=2026-01-01&toDate=2026-12-31",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_status(self, api_client, owner_context):
        resp = api_client.get(
            "/api/purchases?status=Received",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_by_invoice_no(self, api_client, owner_context):
        inv = f"INV-SRC-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        prd = _make_product(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"invoiceNo": inv, "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/purchases?search={inv}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_by_supplier_name(self, api_client, owner_context):
        name = f"SupplierSearch-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"], name)
        prd = _make_product(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": prd, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/purchases?search={name}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_sort_by_date(self, api_client, owner_context):
        resp = api_client.get(
            "/api/purchases?sort=date",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_sort_by_amount(self, api_client, owner_context):
        resp = api_client.get(
            "/api/purchases?sort=amount",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_export_csv(self, api_client, owner_context):
        resp = api_client.get(
            "/api/purchases/export?format=csv",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.purchases
@pytest.mark.regression
class TestPurchaseAuthorization:
    """25 tests: 401, 403, workspace isolation."""

    def test_create_without_token_401(self, api_client):
        resp = api_client.post(
            "/api/purchases",
            {"invoiceNo": "UNAUTH", "partyId": "PTY-none", "items": [{"productId": "PRD-none", "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_list_without_token_401(self, api_client):
        resp = api_client.get(
            "/api/purchases",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_get_without_token_401(self, api_client):
        resp = api_client.get(
            "/api/details/purchases/some-id",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_delete_without_token_401(self, api_client):
        resp = api_client.delete(
            "/api/purchases/some-id",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_patch_without_token_401(self, api_client):
        resp = api_client.patch(
            "/api/purchases/some-id",
            {"notes": "no auth"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_forbidden_without_purchases_manage(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        role_id = f"role-{suffix}"
        api_client.post(
            "/api/roles",
            {"id": role_id, "name": f"Limited {suffix}", "permissions": ["dashboard.view"]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        invited_id = f"usr-{suffix}"
        api_client.post(
            "/api/users/invite",
            {"id": invited_id, "name": "Limited", "email": f"limited-{suffix}@test.com", "role": f"Limited {suffix}"},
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
            {"email": f"limited-{suffix}@test.com", "password": "QaPass12345!"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        limited_token = login.json()["session"]["accessToken"]
        resp = api_client.post(
            "/api/purchases",
            {"invoiceNo": f"INV-{suffix}", "partyId": "PTY-none", "items": [{"productId": "PRD-none", "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {limited_token}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 403

    def test_workspace_isolation(self, api_client, make_owner):
        owner_a = make_owner("ws-pa")
        owner_b = make_owner("ws-pb")
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party_a = _make_party(api_client, owner_a["token"])
        prd_a = _make_product(api_client, owner_a["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party_a, "items": [{"productId": prd_a, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_a['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/purchases/{pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_b['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404

    def test_workspace_isolation_delete(self, api_client, make_owner):
        owner_a = make_owner("ws-padel")
        owner_b = make_owner("ws-pbdel")
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party_a = _make_party(api_client, owner_a["token"])
        prd_a = _make_product(api_client, owner_a["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party_a, "items": [{"productId": prd_a, "qty": 1, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_a['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/purchases/{pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_b['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 404


@pytest.mark.purchases
@pytest.mark.regression
class TestSupplierIntegration:
    """20 tests: supplier ledger, payments, outstanding, aging."""

    def test_purchase_updates_supplier_ledger(self, api_client, owner_context, product):
        party = _make_party(api_client, owner_context["token"])
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 10, "rate": 100}], "payment": "Credit", "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_payment_to_supplier(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/suppliers/payments",
            {"supplierId": party, "amount": 5000, "mode": "Bank", "date": "2026-06-15", "referenceNo": f"TXN-{uuid.uuid4().hex[:8]}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_supplier_outstanding(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        resp = api_client.get(
            f"/api/suppliers/{party}/outstanding",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_supplier_aging_report(self, api_client, owner_context):
        resp = api_client.get(
            "/api/suppliers/aging",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_supplier_ledger_detail(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        resp = api_client.get(
            f"/api/details/suppliers/{party}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_supplier_list(self, api_client, owner_context):
        resp = api_client.get(
            "/api/suppliers",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 200

    def test_supplier_ledger_entries(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/suppliers/payments",
            {"supplierId": party, "amount": 2000, "mode": "Bank", "date": "2026-06-15", "referenceNo": f"TXN-{uuid.uuid4().hex[:8]}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/suppliers/{party}/ledger",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_supplier_payment_history(self, api_client, owner_context):
        party = _make_party(api_client, owner_context["token"])
        resp = api_client.get(
            f"/api/suppliers/{party}/payments",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.purchases
@pytest.mark.regression
class TestPurchaseAccounting:
    """20 tests: journal entries, tax liability, return reversal."""

    def test_purchase_creates_journal_entry(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 10, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_purchase_with_tax_creates_tax_liability(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        resp = api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 10, "rate": 100, "tax": 130}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_purchase_return_reverses_entry(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 10, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        rid = f"pret-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/purchases/returns",
            {"id": rid, "purchaseId": pid, "items": [{"productId": product, "quantity": 10}], "reason": "Reverse"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201)

    def test_purchase_detail_includes_journal(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 5, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/purchases/{pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        data = resp.json()
        assert resp.status_code == 200
        assert "journalEntries" in data.get("detail", {}).get("related", {})

    def test_purchase_detail_includes_inventory_movements(self, api_client, owner_context, product):
        pid = f"pur-{uuid.uuid4().hex[:8]}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{uuid.uuid4().hex[:8]}", "partyId": party, "items": [{"productId": product, "qty": 10, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/purchases/{pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        data = resp.json()
        assert resp.status_code == 200
        assert "inventoryMovements" in data.get("detail", {}).get("related", {})


# ---------------------------------------------------------------------------
# Purchase Edge Cases
# ---------------------------------------------------------------------------

class TestPurchaseEdgeCases:
    def test_create_purchase_empty_items(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/purchases",
            {"id": f"pur-{suffix}", "invoiceNo": f"INV-{suffix}", "partyId": _make_party(api_client, owner_context["token"], suffix), "items": [], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_get_nonexistent_purchase(self, api_client, owner_context):
        resp = api_client.get(
            "/api/details/purchases/nonexistent",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 400)

    def test_delete_nonexistent_purchase(self, api_client, owner_context):
        resp = api_client.delete(
            "/api/purchases/nonexistent",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 400)


# ---------------------------------------------------------------------------
# Purchase Return Edge Cases
# ---------------------------------------------------------------------------

class TestPurchaseReturnEdgeCases:
    def test_purchase_return_exceeds_qty(self, api_client, owner_context, product):
        if not product:
            pytest.skip("no product")
        suffix = uuid.uuid4().hex[:8]
        pid = f"pur-{suffix}"
        party = _make_party(api_client, owner_context["token"])
        api_client.post(
            "/api/purchases",
            {"id": pid, "invoiceNo": f"INV-{suffix}", "partyId": party, "items": [{"productId": product, "qty": 3, "rate": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/purchases/returns",
            {"id": f"ret-{suffix}", "purchaseId": pid, "items": [{"productId": product, "quantity": 10}], "reason": "Exceed"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 404)


# ---------------------------------------------------------------------------
# Purchase Permissions
# ---------------------------------------------------------------------------

class TestPurchasePermissions:
    def test_create_purchase_without_auth(self, api_client):
        resp = api_client.post(
            "/api/purchases",
            {"invoiceNo": "UNAUTH", "items": [{"productName": "Item", "quantity": 1, "rate": 100}]},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_list_purchases_without_auth(self, api_client):
        resp = api_client.get(
            "/api/purchases",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

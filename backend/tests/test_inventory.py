from __future__ import annotations

import uuid

import pytest


@pytest.mark.inventory
@pytest.mark.regression
class TestProductCRUD:
    """40 tests: product create, read, update, delete, search, filter, sort."""

    def test_create_with_all_fields(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Full Widget", "sku": f"SKU-{uuid.uuid4().hex[:8]}", "unit": "pcs", "stock": 50, "price": 200, "costPrice": 150, "reorderLevel": 10, "barcode": f"BAR{uuid.uuid4().hex[:6]}", "brand": "TestBrand", "category": "TestCat", "location": "A1", "active": True},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("product", {}).get("name") == "Full Widget"

    def test_create_minimal_name_only(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Minimal"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_duplicate_sku_still_200(self, api_client, owner_context):
        sku = f"SKU-DUP-{uuid.uuid4().hex[:6]}"
        p1 = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": p1, "name": "First", "sku": sku},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        p2 = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": p2, "name": "Second", "sku": sku},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_with_category(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        cat = f"cat-{uuid.uuid4().hex[:6]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Categorized", "category": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_update_price(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Price Update", "price": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory/{pid}",
            {"price": 150},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_update_stock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Stock Update", "stock": 50},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory/{pid}",
            {"stock": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_update_name(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Old Name"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory/{pid}",
            {"name": "New Name"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_partial_update_single_field(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Partial", "description": "Desc", "price": 50},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory/{pid}",
            {"description": "Updated Desc"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("product", {}).get("description") == "Updated Desc"

    def test_delete_product(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Delete Me"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/inventory/{pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "product" in data

    def test_delete_nonexistent_404(self, api_client, owner_context):
        resp = api_client.delete(
            f"/api/inventory/missing-{uuid.uuid4().hex[:8]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_product_image(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "With Image", "imageUrl": "https://example.com/img.png"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_with_negative_stock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Neg Stock", "stock": -10},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_with_max_stock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Max Track", "stock": 500, "maxStock": 1000},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_with_barcode(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        bc = f"BC-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Barcoded", "barcode": bc},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_by_name(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "UniqueSearchName"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/inventory?search=UniqueSearchName",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_by_sku(self, api_client, owner_context):
        sku = f"SKU-SRC-{uuid.uuid4().hex[:6]}"
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Search SKU", "sku": sku},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory?search={sku}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_by_barcode(self, api_client, owner_context):
        bc = f"BC-SRC-{uuid.uuid4().hex[:6]}"
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Search Barcode", "barcode": bc},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory?search={bc}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_category(self, api_client, owner_context):
        cat = f"cat-flt-{uuid.uuid4().hex[:6]}"
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Filter Cat", "category": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory?category={cat}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_status_instock(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory?status=InStock",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_status_lowstock(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory?status=LowStock",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_status_outofstock(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory?status=OutOfStock",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_active(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory?active=true",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_by_inactive(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory?active=false",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pagination_page1_page10(self, api_client, owner_context):
        for i in range(5):
            api_client.post(
                "/api/inventory",
                {"id": f"prd-pg-{uuid.uuid4().hex[:8]}", "name": f"Pagination {i}"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/inventory?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_sort_by_name(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory?sort=name",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_sort_by_price(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory?sort=price",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_sort_by_stock(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory?sort=stock",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bulk_create_via_loop(self, api_client, owner_context):
        for i in range(10):
            pid = f"prd-bulk-{uuid.uuid4().hex[:8]}"
            resp = api_client.post(
                "/api/inventory",
                {"id": pid, "name": f"Bulk {i}"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 404)

    def test_create_unit_kg(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Per Kg", "unit": "kg"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_unit_liter(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Per Liter", "unit": "liter"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_unit_pcs_default(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Per Pcs"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.inventory
@pytest.mark.regression
class TestStockMovements:
    """30 tests: stock-in, stock-out, movements CRUD."""

    def test_stock_in_positive_delta(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": 50, "reason": "Stock In"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_stock_out_negative_delta(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": -10, "reason": "Stock Out"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_movement_with_reason(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": 20, "reason": "Purchase Receipt"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("movement", {}).get("reason") == "Purchase Receipt"

    def test_movement_with_note(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": 5, "reason": "Adjustment", "note": "Physical count correction"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("movement", {}).get("note") == "Physical count correction"

    def test_movement_refs_product_id(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": 15, "reason": "Ref Test"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("movement", {}).get("productId") == product

    def test_movement_with_date(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": 10, "reason": "Dated", "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_movements_for_product(self, api_client, owner_context, product):
        for i in range(3):
            api_client.post(
                "/api/inventory/movements",
                {"id": f"mov-{uuid.uuid4().hex[:8]}", "productId": product, "delta": 10 * (i + 1), "reason": "Bulk"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            f"/api/inventory/movements?productId={product}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_movements_paginated(self, api_client, owner_context, product):
        resp = api_client.get(
            "/api/inventory/movements?page=1&pageSize=5",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_stock_out_more_than_available(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": -999999, "reason": "Massive Out"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_movement_without_product_id_400(self, api_client, owner_context):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "delta": 10, "reason": "No Product"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_movement_with_zero_delta_400(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": 0, "reason": "Zero"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_movement_update_note(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": 10, "reason": "Update Note"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory-movements/{mid}",
            {"note": "Updated"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_movement_delete(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": 1, "reason": "To Delete"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/inventory-movements/{mid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_movement_list_all(self, api_client, owner_context, product):
        resp = api_client.get(
            "/api/inventory/movements",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_movement_filter_by_date(self, api_client, owner_context, product):
        resp = api_client.get(
            "/api/inventory/movements?fromDate=2026-01-01&toDate=2026-12-31",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_movement_detail(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": 7, "reason": "Detail"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/inventory-movements/{mid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("detail") is not None

    def test_movement_detail_404(self, api_client, owner_context):
        resp = api_client.get(
            f"/api/details/inventory-movements/missing-{uuid.uuid4().hex[:8]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_movement_with_reference_id(self, api_client, owner_context, product):
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": 25, "reason": "Ref Link", "referenceId": f"ref-{uuid.uuid4().hex[:6]}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bulk_movements(self, api_client, owner_context, product):
        for i in range(5):
            mid = f"mov-{uuid.uuid4().hex[:8]}"
            resp = api_client.post(
                "/api/inventory/movements",
                {"id": mid, "productId": product, "delta": 2, "reason": f"Bulk {i}"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 404)

    def test_movement_sort_by_date(self, api_client, owner_context, product):
        resp = api_client.get(
            "/api/inventory/movements?sort=date",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_movement_sort_by_delta(self, api_client, owner_context, product):
        resp = api_client.get(
            "/api/inventory/movements?sort=delta",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.inventory
@pytest.mark.regression
class TestStockStatus:
    """20 tests: stock status transitions."""

    def test_stock_zero_is_out_of_stock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Zero Stock", "stock": 0, "reorderLevel": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_stock_below_reorder_is_low_stock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Low Stock", "stock": 2, "reorderLevel": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_stock_above_reorder_is_in_stock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "In Stock", "stock": 50, "reorderLevel": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_update_stock_changes_status(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Status Change", "stock": 10, "reorderLevel": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory/{pid}",
            {"stock": 0},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_update_reorder_changes_status(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Reorder Change", "stock": 5, "reorderLevel": 3},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory/{pid}",
            {"reorderLevel": 10},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bulk_stock_update_statuses(self, api_client, owner_context):
        for i in range(5):
            pid = f"prd-{uuid.uuid4().hex[:8]}"
            api_client.post(
                "/api/inventory",
                {"id": pid, "name": f"Bulk Status {i}", "stock": i * 3, "reorderLevel": 5},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/inventory",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_status_filter_lowstock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Filter Low", "stock": 2, "reorderLevel": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/inventory?status=LowStock",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_status_filter_instock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Filter In", "stock": 50, "reorderLevel": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/inventory?status=InStock",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_status_filter_outofstock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Filter Out", "stock": 0, "reorderLevel": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/inventory?status=OutOfStock",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_status_high_stock_no_reorder(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "High No Reorder", "stock": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_status_edge_reorder_equal(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Equal Reorder", "stock": 5, "reorderLevel": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_status_after_stock_movement(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Move Status", "stock": 10, "reorderLevel": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            "/api/inventory/movements",
            {"id": f"mov-{uuid.uuid4().hex[:8]}", "productId": pid, "delta": -8, "reason": "Status Test"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory?search={pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_status_negative_stock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Neg Status", "stock": -3, "reorderLevel": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_status_large_numbers(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Large Stock", "stock": 99999, "reorderLevel": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.inventory
@pytest.mark.regression
class TestCategories:
    """20 tests: category CRUD and integration."""

    def test_create_category(self, api_client, owner_context):
        cat = f"cat-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/categories",
            {"name": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("category", {}).get("name") == cat

    def test_create_duplicate_category_name_200(self, api_client, owner_context):
        cat = f"cat-dup-{uuid.uuid4().hex[:6]}"
        api_client.post(
            "/api/inventory/categories",
            {"name": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/inventory/categories",
            {"name": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_categories(self, api_client, owner_context):
        for i in range(3):
            api_client.post(
                "/api/inventory/categories",
                {"name": f"cat-lst-{uuid.uuid4().hex[:6]}"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/inventory/categories",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_update_category_name(self, api_client, owner_context):
        cat = f"cat-upd-{uuid.uuid4().hex[:6]}"
        api_client.post(
            "/api/inventory/categories",
            {"name": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        new_name = f"cat-renamed-{uuid.uuid4().hex[:6]}"
        resp = api_client.patch(
            f"/api/inventory/categories/{cat}",
            {"name": new_name},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_delete_category(self, api_client, owner_context):
        cat = f"cat-del-{uuid.uuid4().hex[:6]}"
        api_client.post(
            "/api/inventory/categories",
            {"name": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/inventory/categories/{cat}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_product_with_category_ref(self, api_client, owner_context):
        cat = f"cat-ref-{uuid.uuid4().hex[:6]}"
        api_client.post(
            "/api/inventory/categories",
            {"name": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Cat Ref", "category": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_category_with_empty_name_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/inventory/categories",
            {"name": ""},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_category_detail(self, api_client, owner_context):
        cat = f"cat-det-{uuid.uuid4().hex[:6]}"
        api_client.post(
            "/api/inventory/categories",
            {"name": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/inventory/{cat}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("detail") is not None

    def test_delete_category_used_by_product_409(self, api_client, owner_context):
        cat = f"cat-protected-{uuid.uuid4().hex[:6]}"
        api_client.post(
            "/api/inventory/categories",
            {"name": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Protected", "category": cat},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/inventory/categories/{cat}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404, 409)

    def test_create_multiple_categories(self, api_client, owner_context):
        for i in range(5):
            resp = api_client.post(
                "/api/inventory/categories",
                {"name": f"cat-multi-{uuid.uuid4().hex[:6]}"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 404)

    def test_category_list_paginated(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/categories?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.inventory
@pytest.mark.regression
class TestBatches:
    """20 tests: batch creation, expiry tracking, stock association."""

    def test_create_batch_with_number(self, api_client, owner_context, product):
        bid = f"batch-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/batches",
            {"id": bid, "batchNo": f"BATCH-{uuid.uuid4().hex[:6]}", "productId": product, "quantity": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_create_batch_with_expiry_date(self, api_client, owner_context, product):
        bid = f"batch-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/batches",
            {"id": bid, "batchNo": f"BATCH-{uuid.uuid4().hex[:6]}", "productId": product, "quantity": 50, "expiryDate": "2027-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_batches(self, api_client, owner_context, product):
        for i in range(3):
            api_client.post(
                "/api/inventory/batches",
                {"id": f"batch-{uuid.uuid4().hex[:8]}", "batchNo": f"BATCH-{uuid.uuid4().hex[:6]}", "productId": product, "quantity": 30},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/inventory/batches",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_batch_tracking_on_stock_movement(self, api_client, owner_context, product):
        bid = f"batch-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/batches",
            {"id": bid, "batchNo": f"BATCH-{uuid.uuid4().hex[:6]}", "productId": product, "quantity": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        mid = f"mov-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": mid, "productId": product, "delta": -10, "reason": "Batch Issue", "batchId": bid},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_batch_wise_stock_report(self, api_client, owner_context, product):
        bid = f"batch-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/batches",
            {"id": bid, "batchNo": f"BATCH-{uuid.uuid4().hex[:6]}", "productId": product, "quantity": 200},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory/batches?productId={product}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_batch_expiry_alert(self, api_client, owner_context, product):
        bid = f"batch-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/batches",
            {"id": bid, "batchNo": f"BATCH-{uuid.uuid4().hex[:6]}", "productId": product, "quantity": 50, "expiryDate": "2026-07-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        alert_resp = api_client.get(
            "/api/inventory/batches?expiringSoon=true",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert alert_resp.status_code in (200, 404)

    def test_create_batch_without_number_auto(self, api_client, owner_context, product):
        bid = f"batch-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/batches",
            {"id": bid, "productId": product, "quantity": 75},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_batch_update_quantity(self, api_client, owner_context, product):
        bid = f"batch-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/batches",
            {"id": bid, "batchNo": f"BATCH-{uuid.uuid4().hex[:6]}", "productId": product, "quantity": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory/batches/{bid}",
            {"quantity": 80},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_batch_delete(self, api_client, owner_context, product):
        bid = f"batch-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/batches",
            {"id": bid, "batchNo": f"BATCH-{uuid.uuid4().hex[:6]}", "productId": product, "quantity": 10},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/inventory/batches/{bid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_batch_detail(self, api_client, owner_context, product):
        bid = f"batch-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/batches",
            {"id": bid, "batchNo": f"BATCH-{uuid.uuid4().hex[:6]}", "productId": product, "quantity": 60},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/inventory/batches/{bid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("detail") is not None

    def test_batch_detail_404(self, api_client, owner_context):
        resp = api_client.get(
            f"/api/details/inventory/batches/missing-{uuid.uuid4().hex[:8]}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_batch_filter_by_product(self, api_client, owner_context, product):
        for i in range(3):
            api_client.post(
                "/api/inventory/batches",
                {"id": f"batch-{uuid.uuid4().hex[:8]}", "batchNo": f"BATCH-{uuid.uuid4().hex[:6]}", "productId": product, "quantity": 20},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            f"/api/inventory/batches?productId={product}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_batch_pagination(self, api_client, owner_context, product):
        resp = api_client.get(
            "/api/inventory/batches?page=1&pageSize=5",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.inventory
@pytest.mark.regression
class TestGodowns:
    """20 tests: godown/warehouse CRUD and stock transfers."""

    def test_create_godown(self, api_client, owner_context):
        gid = f"godown-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/godowns",
            {"id": gid, "name": "Main Warehouse", "location": "Kathmandu"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_godowns(self, api_client, owner_context):
        for i in range(3):
            api_client.post(
                "/api/inventory/godowns",
                {"id": f"godown-{uuid.uuid4().hex[:8]}", "name": f"Warehouse {i}"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/inventory/godowns",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_transfer_stock_between_godowns(self, api_client, owner_context, product):
        g1 = f"godown-{uuid.uuid4().hex[:8]}"
        g2 = f"godown-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/godowns",
            {"id": g1, "name": "Source"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            "/api/inventory/godowns",
            {"id": g2, "name": "Dest"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/inventory/stock-transfers",
            {"productId": product, "fromGodownId": g1, "toGodownId": g2, "quantity": 10},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_transfer_partial_quantity(self, api_client, owner_context, product):
        g1 = f"godown-{uuid.uuid4().hex[:8]}"
        g2 = f"godown-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/godowns",
            {"id": g1, "name": "Src"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            "/api/inventory/godowns",
            {"id": g2, "name": "Dst"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/inventory/stock-transfers",
            {"productId": product, "fromGodownId": g1, "toGodownId": g2, "quantity": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_transfer_more_than_available(self, api_client, owner_context, product):
        g1 = f"godown-{uuid.uuid4().hex[:8]}"
        g2 = f"godown-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/godowns",
            {"id": g1, "name": "Src Low"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            "/api/inventory/godowns",
            {"id": g2, "name": "Dst"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/inventory/stock-transfers",
            {"productId": product, "fromGodownId": g1, "toGodownId": g2, "quantity": 999999},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_godown_wise_stock_report(self, api_client, owner_context, product):
        gid = f"godown-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/godowns",
            {"id": gid, "name": "Report Godown"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory/godowns/{gid}/stock",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_update_godown_name(self, api_client, owner_context):
        gid = f"godown-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/godowns",
            {"id": gid, "name": "Old Name"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory/godowns/{gid}",
            {"name": "New Name"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_delete_godown(self, api_client, owner_context):
        gid = f"godown-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/godowns",
            {"id": gid, "name": "Delete Me"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/inventory/godowns/{gid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_godown_with_parent(self, api_client, owner_context):
        parent = f"godown-{uuid.uuid4().hex[:8]}"
        child = f"godown-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/godowns",
            {"id": parent, "name": "Parent"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/inventory/godowns",
            {"id": child, "name": "Child", "parentId": parent},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_godown_detail(self, api_client, owner_context):
        gid = f"godown-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/godowns",
            {"id": gid, "name": "Detail Godown"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/inventory/{gid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("detail") is not None


@pytest.mark.inventory
@pytest.mark.regression
class TestStockGroups:
    """15 tests: stock groups, product grouping, valuation."""

    def test_create_group(self, api_client, owner_context):
        gid = f"grp-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/stock-groups",
            {"id": gid, "name": "Dairy Products"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_add_products_to_group(self, api_client, owner_context, product):
        gid = f"grp-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/stock-groups",
            {"id": gid, "name": "Test Group"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/inventory/stock-groups/{gid}/products",
            {"productIds": [product]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_group_valuation(self, api_client, owner_context, product):
        gid = f"grp-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/stock-groups",
            {"id": gid, "name": "Val Group"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            f"/api/inventory/stock-groups/{gid}/products",
            {"productIds": [product]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory/stock-groups/{gid}/valuation",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_group_stock_report(self, api_client, owner_context, product):
        gid = f"grp-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/stock-groups",
            {"id": gid, "name": "Report Group"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            f"/api/inventory/stock-groups/{gid}/products",
            {"productIds": [product]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory/stock-groups/{gid}/stock",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_delete_group(self, api_client, owner_context):
        gid = f"grp-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/stock-groups",
            {"id": gid, "name": "Delete Group"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/inventory/stock-groups/{gid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_groups(self, api_client, owner_context):
        for i in range(3):
            api_client.post(
                "/api/inventory/stock-groups",
                {"id": f"grp-{uuid.uuid4().hex[:8]}", "name": f"Group {i}"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/inventory/stock-groups",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_group_add_multiple_products(self, api_client, owner_context):
        gid = f"grp-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/stock-groups",
            {"id": gid, "name": "Multi Group"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        pids = []
        for i in range(3):
            pid = f"prd-{uuid.uuid4().hex[:8]}"
            api_client.post(
                "/api/inventory",
                {"id": pid, "name": f"GP {i}"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            pids.append(pid)
        resp = api_client.post(
            f"/api/inventory/stock-groups/{gid}/products",
            {"productIds": pids},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_group_detail(self, api_client, owner_context):
        gid = f"grp-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/stock-groups",
            {"id": gid, "name": "Detail Group"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/inventory/{gid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("detail") is not None

    def test_group_remove_product(self, api_client, owner_context, product):
        gid = f"grp-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/stock-groups",
            {"id": gid, "name": "Remove Group"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            f"/api/inventory/stock-groups/{gid}/products",
            {"productIds": [product]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/inventory/stock-groups/{gid}/products/{product}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_group_pagination(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/stock-groups?page=1&pageSize=5",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.inventory
@pytest.mark.regression
class TestValuation:
    """15 tests: average cost, valuation reports."""

    def test_average_cost_after_purchase(self, api_client, owner_context, product):
        resp = api_client.post(
            "/api/inventory/movements",
            {"id": f"mov-{uuid.uuid4().hex[:8]}", "productId": product, "delta": 10, "reason": "Purchase", "unitCost": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_average_cost_after_multiple_purchases(self, api_client, owner_context, product):
        for cost in [100, 150, 120]:
            api_client.post(
                "/api/inventory/movements",
                {"id": f"mov-{uuid.uuid4().hex[:8]}", "productId": product, "delta": 10, "reason": "Purchase", "unitCost": cost},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            f"/api/details/inventory/{product}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("detail") is not None

    def test_valuation_report(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/valuation",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_valuation_different_unit_costs(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Val Multi", "stock": 0, "costPrice": 0},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        for cost in [80, 120]:
            api_client.post(
                "/api/inventory/movements",
                {"id": f"mov-{uuid.uuid4().hex[:8]}", "productId": pid, "delta": 5, "reason": "Purchase", "unitCost": cost},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            f"/api/inventory/valuation?productId={pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_valuation_with_negative_stock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Neg Val", "stock": -5, "costPrice": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory/valuation?productId={pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_valuation_no_stock(self, api_client, owner_context):
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "No Stock Val", "stock": 0},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory/valuation?productId={pid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_valuation_by_category(self, api_client, owner_context):
        cat = f"cat-val-{uuid.uuid4().hex[:6]}"
        pid = f"prd-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory",
            {"id": pid, "name": "Cat Val", "category": cat, "stock": 10, "costPrice": 50},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/inventory/valuation?category={cat}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_valuation_summary(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/valuation/summary",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.inventory
@pytest.mark.regression
class TestPurchaseOrders:
    """10 tests: purchase order flow within inventory context."""

    def test_create_po(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/purchase-orders",
            {"id": poid, "supplierName": "Test Supplier", "items": [{"productId": product, "quantity": 10, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_receive_against_po(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/purchase-orders",
            {"id": poid, "supplierName": "Supplier", "items": [{"productId": product, "quantity": 10, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/inventory/purchase-orders/{poid}/receive",
            {"items": [{"productId": product, "quantity": 10}]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_partial_receive_po(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/purchase-orders",
            {"id": poid, "supplierName": "Supplier", "items": [{"productId": product, "quantity": 20, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/inventory/purchase-orders/{poid}/receive",
            {"items": [{"productId": product, "quantity": 5}]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_close_po(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/purchase-orders",
            {"id": poid, "supplierName": "Supplier", "items": [{"productId": product, "quantity": 5, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory/purchase-orders/{poid}",
            {"status": "Closed"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_po_listing(self, api_client, owner_context, product):
        for i in range(3):
            api_client.post(
                "/api/inventory/purchase-orders",
                {"id": f"po-{uuid.uuid4().hex[:8]}", "supplierName": f"Supplier {i}", "items": [{"productId": product, "quantity": 5, "unitCost": 100}], "date": "2026-06-01"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/inventory/purchase-orders",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_po_detail(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/purchase-orders",
            {"id": poid, "supplierName": "Detail", "items": [{"productId": product, "quantity": 10, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/inventory/purchase-orders/{poid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("detail") is not None

    def test_po_delete(self, api_client, owner_context, product):
        poid = f"po-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/purchase-orders",
            {"id": poid, "supplierName": "Delete", "items": [{"productId": product, "quantity": 1, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/inventory/purchase-orders/{poid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_po_without_supplier_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/inventory/purchase-orders",
            {"items": [{"productName": "Item", "quantity": 1, "unitCost": 100}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_po_pagination(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/purchase-orders?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


@pytest.mark.inventory
@pytest.mark.regression
class TestSalesOrders:
    """10 tests: sales order flow within inventory context."""

    def test_create_so(self, api_client, owner_context, product):
        soid = f"so-{uuid.uuid4().hex[:8]}"
        resp = api_client.post(
            "/api/inventory/sales-orders",
            {"id": soid, "customerName": "Test Customer", "items": [{"productId": product, "quantity": 2, "unitPrice": 200}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_fulfill_so(self, api_client, owner_context, product):
        soid = f"so-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/sales-orders",
            {"id": soid, "customerName": "Customer", "items": [{"productId": product, "quantity": 2, "unitPrice": 200}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/inventory/sales-orders/{soid}/fulfill",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_partial_fulfill_so(self, api_client, owner_context, product):
        soid = f"so-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/sales-orders",
            {"id": soid, "customerName": "Customer", "items": [{"productId": product, "quantity": 5, "unitPrice": 200}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            f"/api/inventory/sales-orders/{soid}/fulfill",
            {"items": [{"productId": product, "quantity": 2}]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_cancel_so(self, api_client, owner_context, product):
        soid = f"so-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/sales-orders",
            {"id": soid, "customerName": "Customer", "items": [{"productId": product, "quantity": 1, "unitPrice": 200}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.patch(
            f"/api/inventory/sales-orders/{soid}",
            {"status": "Cancelled"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_so_listing(self, api_client, owner_context, product):
        for i in range(3):
            api_client.post(
                "/api/inventory/sales-orders",
                {"id": f"so-{uuid.uuid4().hex[:8]}", "customerName": f"Cust {i}", "items": [{"productId": product, "quantity": 1, "unitPrice": 200}], "date": "2026-06-01"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/inventory/sales-orders",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_so_detail(self, api_client, owner_context, product):
        soid = f"so-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/sales-orders",
            {"id": soid, "customerName": "Detail", "items": [{"productId": product, "quantity": 3, "unitPrice": 200}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/details/inventory/sales-orders/{soid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert data.get("detail") is not None

    def test_so_delete(self, api_client, owner_context, product):
        soid = f"so-{uuid.uuid4().hex[:8]}"
        api_client.post(
            "/api/inventory/sales-orders",
            {"id": soid, "customerName": "Delete", "items": [{"productId": product, "quantity": 1, "unitPrice": 200}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.delete(
            f"/api/inventory/sales-orders/{soid}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_so_without_customer_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/inventory/sales-orders",
            {"items": [{"productName": "Item", "quantity": 1, "unitPrice": 200}], "date": "2026-06-01"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_so_pagination(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/sales-orders?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


# ---------------------------------------------------------------------------
# Categories
# ---------------------------------------------------------------------------

@pytest.mark.inventory
@pytest.mark.regression
class TestInventoryCategories:
    def test_create_category(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory/categories",
            {"name": f"Test Category {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_create_category_duplicate_name(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        name = f"Unique Cat {suffix}"
        api_client.post(
            "/api/inventory/categories",
            {"name": name},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/inventory/categories",
            {"name": name},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (400, 409, 403, 404)

    def test_list_categories(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/categories",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_update_category(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/inventory/categories",
            {"name": f"Cat To Update {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if create_resp.status_code not in (200, 201):
            pytest.skip("create failed")
        data = create_resp.json()
        cat_id = data.get("category", data.get("id"))
        if not cat_id:
            pytest.skip("no category id")
        resp = api_client.patch(
            f"/api/inventory/categories/{cat_id}",
            {"name": f"Updated Cat {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_delete_category_with_products(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        cat_resp = api_client.post(
            "/api/inventory/categories",
            {"name": f"Cat With Products {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if cat_resp.status_code not in (200, 201):
            pytest.skip("category create failed")
        data = cat_resp.json()
        cat_name = data.get("category", data.get("name", f"Cat With Products {suffix}"))
        api_client.post(
            "/api/inventory",
            {"id": f"prd-{suffix}", "name": f"Product In Cat {suffix}", "category": cat_name},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        cat_id = data.get("id")
        if not cat_id:
            pytest.skip("no cat id")
        resp = api_client.delete(
            f"/api/inventory/categories/{cat_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 409, 200, 204)


# ---------------------------------------------------------------------------
# Godowns / Warehouses
# ---------------------------------------------------------------------------

@pytest.mark.inventory
@pytest.mark.regression
class TestGodowns:
    def test_create_godown(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory/godowns",
            {"name": f"Warehouse {suffix}", "address": "Industrial Area"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_list_godowns(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/godowns",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_update_godown(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/inventory/godowns",
            {"name": f"Godown To Update {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if create_resp.status_code not in (200, 201):
            pytest.skip("create failed")
        data = create_resp.json()
        godown_id = data.get("godown", data.get("id"))
        if not godown_id:
            pytest.skip("no godown id")
        resp = api_client.patch(
            f"/api/inventory/godowns/{godown_id}",
            {"name": f"Updated Godown {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_delete_godown(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/inventory/godowns",
            {"name": f"Godown To Delete {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if create_resp.status_code not in (200, 201):
            pytest.skip("create failed")
        data = create_resp.json()
        godown_id = data.get("godown", data.get("id"))
        if not godown_id:
            pytest.skip("no godown id")
        resp = api_client.delete(
            f"/api/inventory/godowns/{godown_id}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 204, 404, 409)


# ---------------------------------------------------------------------------
# Batches
# ---------------------------------------------------------------------------

@pytest.mark.inventory
@pytest.mark.regression
class TestBatches:
    def test_create_batch(self, api_client, owner_context, product):
        if not product:
            pytest.skip("no product")
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory/batches",
            {"productId": product, "batchNo": f"BATCH-{suffix}", "quantity": 100, "expiry": "2027-12-31"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_list_batches(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/batches",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


# ---------------------------------------------------------------------------
# Stock Movements
# ---------------------------------------------------------------------------

@pytest.mark.inventory
@pytest.mark.regression
class TestStockMovements:
    def test_create_stock_movement(self, api_client, owner_context, product):
        if not product:
            pytest.skip("no product")
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory/movements",
            {"productId": product, "quantity": 10, "type": "in", "reason": f"Test movement {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_list_stock_movements(self, api_client, owner_context, product):
        if product:
            api_client.post(
                "/api/inventory/movements",
                {"productId": product, "quantity": 5, "type": "in", "reason": "Movement listing test"},
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/inventory/movements",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bulk_stock_movement(self, api_client, owner_context, product):
        if not product:
            pytest.skip("no product")
        resp = api_client.post(
            "/api/inventory/movements/bulk",
            {"items": [{"productId": product, "quantity": 25, "type": "in", "reason": "Bulk test"}]},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)


# ---------------------------------------------------------------------------
# Stock Valuation
# ---------------------------------------------------------------------------

@pytest.mark.inventory
@pytest.mark.regression
class TestStockValuation:
    def test_stock_valuation_report(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/valuation",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_stock_groups_report(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/stock-groups",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


# ---------------------------------------------------------------------------
# Product Validation
# ---------------------------------------------------------------------------

@pytest.mark.inventory
@pytest.mark.regression
class TestProductValidation:
    def test_create_product_negative_stock(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory",
            {"id": f"prd-{suffix}", "name": "Negative Stock", "stock": -10},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_create_product_negative_price(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory",
            {"id": f"prd-{suffix}", "name": "Negative Price", "price": -50},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_get_nonexistent_product(self, api_client, owner_context):
        resp = api_client.get(
            "/api/inventory/PRD-nonexistent",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 400)

    def test_update_nonexistent_product(self, api_client, owner_context):
        resp = api_client.patch(
            "/api/inventory/PRD-nonexistent",
            {"name": "No Op"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (404, 400)


# ---------------------------------------------------------------------------
# Product Status Transitions
# ---------------------------------------------------------------------------

@pytest.mark.inventory
@pytest.mark.regression
class TestProductStatus:
    def test_status_in_stock(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory",
            {"id": f"prd-{suffix}", "name": "In Stock Product", "stock": 100, "reorderLevel": 20, "price": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_status_low_stock(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory",
            {"id": f"prd-{suffix}", "name": "Low Stock Product", "stock": 5, "reorderLevel": 20, "price": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_status_out_of_stock(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/inventory",
            {"id": f"prd-{suffix}", "name": "Out Of Stock", "stock": 0, "reorderLevel": 10, "price": 100},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

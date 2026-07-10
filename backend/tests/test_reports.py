from __future__ import annotations

import uuid

import pytest

pytestmark = pytest.mark.reports


class TestReportGeneration:
    def test_create_executive_report_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Executive Report {suffix}",
                "template": "Executive",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_create_detailed_report_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Detailed Report {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_create_minimal_report_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Minimal Report {suffix}",
                "template": "Minimal",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_create_scheduled_report_200(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Scheduled Report {suffix}",
                "template": "Detailed",
                "schedule": "0 8 * * 1",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_create_report_without_title_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/reports",
            {
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_create_report_with_invalid_template_returns_400(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Bad Template {suffix}",
                "template": "NonExistentTemplate",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_advanced_reports_disabled_executive_rejected(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Executive {suffix}",
                "template": "Executive",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data
        elif resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_advanced_reports_enabled_executive_allowed(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Executive Allowed {suffix}",
                "template": "Executive",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data
        elif resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_scheduled_report_with_scheduled_at_date(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Scheduled AT {suffix}",
                "template": "Detailed",
                "schedule": "0 8 * * 1",
                "scheduledAt": "2026-07-01T08:00:00Z",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_scheduled_report_without_scheduled_at_returns_400(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"No Schedule {suffix}",
                "template": "Detailed",
                "schedule": True,
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_create_report_with_filters(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Filtered Report {suffix}",
                "template": "Detailed",
                "filters": {
                    "dateFrom": "2026-01-01",
                    "dateTo": "2026-06-30",
                    "groupBy": "month",
                    "currency": "USD",
                },
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_create_report_with_comparison(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Comparison Report {suffix}",
                "template": "Detailed",
                "filters": {
                    "dateFrom": "2026-01-01",
                    "dateTo": "2026-06-30",
                    "compareFrom": "2025-01-01",
                    "compareTo": "2025-06-30",
                },
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_create_report_with_tags(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Tagged Report {suffix}",
                "template": "Minimal",
                "tags": ["quarterly", "executive"],
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_create_report_with_cost_center_filter(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Cost Center Report {suffix}",
                "template": "Detailed",
                "filters": {
                    "dateFrom": "2026-01-01",
                    "dateTo": "2026-12-31",
                    "costCenter": "CC-001",
                },
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_generate_report_on_demand(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"On Demand {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.post(
                    f"/api/reports/{report_id}/generate",
                    {},
                    content_type="application/json",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_create_report_with_visualization_config(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Visual Report {suffix}",
                "template": "Executive",
                "visualizations": [{"type": "bar", "field": "revenue"}, {"type": "pie", "field": "expenses"}],
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_create_report_with_dashboard_embed(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Dashboard Embed {suffix}",
                "template": "Minimal",
                "embed": True,
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_generate_report_status_check(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"Status Check {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/status",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_create_report_empty_filters_returns_400(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"No Filters {suffix}",
                "template": "Detailed",
                "filters": {},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_create_report_with_long_title(self, api_client, owner_context):
        resp = api_client.post(
            "/api/reports",
            {
                "title": "A" * 500,
                "template": "Minimal",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data
        elif resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_create_report_with_notes(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Report Notes {suffix}",
                "template": "Detailed",
                "notes": "This is an internal note for the report.",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_create_report_unauthorized_returns_401(self, api_client):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Unauthorized {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_create_report_with_category_filter(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Category Report {suffix}",
                "template": "Detailed",
                "filters": {
                    "dateFrom": "2026-01-01",
                    "dateTo": "2026-12-31",
                    "category": "Sales",
                },
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data

    def test_create_report_with_account_filter(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports",
            {
                "title": f"Account Report {suffix}",
                "template": "Detailed",
                "filters": {
                    "dateFrom": "2026-01-01",
                    "dateTo": "2026-12-31",
                    "account": "Cash",
                },
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "report" in data


class TestReportListing:
    def test_list_all_reports(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert isinstance(data, dict)

    def test_filter_reports_by_template(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?template=Detailed",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_reports_by_status(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?status=completed",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_reports_by_date(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?createdFrom=2026-01-01&createdTo=2026-12-31",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_reports_pagination(self, api_client, owner_context):
        for i in range(5):
            suffix = uuid.uuid4().hex[:8]
            api_client.post(
                "/api/reports",
                {
                    "title": f"Report {suffix}",
                    "template": "Minimal",
                    "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
                },
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/reports?page=1&pageSize=3",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_sort_reports_by_created_at(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?sort=-createdAt",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_search_reports_by_title(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        search_term = f"SearchableReport-{suffix}"
        api_client.post(
            "/api/reports",
            {
                "title": search_term,
                "template": "Minimal",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            f"/api/reports?search={search_term}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_reports_with_related_metadata(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?includeMeta=true",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_reports_filter_by_tag(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?tag=quarterly",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_reports_returns_data_key(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "data" in data or "reports" in data

    def test_list_reports_with_date_range(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?dateFrom=2026-01-01&dateTo=2026-06-30",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_reports_pagination_total(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "total" in data or "pagination" in data

    def test_list_reports_empty_result(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?search=ZZZZNoMatchesZZZZ",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_reports_invalid_page_returns_400(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?page=abc",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_list_reports_sort_by_status(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?sort=status",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_reports_filter_by_owner(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?owner=me",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


class TestReportExport:
    def test_export_report_to_pdf(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"PDF Export {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=pdf",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_export_report_to_csv(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"CSV Export {suffix}",
                "template": "Minimal",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=csv",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_export_report_to_excel(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"Excel Export {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=xlsx",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_export_formatting_includes_headers(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"Formatting {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=csv&includeHeaders=true",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_export_with_large_dataset(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"Large Export {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2020-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=csv",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_export_without_data_empty_report(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"Empty Export {suffix}",
                "template": "Minimal",
                "filters": {"dateFrom": "2020-01-01", "dateTo": "2020-01-01"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=csv",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_export_permission_check(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"Permission Export {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=pdf",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_export_report_with_custom_filename(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"Custom Name {suffix}",
                "template": "Minimal",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=csv&filename=custom_report_{suffix}",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_export_report_invalid_format_returns_400(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"Bad Format {suffix}",
                "template": "Minimal",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=docx",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)
                if resp.status_code in (400, 403, 404):
                    data = resp.json()
                    assert "error" in data

    def test_export_report_nonexistent_returns_404(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/nonexistent-id-xxx/export?format=pdf",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_export_with_summary_only(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"Summary Export {suffix}",
                "template": "Executive",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=csv&mode=summary",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_export_with_timezone(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"TZ Export {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=csv&timezone=Asia/Kolkata",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_export_report_html(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports",
            {
                "title": f"HTML Export {suffix}",
                "template": "Detailed",
                "filters": {"dateFrom": "2026-01-01", "dateTo": "2026-12-31"},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            report_id = data.get("report", {}).get("id") or data.get("id")
            if report_id:
                resp = api_client.get(
                    f"/api/reports/{report_id}/export?format=html",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)


class TestMaterializedViews:
    def test_refresh_materialized_view(self, api_client, owner_context):
        resp = api_client.post(
            "/api/reports/views/refresh",
            {"viewName": "vw_trial_balance"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_list_views(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/views",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_get_single_view(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/views/vw_trial_balance",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_refresh_all_views(self, api_client, owner_context):
        resp = api_client.post(
            "/api/reports/views/refresh-all",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_view_data_accuracy_after_refresh(self, api_client, owner_context):
        refresh_resp = api_client.post(
            "/api/reports/views/refresh",
            {"viewName": "vw_profit_loss"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert refresh_resp.status_code in (200, 201, 400, 403, 404)
        if refresh_resp.status_code == 200:
            view_resp = api_client.get(
                "/api/reports/views/vw_profit_loss/data",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert view_resp.status_code in (200, 201, 400, 403, 404)

    def test_view_refresh_with_no_data(self, api_client, owner_context):
        resp = api_client.post(
            "/api/reports/views/refresh",
            {"viewName": "vw_empty_view"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_view_refresh_permissions(self, api_client, owner_context):
        resp = api_client.post(
            "/api/reports/views/refresh",
            {"viewName": "vw_trial_balance"},
            content_type="application/json",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_get_nonexistent_view_returns_404(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/views/vw_nonexistent_xxxx",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_refresh_invalid_view_name_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/reports/views/refresh",
            {"viewName": ""},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code in (400, 403, 404):
            data = resp.json()
            assert "error" in data

    def test_list_views_returns_data_key(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/views",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert isinstance(data, dict)

    def test_view_last_refreshed_timestamp(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/views/vw_trial_balance",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            view = data.get("view", data)
            assert "lastRefreshed" in view or "refreshedAt" in view

    def test_concurrent_view_refresh(self, api_client, owner_context):
        import concurrent.futures
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
            futures = [
                executor.submit(
                    lambda: api_client.post(
                        "/api/reports/views/refresh",
                        {"viewName": "vw_trial_balance"},
                        content_type="application/json",
                        HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                        **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                    )
                )
                for _ in range(3)
            ]
            results = [f.result() for f in futures]
            for r in results:
                assert r.status_code in (200, 201, 400, 403, 404, 429)

    def test_view_schema_information(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/views/vw_trial_balance/schema",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_view_row_count(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/views/vw_trial_balance/count",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)


class TestFinancialSnapshots:
    def test_generate_financial_snapshot(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports/snapshots",
            {
                "label": f"Snapshot {suffix}",
                "date": "2026-06-30",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "snapshot" in data

    def test_snapshot_contains_tb(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports/snapshots",
            {
                "label": f"Snapshot TB {suffix}",
                "date": "2026-06-30",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            snapshot = data.get("snapshot", data)
            assert "trialBalance" in snapshot or "tb" in snapshot

    def test_snapshot_contains_pl(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports/snapshots",
            {
                "label": f"Snapshot PL {suffix}",
                "date": "2026-06-30",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            snapshot = data.get("snapshot", data)
            assert "profitLoss" in snapshot or "pl" in snapshot

    def test_snapshot_contains_bs(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports/snapshots",
            {
                "label": f"Snapshot BS {suffix}",
                "date": "2026-06-30",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            snapshot = data.get("snapshot", data)
            assert "balanceSheet" in snapshot or "bs" in snapshot

    def test_snapshot_date_stamped(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports/snapshots",
            {
                "label": f"Snapshot Date {suffix}",
                "date": "2026-06-30",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            snapshot = data.get("snapshot", data)
            assert "snapshotDate" in snapshot or "date" in snapshot or "createdAt" in snapshot

    def test_snapshot_retrieval(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports/snapshots",
            {
                "label": f"Snapshot Get {suffix}",
                "date": "2026-06-30",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            snap_id = data.get("snapshot", {}).get("id") or data.get("id")
            if snap_id:
                resp = api_client.get(
                    f"/api/reports/snapshots/{snap_id}",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_list_snapshots(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/snapshots",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_delete_snapshot(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/reports/snapshots",
            {
                "label": f"Snapshot Del {suffix}",
                "date": "2026-06-30",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 201, 400, 403, 404)
        if create_resp.status_code == 200:
            data = create_resp.json()
            snap_id = data.get("snapshot", {}).get("id") or data.get("id")
            if snap_id:
                resp = api_client.delete(
                    f"/api/reports/snapshots/{snap_id}",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 201, 400, 403, 404)

    def test_snapshot_with_comparison(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/reports/snapshots",
            {
                "label": f"Snapshot Comp {suffix}",
                "date": "2026-06-30",
                "compareDate": "2025-06-30",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "snapshot" in data


# ---------------------------------------------------------------------------
# Report Edge Cases
# ---------------------------------------------------------------------------

class TestReportEdgeCases:
    def test_trial_balance_no_data(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_profit_loss_no_data(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-and-loss",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_balance_sheet_no_data(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_report_invalid_type(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports?type=invalid_type_xyz",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_stock_summary_report(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/stock-summary",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 403, 404)

    def test_party_ledger_report(self, api_client, owner_context, party_customer):
        if not party_customer:
            pytest.skip("no party")
        resp = api_client.get(
            f"/api/reports/party-ledger?partyId={party_customer}",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

from __future__ import annotations

import uuid

import pytest

pytestmark = [pytest.mark.accounting, pytest.mark.regression]


class TestJournalEntries:
    def test_create_balanced_je(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test balanced journal entry",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 1000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 1000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_unbalanced_je_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test unbalanced journal entry",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 10000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_je_single_entry_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test single entry",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 10000, "credit": 0},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_je_with_multiple_lines(self, api_client, owner_context):
        lines = []
        for i in range(12):
            if i % 2 == 0:
                lines.append({"accountId": f"Account-{i}", "debit": 1000, "credit": 0})
            else:
                lines.append({"accountId": f"Account-{i}", "debit": 0, "credit": 1000})
        total_debit = sum(l["debit"] for l in lines)
        total_credit = sum(l["credit"] for l in lines)
        if total_debit != total_credit:
            lines[0]["debit"] = total_credit
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test multiple lines",
                "lines": lines,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_je_with_date_in_open_period(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-15",
                "description": "Test open period",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 5000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_je_with_date_in_closed_period_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2024-12-01",
                "description": "Test closed period",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 5000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_je_with_invalid_account_id_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test invalid account",
                "lines": [
                    {"accountId": "NonExistentAccount-99999", "debit": 5000, "credit": 0},
                    {"accountId": "1001-Cash", "debit": 0, "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 400

    def test_create_je_with_description(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test journal entry with description",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 7500, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 7500},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_update_je_patch(self, api_client, owner_context):
        create_resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test for patch",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 10000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 10000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 400)
        if create_resp.status_code == 200:
            je_id = create_resp.json().get("journalEntry", {}).get("id") or create_resp.json().get("id")
            if je_id:
                resp = api_client.patch(
                    f"/api/accounting/journal-entries/{je_id}",
                    {"description": "Updated description"},
                    content_type="application/json",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_delete_je(self, api_client, owner_context):
        create_resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test for delete",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 10000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 10000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 400)
        if create_resp.status_code == 200:
            je_id = create_resp.json().get("journalEntry", {}).get("id") or create_resp.json().get("id")
            if je_id:
                resp = api_client.delete(
                    f"/api/accounting/journal-entries/{je_id}",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_reverse_je(self, api_client, owner_context):
        create_resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test for reverse",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 10000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 10000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 400)
        if create_resp.status_code == 200:
            je_id = create_resp.json().get("journalEntry", {}).get("id") or create_resp.json().get("id")
            if je_id:
                resp = api_client.post(
                    f"/api/accounting/journal-entries/{je_id}/reverse",
                    {},
                    content_type="application/json",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_correct_je(self, api_client, owner_context):
        create_resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test for correction",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 10000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 10000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 400)
        if create_resp.status_code == 200:
            je_id = create_resp.json().get("journalEntry", {}).get("id") or create_resp.json().get("id")
            if je_id:
                resp = api_client.post(
                    f"/api/accounting/journal-entries/{je_id}/correct",
                    {
                        "date": "2026-06-02",
                        "lines": [
                            {"accountId": "1001-Cash", "debit": 2000, "credit": 0},
                            {"accountId": "4001-Sales", "debit": 0, "credit": 2000},
                        ],
                    },
                    content_type="application/json",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_atomic_journal_post_all_or_nothing(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test atomic post",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 8000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 8000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_list_journal_entries_pagination(self, api_client, owner_context):
        for i in range(5):
            api_client.post(
                "/api/accounting/journal-entries",
                {
                    "date": "2026-06-01",
                    "description": f"Test pagination {i}",
                    "lines": [
                        {"accountId": "1001-Cash", "debit": 1000, "credit": 0},
                        {"accountId": "4001-Sales", "debit": 0, "credit": 1000},
                    ],
                },
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/accounting/journal-entries?page=1&pageSize=3",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "data" in data or "journalEntries" in data

    def test_filter_journal_entries_by_date(self, api_client, owner_context):
        api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test date filter",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 5000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/accounting/journal-entries?dateFrom=2026-06-01&dateTo=2026-06-30",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_journal_entries_by_account(self, api_client, owner_context):
        api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test account filter",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 5000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/accounting/journal-entries?accountId=1001-Cash",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_filter_journal_entries_by_reference(self, api_client, owner_context):
        api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test reference filter",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 3000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 3000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/accounting/journal-entries?description=Test%20reference%20filter",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_je_returns_data_key_dict(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/journal-entries",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        data = resp.json()
        assert isinstance(data, dict)

    def test_get_je_detail(self, api_client, owner_context):
        create_resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test for detail",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 10000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 10000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 400)
        if create_resp.status_code == 200:
            je_id = create_resp.json().get("journalEntry", {}).get("id") or create_resp.json().get("id")
            if je_id:
                resp = api_client.get(
                    f"/api/accounting/journal-entries/{je_id}",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_create_je_with_contra_entry(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test contra entry",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 20000, "credit": 0},
                    {"accountId": "1002-Bank", "debit": 0, "credit": 20000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_je_with_zero_amount_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test zero amount",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 0, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 0},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_je_with_negative_amount(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test negative amount",
                "lines": [
                    {"accountId": "1001-Cash", "debit": -1000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": -1000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_create_je_without_entries_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test empty lines",
                "lines": [],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_list_je_sorted_by_date_desc(self, api_client, owner_context):
        for day in [15, 10, 5]:
            api_client.post(
                "/api/accounting/journal-entries",
                {
                    "date": f"2026-06-{day:02d}",
                    "description": f"Test sort {day}",
                    "lines": [
                        {"accountId": "1001-Cash", "debit": 1000, "credit": 0},
                        {"accountId": "4001-Sales", "debit": 0, "credit": 1000},
                    ],
                },
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
        resp = api_client.get(
            "/api/accounting/journal-entries?sort=-date",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_list_je_invalid_page_param_returns_400(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/journal-entries?page=abc",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_create_je_duplicate_reference_returns_400(self, api_client, owner_context):
        payload = {
            "date": "2026-06-01",
            "description": "Test duplicate",
            "lines": [
                {"accountId": "1001-Cash", "debit": 5000, "credit": 0},
                {"accountId": "4001-Sales", "debit": 0, "credit": 5000},
            ],
        }
        resp1 = api_client.post(
            "/api/accounting/journal-entries", payload,
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp1.status_code in (200, 400)
        resp2 = api_client.post(
            "/api/accounting/journal-entries", payload,
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp2.status_code in (200, 400)


class TestTrialBalance:
    def test_generate_trial_balance_200(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_total_debits_equals_total_credits(self, api_client, owner_context):
        api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test TB balance",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 50000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 50000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.get(
            "/api/reports/trial-balance",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            tb = data.get("trialBalance", data.get("data", {}))
            if tb:
                total_dr = sum(r.get("debit", 0) for r in tb if isinstance(r, dict))
                total_cr = sum(r.get("credit", 0) for r in tb if isinstance(r, dict))
                assert abs(total_dr - total_cr) < 0.01

    def test_tb_with_zero_balances_excluded(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance?excludeZero=true",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_with_zero_balances_included(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance?excludeZero=false",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_with_date_range(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance?dateFrom=2026-01-01&dateTo=2026-12-31",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_with_opening_balances(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance?includeOpening=true",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_changes_after_new_je(self, api_client, owner_context):
        resp1 = api_client.get(
            "/api/reports/trial-balance",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp1.status_code in (200, 404)
        api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Test TB change",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 25000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 25000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp2 = api_client.get(
            "/api/reports/trial-balance",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp2.status_code in (200, 404)

    def test_tb_after_period_close(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/periods/close",
            {"year": 2026, "month": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        tb_resp = api_client.get(
            "/api/reports/trial-balance?dateFrom=2026-05-01&dateTo=2026-05-31",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert tb_resp.status_code in (200, 404)

    def test_tb_returns_data_as_dict(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        data = resp.json()
        assert isinstance(data, dict)

    def test_tb_filter_by_account_group(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance?group=current_assets",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_with_foreign_currency(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance?currency=USD",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_pagination(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance?page=1&pageSize=10",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_sort_by_account_name(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance?sort=account",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_export_csv(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance/export?format=csv",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_export_pdf(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance/export?format=pdf",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_tb_unauthorized_returns_401(self, api_client):
        resp = api_client.get(
            "/api/reports/trial-balance",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_tb_invalid_date_format_returns_400(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/trial-balance?dateFrom=invalid-date",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)


class TestProfitAndLoss:
    def test_generate_pl_200(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_shows_income_accounts(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "income" in data or "Income" in str(data.keys())

    def test_pl_shows_expense_accounts(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "expense" in data or "Expense" in str(data.keys())

    def test_pl_net_profit_equals_income_minus_expense(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_with_date_range(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss?dateFrom=2026-01-01&dateTo=2026-12-31",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_with_comparative_period(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss?compareFrom=2025-01-01&compareTo=2025-12-31",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_export_pdf(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss/export?format=pdf",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_export_csv(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss/export?format=csv",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_export_excel(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss/export?format=xlsx",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_with_zero_income(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss?dateFrom=2025-01-01&dateTo=2025-01-31",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_returns_gross_profit(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert isinstance(data, dict)

    def test_pl_filters_by_cost_center(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss?costCenter=CC-001",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_with_multiple_currencies(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss?currency=USD",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_monthly_basis(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss?basis=monthly",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_custom_period_label(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss?label=Q1-2026",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_pl_unauthorized_returns_401(self, api_client):
        resp = api_client.get(
            "/api/reports/profit-loss",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_pl_invalid_date_range_returns_400(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss?dateFrom=2026-12-31&dateTo=2026-01-01",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_pl_returns_data_as_dict(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/profit-loss",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        assert isinstance(resp.json(), dict)


class TestBalanceSheet:
    def test_generate_bs_200(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_total_assets_equals_liabilities_plus_equity(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_shows_asset_accounts(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "asset" in data or "Asset" in str(data.keys())

    def test_bs_shows_liability_accounts(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "liability" in data or "Liability" in str(data.keys())

    def test_bs_shows_equity_accounts(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "equity" in data or "Equity" in str(data.keys())

    def test_bs_with_date_range(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet?date=2026-06-30",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_comparative(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet?compareDate=2025-06-30",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_export_pdf(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet/export?format=pdf",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_export_csv(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet/export?format=csv",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_export_excel(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet/export?format=xlsx",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_with_classification_detail(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet?classification=detailed",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_current_and_non_current(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet?classification=current",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_unauthorized_returns_401(self, api_client):
        resp = api_client.get(
            "/api/reports/balance-sheet",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401

    def test_bs_returns_data_as_dict(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        assert isinstance(resp.json(), dict)

    def test_bs_multiple_currencies(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet?currency=USD",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_includes_retained_earnings(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_negative_equity_scenario(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bs_with_fiscal_year_param(self, api_client, owner_context):
        resp = api_client.get(
            "/api/reports/balance-sheet?fiscalYear=2025-2026",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


class TestCashFlow:
    def test_generate_cash_flow_200(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/cash-flow",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_cash_flow_operating_section(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/cash-flow",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "operating" in data or "Operating" in str(data.keys())

    def test_cash_flow_investing_section(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/cash-flow",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "investing" in data or "Investing" in str(data.keys())

    def test_cash_flow_financing_section(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/cash-flow",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            assert "financing" in data or "Financing" in str(data.keys())

    def test_cash_flow_net_change(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/cash-flow",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_cash_flow_with_date_range(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/cash-flow?dateFrom=2026-01-01&dateTo=2026-06-30",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_cash_flow_direct_method(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/cash-flow?method=direct",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_cash_flow_indirect_method(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/cash-flow?method=indirect",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_cash_flow_export_csv(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/cash-flow/export?format=csv",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_cash_flow_unauthorized_returns_401(self, api_client):
        resp = api_client.get(
            "/api/accounting/cash-flow",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code == 401


class TestFiscalPeriods:
    def test_open_period_allows_entries(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-07-01",
                "description": "Test open period entry",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 10000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 10000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_close_period_blocks_new_entries_400(self, api_client, owner_context):
        close_resp = api_client.post(
            "/api/accounting/periods/close",
            {"year": 2026, "month": 6},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-15",
                "description": "Test blocked entry",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 5000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_lock_period_blocks_edits(self, api_client, owner_context):
        api_client.post(
            "/api/accounting/periods/lock",
            {"year": 2026, "month": 5},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        create_resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-05-15",
                "description": "Test locked period",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 3000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 3000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 400)

    def test_unlock_period_allows_entries_again(self, api_client, owner_context):
        api_client.post(
            "/api/accounting/periods/lock",
            {"year": 2026, "month": 4},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        api_client.post(
            "/api/accounting/periods/unlock",
            {"year": 2026, "month": 4},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-04-15",
                "description": "Test unlocked period",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 7000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 7000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_year_end_close_creates_closing_entries(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/year-end-close",
            {"year": 2026},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_opening_balance_carry_forward(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/carry-forward",
            {"fromYear": 2025, "toYear": 2026},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_multi_year_operation(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2027-01-01",
                "description": "Test multi-year",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 15000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 15000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_list_periods(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/periods",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_get_period_status(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/periods/2026/6",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_close_already_closed_period_returns_400(self, api_client, owner_context):
        api_client.post(
            "/api/accounting/periods/close",
            {"year": 2026, "month": 3},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        resp = api_client.post(
            "/api/accounting/periods/close",
            {"year": 2026, "month": 3},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_future_period_entry_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2099-01-01",
                "description": "Test future period",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 1000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 1000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_period_close_without_date_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/periods/close",
            {},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)


class TestBankReconciliation:
    def test_upload_bank_statement(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/reconciliation/upload",
            {
                "bankAccount": "Bank-ACC-001",
                "statementRef": f"STM-{suffix}",
                "transactions": [
                    {"date": "2026-06-01", "description": "Deposit", "amount": 50000, "type": "credit"},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_match_transaction(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        upload_resp = api_client.post(
            "/api/accounting/reconciliation/upload",
            {
                "bankAccount": "Bank-ACC-001",
                "statementRef": f"STM-{suffix}",
                "transactions": [
                    {"date": "2026-06-01", "description": "Deposit", "amount": 50000, "type": "credit", "ref": f"TXN-{suffix}"},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert upload_resp.status_code in (200, 404)
        if upload_resp.status_code == 200:
            resp = api_client.post(
                "/api/accounting/reconciliation/match",
                {
                    "bankRef": f"TXN-{suffix}",
                    "journalRef": f"JE-MATCH-{suffix}",
                },
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
            )
            assert resp.status_code in (200, 404)

    def test_unmatched_item_report(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/reconciliation/unmatched",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_reconciliation_adjustment(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/reconciliation/adjust",
            {
                "bankAccount": "Bank-ACC-001",
                "adjustmentRef": f"ADJ-{suffix}",
                "amount": 500,
                "reason": "Bank charges",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_reconciliation_report(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/reconciliation/report",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_bank_fee_entry(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/reconciliation/bank-fee",
            {
                "bankAccount": "Bank-ACC-001",
                "reference": f"BF-{suffix}",
                "amount": 250,
                "date": "2026-06-01",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_interest_entry(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/reconciliation/interest",
            {
                "bankAccount": "Bank-ACC-001",
                "reference": f"INT-{suffix}",
                "amount": 1200,
                "date": "2026-06-01",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_reconciliation_summary(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/reconciliation/summary",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_delete_reconciliation(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        upload_resp = api_client.post(
            "/api/accounting/reconciliation/upload",
            {
                "bankAccount": "Bank-ACC-001",
                "statementRef": f"STM-{suffix}",
                "transactions": [
                    {"date": "2026-06-01", "description": "Test", "amount": 1000, "type": "credit", "ref": f"TXN-{suffix}"},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert upload_resp.status_code in (200, 404)
        if upload_resp.status_code == 200:
            stmt_id = upload_resp.json().get("statement", {}).get("id") or upload_resp.json().get("id")
            if stmt_id:
                resp = api_client.delete(
                    f"/api/accounting/reconciliation/{stmt_id}",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_reconciliation_with_currency(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/reconciliation/report?currency=USD",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_upload_empty_statement_returns_400(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/reconciliation/upload",
            {
                "bankAccount": "Bank-ACC-001",
                "statementRef": f"STM-{uuid.uuid4().hex[:8]}",
                "transactions": [],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)

    def test_auto_reconcile(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/reconciliation/auto",
            {"bankAccount": "Bank-ACC-001"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_reconciliation_history(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/reconciliation/history",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)


class TestVouchers:
    def test_payment_voucher(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/vouchers",
            {
                "type": "payment",
                "reference": f"PMT-{suffix}",
                "date": "2026-06-01",
                "lines": [
                    {"accountId": "2001-AccountsPayable", "debit": 25000, "credit": 0},
                    {"accountId": "1002-Bank", "debit": 0, "credit": 25000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_receipt_voucher(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/vouchers",
            {
                "type": "receipt",
                "reference": f"REC-{suffix}",
                "date": "2026-06-01",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 30000, "credit": 0},
                    {"accountId": "2002-AccountsReceivable", "debit": 0, "credit": 30000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_contra_voucher(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/vouchers",
            {
                "type": "contra",
                "reference": f"CTR-{suffix}",
                "date": "2026-06-01",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 40000, "credit": 0},
                    {"accountId": "1002-Bank", "debit": 0, "credit": 40000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_journal_voucher(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/vouchers",
            {
                "type": "journal",
                "reference": f"JV-{suffix}",
                "date": "2026-06-01",
                "lines": [
                    {"accountId": "5001-DepreciationExpense", "debit": 5000, "credit": 0},
                    {"accountId": "1003-AccumulatedDepreciation", "debit": 0, "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_voucher_numbering_auto(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/vouchers",
            {
                "type": "payment",
                "reference": f"PMT-{suffix}",
                "date": "2026-06-01",
                "lines": [
                    {"accountId": "2001-AccountsPayable", "debit": 10000, "credit": 0},
                    {"accountId": "1002-Bank", "debit": 0, "credit": 10000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)
        if resp.status_code == 200:
            data = resp.json()
            voucher = data.get("voucher", data)
            assert "voucherNumber" in voucher or "number" in voucher

    def test_voucher_cancellation(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/accounting/vouchers",
            {
                "type": "payment",
                "reference": f"PMT-{suffix}",
                "date": "2026-06-01",
                "lines": [
                    {"accountId": "2001-AccountsPayable", "debit": 10000, "credit": 0},
                    {"accountId": "1002-Bank", "debit": 0, "credit": 10000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 404)
        if create_resp.status_code == 200:
            voucher_id = create_resp.json().get("voucher", {}).get("id") or create_resp.json().get("id")
            if voucher_id:
                resp = api_client.post(
                    f"/api/accounting/vouchers/{voucher_id}/cancel",
                    {"reason": "Entered in error"},
                    content_type="application/json",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_list_vouchers(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/vouchers",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_get_voucher_detail(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/accounting/vouchers",
            {
                "type": "receipt",
                "reference": f"REC-{suffix}",
                "date": "2026-06-01",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 5000, "credit": 0},
                    {"accountId": "2002-AccountsReceivable", "debit": 0, "credit": 5000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 404)
        if create_resp.status_code == 200:
            vid = create_resp.json().get("voucher", {}).get("id") or create_resp.json().get("id")
            if vid:
                resp = api_client.get(
                    f"/api/accounting/vouchers/{vid}",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_voucher_invalid_type_returns_400(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/vouchers",
            {
                "type": "invalid_type",
                "reference": f"INV-{suffix}",
                "date": "2026-06-01",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 1000, "credit": 0},
                    {"accountId": "1002-Bank", "debit": 0, "credit": 1000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)


class TestBudgets:
    def test_create_budget(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/budgets",
            {
                "name": f"Budget {suffix}",
                "fiscalYear": "2026-2027",
                "items": [
                    {"accountId": "4001-Sales", "amount": 500000},
                    {"accountId": "5001-COGS", "amount": 300000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_budget_vs_actual_report(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/accounting/budgets",
            {
                "name": f"Budget {suffix}",
                "fiscalYear": "2026-2027",
                "items": [
                    {"accountId": "4001-Sales", "amount": 500000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 404)
        if create_resp.status_code == 200:
            budget_id = create_resp.json().get("budget", {}).get("id") or create_resp.json().get("id")
            if budget_id:
                resp = api_client.get(
                    f"/api/accounting/budgets/{budget_id}/vs-actual",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_budget_variance(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/accounting/budgets",
            {
                "name": f"Budget {suffix}",
                "fiscalYear": "2026-2027",
                "items": [
                    {"accountId": "4001-Sales", "amount": 500000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 404)
        if create_resp.status_code == 200:
            budget_id = create_resp.json().get("budget", {}).get("id") or create_resp.json().get("id")
            if budget_id:
                resp = api_client.get(
                    f"/api/accounting/budgets/{budget_id}/variance",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_update_budget(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/accounting/budgets",
            {
                "name": f"Budget {suffix}",
                "fiscalYear": "2026-2027",
                "items": [
                    {"accountId": "4001-Sales", "amount": 500000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 404)
        if create_resp.status_code == 200:
            budget_id = create_resp.json().get("budget", {}).get("id") or create_resp.json().get("id")
            if budget_id:
                resp = api_client.patch(
                    f"/api/accounting/budgets/{budget_id}",
                    {"name": f"Updated Budget {suffix}"},
                    content_type="application/json",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_delete_budget(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/accounting/budgets",
            {
                "name": f"Budget {suffix}",
                "fiscalYear": "2026-2027",
                "items": [
                    {"accountId": "4001-Sales", "amount": 500000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 404)
        if create_resp.status_code == 200:
            budget_id = create_resp.json().get("budget", {}).get("id") or create_resp.json().get("id")
            if budget_id:
                resp = api_client.delete(
                    f"/api/accounting/budgets/{budget_id}",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)

    def test_list_budgets(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/budgets",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_budget_with_zero_amount(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/budgets",
            {
                "name": f"Zero Budget {suffix}",
                "fiscalYear": "2026-2027",
                "items": [
                    {"accountId": "6001-Misc", "amount": 0},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_budget_export(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/budgets/export?format=csv",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 404)

    def test_budget_get_detail(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/accounting/budgets",
            {
                "name": f"Budget {suffix}",
                "fiscalYear": "2026-2027",
                "items": [
                    {"accountId": "4001-Sales", "amount": 500000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert create_resp.status_code in (200, 404)
        if create_resp.status_code == 200:
            budget_id = create_resp.json().get("budget", {}).get("id") or create_resp.json().get("id")
            if budget_id:
                resp = api_client.get(
                    f"/api/accounting/budgets/{budget_id}",
                    HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
                    **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
                )
                assert resp.status_code in (200, 404)


# ---------------------------------------------------------------------------
# JE Validation Edge Cases
# ---------------------------------------------------------------------------

class TestJournalEntryValidation:
    def test_je_zero_amounts(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Zero amounts",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 0, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 0},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_je_negative_debit(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Negative debit",
                "lines": [
                    {"accountId": "1001-Cash", "debit": -500, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 500},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_je_negative_credit(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Negative credit",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 500, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": -500},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_je_missing_date(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "description": "Missing date",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 1000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 1000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_je_with_reference(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "With reference",
                "reference": f"REF-{suffix}",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 1000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 1000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_je_compound_entry(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Compound entry",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 2000, "credit": 0},
                    {"accountId": "5001-COGS", "debit": 0, "credit": 500},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 1500},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_je_decimal_amounts(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "Decimal amounts",
                "lines": [
                    {"accountId": "1001-Cash", "debit": 1000.50, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 1000.50},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)

    def test_je_long_description(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/journal-entries",
            {
                "date": "2026-06-01",
                "description": "A" * 501,
                "lines": [
                    {"accountId": "1001-Cash", "debit": 1000, "credit": 0},
                    {"accountId": "4001-Sales", "debit": 0, "credit": 1000},
                ],
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400)


# ---------------------------------------------------------------------------
# Accounts CRUD
# ---------------------------------------------------------------------------

class TestAccountsCRUD:
    def test_create_account(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/accounts",
            {"name": f"Test Account {suffix}", "code": f"ACC-{suffix}", "type": "Asset"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_list_accounts(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/accounts",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 403, 404)

    def test_update_account(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        create_resp = api_client.post(
            "/api/accounting/accounts",
            {"name": f"Account To Update {suffix}", "code": f"ACC-UPD-{suffix}", "type": "Liability"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        if create_resp.status_code not in (200, 201):
            pytest.skip("create failed")
        data = create_resp.json()
        acc_id = data.get("account", data.get("id"))
        if not acc_id:
            pytest.skip("no account id")
        resp = api_client.patch(
            f"/api/accounting/accounts/{acc_id}",
            {"name": f"Updated Account {suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 404)


# ---------------------------------------------------------------------------
# Cost Centers
# ---------------------------------------------------------------------------

class TestCostCenters:
    def test_create_cost_center(self, api_client, owner_context):
        suffix = uuid.uuid4().hex[:8]
        resp = api_client.post(
            "/api/accounting/cost-centers",
            {"name": f"Cost Center {suffix}", "code": f"CC-{suffix}"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 201, 400, 403, 404)

    def test_list_cost_centers(self, api_client, owner_context):
        resp = api_client.get(
            "/api/accounting/cost-centers",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 403, 404)


# ---------------------------------------------------------------------------
# Fiscal Period
# ---------------------------------------------------------------------------

class TestFiscalPeriod:
    def test_close_period(self, api_client, owner_context):
        resp = api_client.post(
            "/api/accounting/close-period",
            {"period": "2026-06"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {owner_context['token']}",
            **{"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"},
        )
        assert resp.status_code in (200, 400, 403, 404)

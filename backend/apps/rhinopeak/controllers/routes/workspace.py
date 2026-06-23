from __future__ import annotations

from typing import Any
from urllib.parse import unquote

from django.http import HttpRequest

from apps.rhinopeak.controllers.shared import _cached_json, _invalidate_workspace_cache, _query_int, validated_payload as _validated_payload, bearer_token
from apps.rhinopeak.domain.errors import AppError
from apps.rhinopeak.domain.validation import AccountCreateRequest, AccountUpdateRequest, JournalEntryCreateRequest
from apps.rhinopeak.services.accounting_service import (
    account_ledger,
    balance_sheet,
    close_period,
    create_account,
    create_journal_entry,
    delete_account,
    delete_journal_entry,
    get_journal_entry,
    list_accounts,
    list_account_groups,
    list_journal_entries,
    profit_loss,
    seed_accounts,
    trial_balance,
    update_account,
    validate_accounting_equation,
    delete_journal_entry as delete_je,
)
from apps.rhinopeak.services.advanced_accounting_service import (
    ageing_analysis,
    budget_variance,
    cash_flow_statement,
    comparative_balance_sheet,
    cost_center_report,
    create_budget,
    create_cost_center,
    delete_budget,
    delete_cost_center,
    fund_flow_statement,
    list_budgets,
    list_cost_centers,
    ratio_analysis,
    update_budget,
    update_cost_center,
)
from apps.rhinopeak.services.anomaly_detection_service import run_anomaly_detection
from apps.rhinopeak.services.assistant_service import handle_assistant_command, identify_product_image
from apps.rhinopeak.services.bank_reconciliation_service import (
    delete_bank_statement,
    get_bank_statement,
    import_bank_statement,
    list_bank_statements,
    manual_match,
    parse_bank_statement_pdf,
    reconcile_statement,
    reconciliation_summary,
)
from apps.rhinopeak.services.bill_scan_service import (
    approve_bill_scan,
    get_bill_scan,
    list_bill_scans,
    parse_bill_scan,
    parse_bill_scan_ai,
    upload_bill_scan,
)
from apps.rhinopeak.services.inventory_management_service import (
    ai_reorder_analysis,
    batch_expiry_report,
    create_batch,
    create_godown,
    create_purchase_order,
    create_sales_order,
    create_stock_group,
    create_stock_transfer,
    delete_batch,
    delete_godown,
    delete_purchase_order,
    delete_sales_order,
    delete_stock_group,
    delete_stock_transfer,
    list_batches,
    list_godowns,
    list_purchase_orders,
    list_sales_orders,
    list_stock_groups,
    list_stock_transfers,
    reorder_analysis,
    stock_valuation_report,
    update_batch,
    update_godown,
    update_purchase_order,
    update_sales_order,
)
from apps.rhinopeak.services.mongo_service import (
    accept_invite,
    bootstrap_payload,
    check_workspace_billing_automation,
    complete_payment_session,
    create_cash_bank_account,
    create_credit_entry,
    create_customer,
    create_document,
    create_expense,
    create_expense_category,
    create_inventory_category,
    create_money_movement,
    create_movement,
    create_party,
    create_party_ledger_entry,
    create_payment_session,
    create_product,
    create_purchase,
    create_reminder_log,
    create_reminder_template,
    create_report,
    create_role,
    create_sale,
    create_supplier,
    delete_cash_bank_account,
    delete_document,
    delete_expense,
    delete_expense_category,
    delete_generic_record,
    delete_inventory_category,
    delete_party,
    delete_purchase,
    delete_role,
    delete_sale,
    delete_supplier,
    detail_payload,
    get_dashboard_kpis,
    get_invite,
    invite_user,
    iso_now,
    list_entity_records,
    list_records_since,
    push_sync_operation,
    register_device_token,
    update_billing_plan,
    update_cash_bank_account,
    update_customer,
    update_expense,
    update_expense_category,
    update_generic_record,
    update_inventory_category,
    update_party,
    update_purchase,
    update_role,
    update_settings,
    update_supplier,
    update_user_role,
    workspace_for,
)
from apps.rhinopeak.services.payment_service import initiate_esewa_payment, initiate_khalti_payment, verify_esewa_payment, verify_khalti_payment
from apps.rhinopeak.services.tax_compliance_service import (
    create_tds_entry,
    delete_tds_entry,
    list_tds_entries,
    tds_summary,
    update_tds_entry,
    vat_filing_report,
    vat_summary,
    tax_liability,
)
from apps.rhinopeak.services.voucher_service import VOUCHER_TYPE_META, create_voucher, delete_voucher, get_voucher, list_vouchers
from apps.rhinopeak.domain.voucher_validation import VoucherCreateRequest
from . import delete, get, patch, post


# ── Bootstrap ────────────────────────────────────────────────────────────────

@get(["bootstrap"])
def workspace_bootstrap(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinopeak.controllers.shared import _cache_key
    raw = request.GET.get("include", "")
    include: set[str] | None = None
    if raw.strip():
        include = {key.strip() for key in raw.split(",") if key.strip()}
    key = _cache_key(user["workspaceId"], "bootstrap", user["id"]) + (f":{raw}" if include else "")
    return {"bootstrap": _cached_json(key, lambda: bootstrap_payload(user, include))}


# ── Records / Details ─────────────────────────────────────────────────────────

@get(["records", "None"])
def records_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    page_size = _query_int(request, "page_size", 50, minimum=1, maximum=200)
    page_size = _query_int(request, "pageSize", page_size, minimum=1, maximum=200)
    return list_entity_records(
        user,
        id,
        page=_query_int(request, "page", 1, minimum=1),
        page_size=page_size,
        sort_by=str(request.GET.get("sortBy", "createdAt")),
        sort_order=str(request.GET.get("sortOrder", "desc")),
        include_deleted=request.GET.get("includeDeleted") in {"1", "true", "True"},
    )


@get(["details", "None", ":id"])
def details_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    from urllib.parse import unquote
    # id is the second captured group, there should be entity and record_id
    # The format is details/{entity}/{id}
    return {"detail": detail_payload(user, id, unquote(kw.get("id", "")))}


# ── Sales ─────────────────────────────────────────────────────────────────────

@post(["sales"])
def sales_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_sale(user, body)


@patch(["sales", "None"])
def sales_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    from apps.rhinopeak.services.mongo_service import patch_sale
    return patch_sale(user, id, body)


@delete(["sales", "None"])
def sales_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_sale(user, id)


# ── Parties ───────────────────────────────────────────────────────────────────

@post(["parties"])
def parties_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_party(user, body)


@patch(["parties", "None"])
def parties_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_party(user, id, body)


@delete(["parties", "None"])
def parties_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_party(user, id)


@post(["party-ledger"])
def party_ledger_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_party_ledger_entry(user, body)


# ── Purchases ─────────────────────────────────────────────────────────────────

@post(["purchases"])
def purchases_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_purchase(user, body)


@patch(["purchases", "None"])
def purchases_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_purchase(user, id, body)


@delete(["purchases", "None"])
def purchases_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_purchase(user, id)


# ── Expenses ──────────────────────────────────────────────────────────────────

@post(["expenses"])
def expenses_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_expense(user, body)


@patch(["expenses", "None"])
def expenses_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_expense(user, id, body)


@delete(["expenses", "None"])
def expenses_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_expense(user, id)


@post(["expenses", "categories"])
def expense_categories_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_expense_category(user, body)


@patch(["expenses", "categories", "None"])
def expense_categories_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_expense_category(user, unquote(id), body)


@delete(["expenses", "categories", "None"])
def expense_categories_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_expense_category(user, unquote(id))


# ── Cash & Bank ───────────────────────────────────────────────────────────────

@post(["cash-bank-accounts"])
def cash_bank_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_cash_bank_account(user, body)


@patch(["cash-bank-accounts", "None"])
def cash_bank_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_cash_bank_account(user, id, body)


@delete(["cash-bank-accounts", "None"])
def cash_bank_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_cash_bank_account(user, id)


@post(["money-movements"])
def money_movements_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_money_movement(user, body)


@patch(["money-movements", "None"])
def money_movements_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "money-movements", id, body)


@delete(["money-movements", "None"])
def money_movements_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "money-movements", id)


# ── Documents ─────────────────────────────────────────────────────────────────

@post(["documents"])
def documents_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_document(user, body)


@patch(["documents", "None"])
def documents_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "documents", id, body)


@delete(["documents", "None"])
def documents_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_document(user, id)


# ── Bill Scans ────────────────────────────────────────────────────────────────

@get(["bill-scans"])
def bill_scans_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_bill_scans(
        user,
        page=_query_int(request, "page", 1, minimum=1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["bill-scans", "upload"])
def bill_scans_upload(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return upload_bill_scan(user, body)


@get(["bill-scans", "None"])
def bill_scans_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return get_bill_scan(user, id)


@post(["bill-scans", "None", "parse"])
def bill_scans_parse(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return parse_bill_scan(user, id, body)


@post(["bill-scans", "None", "approve"])
def bill_scans_approve(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return approve_bill_scan(user, id, body)


@post(["bill-scans", "None", "ai", "parse"])
def bill_scans_ai_parse(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return parse_bill_scan_ai(user, id, body)


@patch(["bill-scans", "None"])
def bill_scans_generic_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "bill-scans", id, body)


@delete(["bill-scans", "None"])
def bill_scans_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "bill-scans", id)


# ── Reminders ─────────────────────────────────────────────────────────────────

@post(["reminder-templates"])
def reminder_templates_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_reminder_template(user, body)


@patch(["reminder-templates", "None"])
def reminder_templates_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "reminder-templates", id, body)


@delete(["reminder-templates", "None"])
def reminder_templates_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "reminder-templates", id)


@post(["reminders"])
def reminders_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_reminder_log(user, body)


@patch(["reminders", "None"])
def reminders_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "reminders", id, body)


@delete(["reminders", "None"])
def reminders_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "reminders", id)


# ── Sync ──────────────────────────────────────────────────────────────────────

@post(["sync", "push"])
def sync_push(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return push_sync_operation(user, body)


@get(["sync", "pull"])
def sync_pull(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"bootstrap": bootstrap_payload(user)}


@patch(["sync-operations", "None"])
def sync_operations_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "sync-operations", id, body)


@delete(["sync-operations", "None"])
def sync_operations_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "sync-operations", id)


# ── Customers ─────────────────────────────────────────────────────────────────

@post(["customers"])
def customers_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_customer(user, body)


@patch(["customers", "None"])
def customers_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_customer(user, id, body)


@delete(["customers", "None"])
def customers_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "customers", id)


# ── Suppliers ─────────────────────────────────────────────────────────────────

@post(["suppliers"])
def suppliers_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_supplier(user, body)


@patch(["suppliers", "None"])
def suppliers_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_supplier(user, id, body)


@delete(["suppliers", "None"])
def suppliers_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_supplier(user, id)


@post(["credit-ledger"])
def credit_ledger_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_credit_entry(user, body)


@patch(["credit-ledger", "None"])
def credit_ledger_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "credit-ledger", id, body)


@delete(["credit-ledger", "None"])
def credit_ledger_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "credit-ledger", id)


# ── Inventory ─────────────────────────────────────────────────────────────────

@post(["inventory", "categories"])
def inventory_categories_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_inventory_category(user, body)


@patch(["inventory", "categories", "None"])
def inventory_categories_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_inventory_category(user, unquote(id), body)


@delete(["inventory", "categories", "None"])
def inventory_categories_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_inventory_category(user, unquote(id))


@post(["inventory"])
def inventory_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_product(user, body)


@patch(["inventory", "None"])
def inventory_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "inventory", id, body)


@delete(["inventory", "None"])
def inventory_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "inventory", id)


@post(["inventory", "movements"])
def inventory_movements_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_movement(user, body)


@patch(["inventory-movements", "None"])
def inventory_movements_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "inventory-movements", id, body)


@delete(["inventory-movements", "None"])
def inventory_movements_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "inventory-movements", id)


@get(["inventory", "godowns"])
def inventory_godowns_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"godowns": list_godowns(user["workspaceId"])}


@post(["inventory", "godowns"])
def inventory_godowns_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"godown": create_godown(user["workspaceId"], body)}


@patch(["inventory", "godowns", "None"])
def inventory_godowns_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"godown": update_godown(user["workspaceId"], id, body)}


@delete(["inventory", "godowns", "None"])
def inventory_godowns_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    from apps.rhinopeak.services.inventory_management_service import delete_godown as del_godown
    return del_godown(user["workspaceId"], id)


@get(["inventory", "stock-groups"])
def inventory_stock_groups_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"stockGroups": list_stock_groups(user["workspaceId"])}


@post(["inventory", "stock-groups"])
def inventory_stock_groups_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"stockGroup": create_stock_group(user["workspaceId"], body)}


@delete(["inventory", "stock-groups", "None"])
def inventory_stock_groups_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_stock_group(user["workspaceId"], id)


@get(["inventory", "batches", "expiring"])
def inventory_batches_expiring(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    days = str(request.GET.get("days", "30"))
    return batch_expiry_report(user["workspaceId"], days=int(days) if days.isdigit() else 30)


@get(["inventory", "batches"])
def inventory_batches_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    product_id = str(request.GET.get("productId", "")) or None
    return list_batches(
        user["workspaceId"],
        product_id=product_id,
        page=_query_int(request, "page", 1, minimum=1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["inventory", "batches"])
def inventory_batches_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"batch": create_batch(user["workspaceId"], body)}


@patch(["inventory", "batches", "None"])
def inventory_batches_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"batch": update_batch(user["workspaceId"], id, body)}


@delete(["inventory", "batches", "None"])
def inventory_batches_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_batch(user["workspaceId"], id)


@get(["inventory", "valuation"])
def inventory_valuation(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    method = str(request.GET.get("method", "fifo"))
    return stock_valuation_report(user["workspaceId"], method=method)


@get(["inventory", "purchase-orders"])
def inventory_purchase_orders_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_purchase_orders(
        user["workspaceId"],
        page=_query_int(request, "page", 1, minimum=1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["inventory", "purchase-orders"])
def inventory_purchase_orders_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"purchaseOrder": create_purchase_order(user["workspaceId"], body)}


@patch(["inventory", "purchase-orders", "None"])
def inventory_purchase_orders_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"purchaseOrder": update_purchase_order(user["workspaceId"], id, body)}


@delete(["inventory", "purchase-orders", "None"])
def inventory_purchase_orders_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_purchase_order(user["workspaceId"], id)


@get(["inventory", "sales-orders"])
def inventory_sales_orders_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_sales_orders(
        user["workspaceId"],
        page=_query_int(request, "page", 1, minimum=1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["inventory", "sales-orders"])
def inventory_sales_orders_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"salesOrder": create_sales_order(user["workspaceId"], body)}


@patch(["inventory", "sales-orders", "None"])
def inventory_sales_orders_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"salesOrder": update_sales_order(user["workspaceId"], id, body)}


@delete(["inventory", "sales-orders", "None"])
def inventory_sales_orders_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_sales_order(user["workspaceId"], id)


@get(["inventory", "stock-transfers"])
def inventory_stock_transfers_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_stock_transfers(
        user["workspaceId"],
        page=_query_int(request, "page", 1, minimum=1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["inventory", "stock-transfers"])
def inventory_stock_transfers_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"transfer": create_stock_transfer(user["workspaceId"], body)}


@delete(["inventory", "stock-transfers", "None"])
def inventory_stock_transfers_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_stock_transfer(user["workspaceId"], id)


@get(["inventory", "reorder"])
def inventory_reorder(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    use_ai = request.GET.get("ai", "false").lower() in ("true", "1", "yes")
    if use_ai:
        return ai_reorder_analysis(user["workspaceId"])
    return reorder_analysis(user["workspaceId"])


# ── Reports ───────────────────────────────────────────────────────────────────

@post(["reports"])
def reports_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_report(user, body)


@patch(["reports", "None"])
def reports_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "reports", id, body)


@delete(["reports", "None"])
def reports_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "reports", id)


# ── Settings & Billing ────────────────────────────────────────────────────────

@patch(["settings"])
def settings_update(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return update_settings(user, body)


@patch(["billing", "plan"])
def billing_plan_update(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return update_billing_plan(user, body)


@post(["payments", "initiate"])
def payments_initiate(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinopeak.controllers.shared import validated_payload as _validated_payload
    from apps.rhinopeak.domain.validation import PaymentInitiateRequest
    payload = _validated_payload(PaymentInitiateRequest, body)
    payment_session = create_payment_session(user, payload)
    gateway = str(payment_session["gateway"]).lower()
    amount = float(payment_session["amount"])
    plan = str(payment_session["plan"])
    transaction_uuid = str(payment_session["transactionUuid"])
    if gateway == "khalti":
        result = initiate_khalti_payment(
            transaction_uuid, amount, plan,
            customer_name=user.get("name", ""),
            customer_email=user.get("email", ""),
        )
    else:
        result = initiate_esewa_payment(transaction_uuid, amount, plan)
    return {"payment": result, "transactionUuid": transaction_uuid, "session": payment_session}


@post(["payments", "khalti", "verify"])
def payments_khalti_verify(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinopeak.controllers.shared import validated_payload as _validated_payload
    from apps.rhinopeak.domain.validation import KhaltiVerifyRequest
    payload = _validated_payload(KhaltiVerifyRequest, body)
    pidx = str(payload.get("pidx", ""))
    expected_amount = payload.get("amount")
    result = verify_khalti_payment(pidx, expected_amount=int(expected_amount) if expected_amount else None)
    if result.get("success"):
        transaction_uuid = str(payload.get("transactionUuid") or pidx.removeprefix("demo_"))
        complete_payment_session(transaction_uuid, "Khalti", str(result.get("transaction_id", "")))
    return result


# ── Roles ─────────────────────────────────────────────────────────────────────

@post(["roles"])
def roles_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return create_role(user, body)


@patch(["roles", "None"])
def roles_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_role(user, id, body)


@delete(["roles", "None"])
def roles_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_role(user, id)


# ── Users ─────────────────────────────────────────────────────────────────────

@post(["users", "invite"])
def users_invite(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return invite_user(user, body)


@patch(["users", "None", "role"])
def users_role_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_user_role(user, id, str(body.get("role", "")))


# ── Assistant & AI ────────────────────────────────────────────────────────────

@post(["assistant", "command"])
def assistant_command(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return handle_assistant_command(user, body)


@post(["ai", "identify-product"])
def ai_identify_product(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"result": identify_product_image(str(body.get("image", "")))}


# ── Analytics ─────────────────────────────────────────────────────────────────

@get(["analytics", "anomalies"])
def analytics_anomalies(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    use_ai = request.GET.get("ai", "true").lower() in ("true", "1", "yes")
    return run_anomaly_detection(user["workspaceId"], use_ai=use_ai)


# ── Tax Compliance ────────────────────────────────────────────────────────────

@get(["tax", "vat-summary"])
def tax_vat_summary(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return vat_summary(
        user["workspaceId"],
        from_date=str(request.GET.get("fromDate", "")) or None,
        to_date=str(request.GET.get("toDate", "")) or None,
    )


@get(["tax", "vat-filing-report"])
def tax_vat_filing(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return vat_filing_report(
        user["workspaceId"],
        period=str(request.GET.get("period", "")),
        from_date=str(request.GET.get("fromDate", "")),
        to_date=str(request.GET.get("toDate", "")),
    )


@get(["tax", "tds-summary"])
def tax_tds_summary(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return tds_summary(
        user["workspaceId"],
        from_date=str(request.GET.get("fromDate", "")) or None,
        to_date=str(request.GET.get("toDate", "")) or None,
    )


@get(["tax", "tds"])
def tax_tds_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    status = str(request.GET.get("status", "")) or None
    return list_tds_entries(
        user["workspaceId"],
        status=status,
        page=_query_int(request, "page", 1, minimum=1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["tax", "tds"])
def tax_tds_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"tdsEntry": create_tds_entry(user["workspaceId"], body)}


@patch(["tax", "tds", "None"])
def tax_tds_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"tdsEntry": update_tds_entry(user["workspaceId"], id, body)}


@delete(["tax", "tds", "None"])
def tax_tds_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_tds_entry(user["workspaceId"], id)


@get(["tax", "liability"])
def tax_liability_endpoint(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return tax_liability(user["workspaceId"])


# ── Bank Reconciliation ───────────────────────────────────────────────────────

@get(["bank-reconciliation", "summary"])
def bank_recon_summary(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return reconciliation_summary(user["workspaceId"])


@get(["bank-reconciliation", "statements"])
def bank_recon_statements_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_bank_statements(
        user["workspaceId"],
        page=_query_int(request, "page", 1, minimum=1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["bank-reconciliation", "statements"])
def bank_recon_statements_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"statement": import_bank_statement(user["workspaceId"], body)}


@post(["bank-reconciliation", "parse-pdf"])
def bank_recon_parse_pdf(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return parse_bank_statement_pdf(body)


@get(["bank-reconciliation", "statements", "None"])
def bank_recon_statements_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"statement": get_bank_statement(user["workspaceId"], id)}


@delete(["bank-reconciliation", "statements", "None"])
def bank_recon_statements_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_bank_statement(user["workspaceId"], id)


@post(["bank-reconciliation", "statements", "None", "reconcile"])
def bank_recon_statements_reconcile(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return reconcile_statement(user["workspaceId"], id)


@post(["bank-reconciliation", "statements", "None", "match"])
def bank_recon_statements_match(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return manual_match(
        user["workspaceId"],
        id,
        int(body.get("statementEntryIdx", 0)),
        str(body.get("journalId", "")),
    )


# ── Accounting ────────────────────────────────────────────────────────────────

@post(["accounting", "seed"])
def accounting_seed(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"accounts": seed_accounts(user["workspaceId"])}


@get(["accounting", "accounts"])
def accounting_accounts_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"accounts": list_accounts(user["workspaceId"])}


@get(["accounting", "accounts", "groups"])
def accounting_account_groups(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"groups": list_account_groups()}


@post(["accounting", "accounts"])
def accounting_accounts_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"account": create_account(user["workspaceId"], _validated_payload(AccountCreateRequest, body))}


@patch(["accounting", "accounts", "None"])
def accounting_accounts_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"account": update_account(user["workspaceId"], id, _validated_payload(AccountUpdateRequest, body))}


@delete(["accounting", "accounts", "None"])
def accounting_accounts_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_account(user["workspaceId"], id)


@post(["accounting", "journal-entries"])
def accounting_journal_entries_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"journalEntry": create_journal_entry(user["workspaceId"], user["id"], user["name"], _validated_payload(JournalEntryCreateRequest, body))}


@get(["accounting", "journal-entries"])
def accounting_journal_entries_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_journal_entries(
        user["workspaceId"],
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
        from_date=str(request.GET.get("fromDate", "")) or None,
        to_date=str(request.GET.get("toDate", "")) or None,
        account_id=str(request.GET.get("accountId", "")) or None,
    )


@get(["accounting", "journal-entries", "None"])
def accounting_journal_entries_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"journalEntry": get_journal_entry(user["workspaceId"], id)}


@delete(["accounting", "journal-entries", "None"])
def accounting_journal_entries_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_journal_entry(user["workspaceId"], id)


@post(["accounting", "close-period"])
def accounting_close_period(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"journalEntry": close_period(
        user["workspaceId"],
        user["id"],
        user["name"],
        period_end_date=str(body.get("periodEndDate", "")) or None,
    )}


@get(["accounting", "trial-balance"])
def accounting_trial_balance(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return trial_balance(user["workspaceId"])


@get(["accounting", "profit-loss"])
def accounting_profit_loss(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return profit_loss(
        user["workspaceId"],
        from_date=str(request.GET.get("fromDate", "")) or None,
        to_date=str(request.GET.get("toDate", "")) or None,
    )


@get(["accounting", "balance-sheet"])
def accounting_balance_sheet(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return balance_sheet(user["workspaceId"])


@get(["accounting", "validate"])
def accounting_validate(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return validate_accounting_equation(user["workspaceId"])


@get(["accounting", "accounts", "None", "ledger"])
def accounting_account_ledger(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return account_ledger(
        user["workspaceId"],
        id,
        from_date=str(request.GET.get("fromDate", "")) or None,
        to_date=str(request.GET.get("toDate", "")) or None,
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


# ── Vouchers ──────────────────────────────────────────────────────────────────

@get(["accounting", "voucher-types"])
def accounting_voucher_types(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"types": [{"slug": k, **v} for k, v in VOUCHER_TYPE_META.items()]}


@post(["accounting", "vouchers"])
def accounting_vouchers_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"voucher": create_voucher(user["workspaceId"], user["id"], user["name"], _validated_payload(VoucherCreateRequest, body))}


@get(["accounting", "vouchers"])
def accounting_vouchers_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_vouchers(
        user["workspaceId"],
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
        from_date=str(request.GET.get("fromDate", "")) or None,
        to_date=str(request.GET.get("toDate", "")) or None,
        voucher_type=str(request.GET.get("voucherType", "")) or None,
    )


@get(["accounting", "vouchers", "None"])
def accounting_vouchers_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"voucher": get_voucher(user["workspaceId"], id)}


@delete(["accounting", "vouchers", "None"])
def accounting_vouchers_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_voucher(user["workspaceId"], id)


# ── Advanced Accounting ───────────────────────────────────────────────────────

@get(["accounting", "cash-flow"])
def accounting_cash_flow(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return cash_flow_statement(
        user["workspaceId"],
        from_date=str(request.GET.get("fromDate", "")) or None,
        to_date=str(request.GET.get("toDate", "")) or None,
    )


@get(["accounting", "fund-flow"])
def accounting_fund_flow(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return fund_flow_statement(
        user["workspaceId"],
        from_date=str(request.GET.get("fromDate", "")) or None,
        to_date=str(request.GET.get("toDate", "")) or None,
    )


@get(["accounting", "ratios"])
def accounting_ratios(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return ratio_analysis(user["workspaceId"])


@get(["accounting", "ageing"])
def accounting_ageing(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return ageing_analysis(
        user["workspaceId"],
        ageing_type=str(request.GET.get("type", "Receivables")),
    )


@get(["accounting", "comparative-balance-sheet"])
def accounting_comparative_bs(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return comparative_balance_sheet(
        user["workspaceId"],
        previous_period=str(request.GET.get("previousPeriod", "")) or None,
        current_period=str(request.GET.get("currentPeriod", "")) or None,
    )


# ── Cost Centers ──────────────────────────────────────────────────────────────

@get(["accounting", "cost-centers", "report"])
def accounting_cost_centers_report(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"report": cost_center_report(user["workspaceId"])}


@get(["accounting", "cost-centers"])
def accounting_cost_centers_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"costCenters": list_cost_centers(user["workspaceId"])}


@post(["accounting", "cost-centers"])
def accounting_cost_centers_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"costCenter": create_cost_center(user["workspaceId"], body)}


@patch(["accounting", "cost-centers", "None"])
def accounting_cost_centers_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"costCenter": update_cost_center(user["workspaceId"], id, body)}


@delete(["accounting", "cost-centers", "None"])
def accounting_cost_centers_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_cost_center(user["workspaceId"], id)


# ── Budgets ───────────────────────────────────────────────────────────────────

@get(["accounting", "budgets", "variance"])
def accounting_budgets_variance(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"report": budget_variance(user["workspaceId"])}


@get(["accounting", "budgets"])
def accounting_budgets_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"budgets": list_budgets(user["workspaceId"])}


@post(["accounting", "budgets"])
def accounting_budgets_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"budget": create_budget(user["workspaceId"], body)}


@patch(["accounting", "budgets", "None"])
def accounting_budgets_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"budget": update_budget(user["workspaceId"], id, body)}


@delete(["accounting", "budgets", "None"])
def accounting_budgets_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_budget(user["workspaceId"], id)


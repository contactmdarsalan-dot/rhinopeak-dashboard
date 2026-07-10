from __future__ import annotations

from typing import Any
from urllib.parse import unquote

from django.http import HttpRequest

from apps.rhinokhata.controllers.shared import _cached_json, _invalidate_workspace_cache, _query_int, validated_payload as _validated_payload, bearer_token
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.domain.validation import AccountCreateRequest, AccountUpdateRequest, JournalEntryCreateRequest
from apps.rhinokhata.services.immutable_ledger_service import (
    create_reversal_entry, correct_journal_entry, get_entry_audit_trail,
    validate_control_accounts, atomic_journal_post,
)
from apps.rhinokhata.services.period_lock_service import (
    validate_date_in_open_period, list_periods, lock_period,
    unlock_period, close_period as close_fiscal_period, get_period_status,
)
from apps.rhinokhata.services.reporting_engine import (
    refresh_materialized_view, get_materialized_view,
    list_materialized_views, refresh_all_views, financial_snapshot,
)
from apps.rhinokhata.services.journal_generator_service import (
    generate_journal_entry, list_registered_journalizers,
)
from apps.rhinokhata.services.multi_dimension_service import (
    create_branch, list_branches, get_branch, update_branch, delete_branch,
    post_dimension_journal, dimension_trial_balance,
    dimension_profit_loss, dimension_balance_sheet,
)
from apps.rhinokhata.services.annex_compliance import (
    generate_annex_5, generate_annex_6,
)
from apps.rhinokhata.services.accounting_service import (
    _now,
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
    drill_down,
    ledger_to_journal,
)
from apps.rhinokhata.services.advanced_accounting_service import (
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
from apps.rhinokhata.services.anomaly_detection_service import run_anomaly_detection
from apps.rhinokhata.services.assistant_service import handle_assistant_command, identify_product_image
from apps.rhinokhata.services.bank_reconciliation_service import (
    delete_bank_statement,
    get_bank_statement,
    import_bank_statement,
    list_bank_statements,
    manual_match,
    parse_bank_statement_pdf,
    reconcile_statement,
    reconciliation_summary,
)
from apps.rhinokhata.services.bill_scan_service import (
    approve_bill_scan,
    get_bill_scan,
    list_bill_scans,
    parse_bill_scan,
    parse_bill_scan_ai,
    upload_bill_scan,
)
from apps.rhinokhata.services.inventory_management_service import (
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
from apps.rhinokhata.services.mongo_service import (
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
    setup_business_profile,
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
from apps.rhinokhata.services.payment_service import initiate_esewa_payment, initiate_khalti_payment, verify_esewa_payment, verify_khalti_payment
from apps.rhinokhata.services.tax_compliance_service import (
    create_tds_entry,
    delete_tds_entry,
    list_tds_entries,
    tds_summary,
    update_tds_entry,
    vat_filing_report,
    vat_summary,
    tax_liability,
)
from apps.rhinokhata.services.voucher_service import VOUCHER_TYPE_META, create_voucher, delete_voucher, get_voucher, list_vouchers
from apps.rhinokhata.domain.voucher_validation import VoucherCreateRequest
from apps.rhinokhata.services.accounting_modules import (
    # Purchase flow
    create_purchase_order as mod_create_po,
    list_purchase_orders as mod_list_pos,
    get_purchase_order as mod_get_po,
    update_purchase_order as mod_update_po,
    create_grn as mod_create_grn,
    list_grns as mod_list_grns,
    get_grn as mod_get_grn,
    create_supplier_invoice as mod_create_si,
    list_supplier_invoices as mod_list_sis,
    get_supplier_invoice as mod_get_si,
    create_gdn as mod_create_gdn,
    # FX
    upsert_fx_rate,
    list_fx_rates,
    get_fx_rate,
    run_fx_revaluation,
    list_fx_revaluations,
    # ECL / Bad Debt
    calculate_ecl,
    post_ecl_provision,
    write_off_bad_debt,
    list_ecl_provisions,
    list_bad_debt_writeoffs,
    # Fixed Assets
    register_fixed_asset,
    list_fixed_assets,
    get_fixed_asset,
    update_fixed_asset,
    dispose_fixed_asset,
    calculate_depreciation,
    run_depreciation,
    list_depreciation_runs,
    # Payroll
    process_payroll,
    list_payroll_runs,
    get_payroll_run,
    # Manufacturing Accounting
    post_manufacturing_entry,
    list_manufacturing_entries,
    # Adjusting Entries
    create_accrual_entry,
    create_prepayment_entry,
    create_provision_entry,
    list_adjusting_entries,
    # Sales Order flow
    create_sales_order as mod_create_so,
    list_sales_orders as mod_list_sos,
    get_sales_order as mod_get_so,
    update_sales_order as mod_update_so,
    create_sales_invoice,
    list_sales_invoices,
    get_sales_invoice,
    # Adjusted Trial Balance
    adjusted_trial_balance,
    # Inventory Adjustment
    post_inventory_adjustment,
    # Operational integration
    post_grn_accounting,
    post_gdn_accounting,
    post_manufacturing_completion_accounting,
    # VAT Register
    vat_register,
    # Financial Statement Detail
    financial_statement_detail,
)
from . import delete, get, patch, post


# ── Bootstrap ────────────────────────────────────────────────────────────────

@get(["bootstrap"])
def workspace_bootstrap(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.controllers.shared import _cache_key
    raw = request.GET.get("include", "")
    include: set[str] | None = None
    if raw.strip():
        include = {key.strip() for key in raw.split(",") if key.strip()}
    key = _cache_key(user["workspaceId"], "bootstrap", user["id"]) + (f":{raw}" if include else "")
    return {"bootstrap": _cached_json(key, lambda: bootstrap_payload(user, include))}


# ── Records / Details ─────────────────────────────────────────────────────────

@get(["records", ":id"])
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


@get(["details", ":entity", ":id"])
def details_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    from urllib.parse import unquote
    # entity is the first captured group, id is the second
    # The format is details/{entity}/{id}
    entity = kw.get("entity", "")
    return {"detail": detail_payload(user, entity, unquote(id))}


# ── Sales ─────────────────────────────────────────────────────────────────────

@post(["sales"])
def sales_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_sale(user, body)}


@patch(["sales", ":id"])
def sales_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.services.mongo_service import patch_sale
    return patch_sale(user, id, body)


@delete(["sales", ":id"])
def sales_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_sale(user, id)


# ── Parties ───────────────────────────────────────────────────────────────────

@post(["parties"])
def parties_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_party(user, body)}


@patch(["parties", ":id"])
def parties_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_party(user, id, body)


@delete(["parties", ":id"])
def parties_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_party(user, id)


@post(["party-ledger"])
def party_ledger_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_party_ledger_entry(user, body)}


# ── Purchases ─────────────────────────────────────────────────────────────────

@post(["purchases"])
def purchases_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_purchase(user, body)}


@patch(["purchases", ":id"])
def purchases_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_purchase(user, id, body)


@delete(["purchases", ":id"])
def purchases_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_purchase(user, id)


# ── Expenses ──────────────────────────────────────────────────────────────────

@post(["expenses"])
def expenses_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_expense(user, body)}


@patch(["expenses", ":id"])
def expenses_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_expense(user, id, body)


@delete(["expenses", ":id"])
def expenses_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_expense(user, id)


@post(["expenses", "categories"])
def expense_categories_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_expense_category(user, body)}


@patch(["expenses", "categories", ":id"])
def expense_categories_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_expense_category(user, unquote(id), body)


@delete(["expenses", "categories", ":id"])
def expense_categories_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_expense_category(user, unquote(id))


# ── Cash & Bank ───────────────────────────────────────────────────────────────

@post(["cash-bank-accounts"])
def cash_bank_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_cash_bank_account(user, body)}


@patch(["cash-bank-accounts", ":id"])
def cash_bank_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_cash_bank_account(user, id, body)


@delete(["cash-bank-accounts", ":id"])
def cash_bank_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_cash_bank_account(user, id)


@post(["money-movements"])
def money_movements_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_money_movement(user, body)}


@patch(["money-movements", ":id"])
def money_movements_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "money-movements", id, body)


@delete(["money-movements", ":id"])
def money_movements_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "money-movements", id)


# ── Documents (File Upload) ──────────────────────────────────────────────────────

@post(["documents", "upload"])
def documents_upload(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.services.file_storage_service import save_file
    from apps.rhinokhata.data.mongo import collection as _collection
    from bson.objectid import ObjectId

    workspace_id = user["workspaceId"]
    file = request.FILES.get("file")
    if not file:
        raise AppError(400, "No file provided.")

    file_bytes = file.read()
    entity_id = str(ObjectId())
    result = save_file(workspace_id, "documents", entity_id, file_bytes, file.name)

    now = iso_now()
    doc_doc = {
        "id": entity_id,
        "workspaceId": workspace_id,
        "name": file.name,
        "recordType": "documents",
        "recordId": entity_id,
        "fileName": file.name,
        "mimeType": result["mimeType"],
        "size": result["size"],
        "urlPath": result["urlPath"],
        "uploadedBy": user["id"],
        "createdAt": now,
        "updatedAt": now,
    }
    _collection("records").insert_one(doc_doc)
    return {"data": {"document": doc_doc}, "bootstrap": bootstrap_payload(user)}


@get(["documents"])
def documents_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.data.mongo import collection as _collection
    page = max(1, int(request.GET.get("page", 1)))
    page_size = min(200, max(1, int(request.GET.get("pageSize", 50))))
    skip = (page - 1) * page_size
    query = {"workspaceId": user["workspaceId"], "recordType": "documents"}
    total = _collection("records").count_documents(query)
    docs = list(
        _collection("records")
        .find(query)
        .sort("createdAt", -1)
        .skip(skip)
        .limit(page_size)
    )
    return {
        "documents": docs,
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, (total + page_size - 1) // page_size) if total else 0,
        },
    }


@post(["documents"])
def documents_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.data.mongo import collection as _collection
    from apps.rhinokhata.domain.security import make_id as _make_id

    name = body.get("name", "").strip()
    if not name:
        raise AppError(400, "Document name is required.")

    now = iso_now()
    doc_doc = {
        "id": body.get("id") or _make_id("DOC"),
        "workspaceId": user["workspaceId"],
        "name": name,
        "recordType": "documents",
        "recordId": body.get("recordId", ""),
        "fileName": body.get("fileName", name),
        "mimeType": body.get("mimeType", "application/octet-stream"),
        "size": body.get("size", 0),
        "urlPath": body.get("urlPath", ""),
        "uploadedBy": user["id"],
        "createdAt": now,
        "updatedAt": now,
    }
    _collection("records").insert_one(doc_doc)
    return {"data": {"document": doc_doc}, "bootstrap": bootstrap_payload(user)}


@patch(["documents", ":id"])
def documents_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.data.mongo import collection as _collection
    from apps.rhinokhata.services.normalization_service import iso_now

    doc = _collection("records").find_one({"id": id, "workspaceId": user["workspaceId"]})
    if not doc:
        raise AppError(404, "Document not found.")

    updates = {}
    for field in ("name", "recordType", "recordId", "fileName", "mimeType", "size", "urlPath"):
        if field in body:
            updates[field] = body[field]
    updates["updatedAt"] = iso_now()

    _collection("records").update_one({"id": id}, {"$set": updates})
    doc.update(updates)
    return {"record": doc, "bootstrap": bootstrap_payload(user)}


@delete(["documents", ":id"])
def documents_delete_file(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.services.file_storage_service import delete_file
    from apps.rhinokhata.data.mongo import collection as _collection

    doc = _collection("records").find_one({"id": id, "workspaceId": user["workspaceId"]})
    if not doc:
        raise AppError(404, "Document not found.")
    url_path = doc.get("urlPath", "")
    if url_path:
        delete_file(url_path)
    _collection("records").delete_one({"id": id})
    return {"ok": True, "bootstrap": bootstrap_payload(user)}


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


@get(["bill-scans", ":id"])
def bill_scans_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return get_bill_scan(user, id)


@post(["bill-scans", ":id", "parse"])
def bill_scans_parse(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return parse_bill_scan(user, id, body)


@post(["bill-scans", ":id", "approve"])
def bill_scans_approve(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return approve_bill_scan(user, id, body)


@post(["bill-scans", ":id", "ai", "parse"])
def bill_scans_ai_parse(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return parse_bill_scan_ai(user, id, body)


@patch(["bill-scans", ":id"])
def bill_scans_generic_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "bill-scans", id, body)


@delete(["bill-scans", ":id"])
def bill_scans_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "bill-scans", id)


# ── Reminders ─────────────────────────────────────────────────────────────────

@post(["reminder-templates"])
def reminder_templates_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_reminder_template(user, body)}


@patch(["reminder-templates", ":id"])
def reminder_templates_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "reminder-templates", id, body)


@delete(["reminder-templates", ":id"])
def reminder_templates_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "reminder-templates", id)


@post(["reminders"])
def reminders_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_reminder_log(user, body)}


@patch(["reminders", ":id"])
def reminders_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "reminders", id, body)


@delete(["reminders", ":id"])
def reminders_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "reminders", id)


# ── Sync ──────────────────────────────────────────────────────────────────────

@post(["sync", "push"])
def sync_push(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": push_sync_operation(user, body)}


@get(["sync", "pull"])
def sync_pull(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"bootstrap": bootstrap_payload(user)}


@patch(["sync-operations", ":id"])
def sync_operations_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "sync-operations", id, body)


@delete(["sync-operations", ":id"])
def sync_operations_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "sync-operations", id)


# ── Customers ─────────────────────────────────────────────────────────────────

@post(["customers"])
def customers_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_customer(user, body)}


@patch(["customers", ":id"])
def customers_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_customer(user, id, body)


@delete(["customers", ":id"])
def customers_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "customers", id)


# ── Suppliers ─────────────────────────────────────────────────────────────────

@post(["suppliers"])
def suppliers_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_supplier(user, body)}


@patch(["suppliers", ":id"])
def suppliers_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_supplier(user, id, body)


@delete(["suppliers", ":id"])
def suppliers_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_supplier(user, id)


@post(["credit-ledger"])
def credit_ledger_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_credit_entry(user, body)}


@patch(["credit-ledger", ":id"])
def credit_ledger_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "credit-ledger", id, body)


@delete(["credit-ledger", ":id"])
def credit_ledger_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "credit-ledger", id)


# ── Inventory ─────────────────────────────────────────────────────────────────

@post(["inventory", "categories"])
def inventory_categories_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_inventory_category(user, body)}


@patch(["inventory", "categories", ":id"])
def inventory_categories_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_inventory_category(user, unquote(id), body)


@delete(["inventory", "categories", ":id"])
def inventory_categories_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_inventory_category(user, unquote(id))


@post(["inventory"])
def inventory_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_product(user, body)}


@patch(["inventory", ":id"])
def inventory_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "inventory", id, body)


@delete(["inventory", ":id"])
def inventory_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "inventory", id)


@post(["inventory", "movements"])
def inventory_movements_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_movement(user, body)}


@patch(["inventory-movements", ":id"])
def inventory_movements_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "inventory-movements", id, body)


@delete(["inventory-movements", ":id"])
def inventory_movements_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_generic_record(user, "inventory-movements", id)


@get(["inventory", "godowns"])
def inventory_godowns_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"godowns": list_godowns(user["workspaceId"])}


@post(["inventory", "godowns"])
def inventory_godowns_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_godown(user["workspaceId"], body)}


@patch(["inventory", "godowns", ":id"])
def inventory_godowns_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"godown": update_godown(user["workspaceId"], id, body)}


@delete(["inventory", "godowns", ":id"])
def inventory_godowns_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.services.inventory_management_service import delete_godown as del_godown
    return del_godown(user["workspaceId"], id)


@get(["inventory", "stock-groups"])
def inventory_stock_groups_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"stockGroups": list_stock_groups(user["workspaceId"])}


@post(["inventory", "stock-groups"])
def inventory_stock_groups_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_stock_group(user["workspaceId"], body)}


@get(["inventory", "stock-groups", ":id"])
def inventory_stock_groups_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.data.mongo import collection as _collection
    sg = _collection("stock_groups").find_one({"workspaceId": user["workspaceId"], "stockGroupId": id})
    if not sg:
        raise AppError(404, "Stock group not found.")
    sg.pop("_id", None)
    return {"stockGroup": sg}


@delete(["inventory", "stock-groups", ":id"])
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
    return {"data": create_batch(user["workspaceId"], body)}


@patch(["inventory", "batches", ":id"])
def inventory_batches_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"batch": update_batch(user["workspaceId"], id, body)}


@delete(["inventory", "batches", ":id"])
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
    return {"data": create_purchase_order(user["workspaceId"], body)}


@patch(["inventory", "purchase-orders", ":id"])
def inventory_purchase_orders_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"purchaseOrder": update_purchase_order(user["workspaceId"], id, body)}


@delete(["inventory", "purchase-orders", ":id"])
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
    return {"data": create_sales_order(user["workspaceId"], body)}


@patch(["inventory", "sales-orders", ":id"])
def inventory_sales_orders_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"salesOrder": update_sales_order(user["workspaceId"], id, body)}


@delete(["inventory", "sales-orders", ":id"])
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
    return {"data": create_stock_transfer(user["workspaceId"], body)}


@delete(["inventory", "stock-transfers", ":id"])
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
    return {"data": create_report(user, body)}


@patch(["reports", ":id"])
def reports_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_generic_record(user, "reports", id, body)


@delete(["reports", ":id"])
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
    from apps.rhinokhata.controllers.shared import validated_payload as _validated_payload
    from apps.rhinokhata.domain.validation import PaymentInitiateRequest
    idempotency_key = request.META.get("HTTP_IDEMPOTENCY_KEY") or request.headers.get("Idempotency-Key") or body.get("idempotencyKey")
    payload = _validated_payload(PaymentInitiateRequest, body)
    payment_session = create_payment_session(user, payload, idempotency_key=idempotency_key)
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
    from apps.rhinokhata.controllers.shared import validated_payload as _validated_payload
    from apps.rhinokhata.domain.validation import KhaltiVerifyRequest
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
    return {"data": create_role(user, body)}


@patch(["roles", ":id"])
def roles_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_role(user, id, body)


@delete(["roles", ":id"])
def roles_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_role(user, id)


# ── Users ─────────────────────────────────────────────────────────────────────

@post(["users", "invite"])
def users_invite(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": invite_user(user, body)}


@patch(["users", ":id", "role"])
def users_role_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return update_user_role(user, id, str(body.get("role", "")))


# ── Assistant & AI ────────────────────────────────────────────────────────────

@post(["assistant", "command"])
def assistant_command(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": handle_assistant_command(user, body)}


@post(["ai", "identify-product"])
def ai_identify_product(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": identify_product_image(str(body.get("image", "")))}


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
    return {"data": create_tds_entry(user["workspaceId"], body)}


@patch(["tax", "tds", ":id"])
def tax_tds_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"tdsEntry": update_tds_entry(user["workspaceId"], id, body)}


@delete(["tax", "tds", ":id"])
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
    return {"data": import_bank_statement(user["workspaceId"], body)}


@post(["bank-reconciliation", "parse-pdf"])
def bank_recon_parse_pdf(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return parse_bank_statement_pdf(body)


@get(["bank-reconciliation", "statements", ":id"])
def bank_recon_statements_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"statement": get_bank_statement(user["workspaceId"], id)}


@delete(["bank-reconciliation", "statements", ":id"])
def bank_recon_statements_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_bank_statement(user["workspaceId"], id)


@post(["bank-reconciliation", "statements", ":id", "reconcile"])
def bank_recon_statements_reconcile(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return reconcile_statement(user["workspaceId"], id)


@post(["bank-reconciliation", "statements", ":id", "match"])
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
    return {"data": seed_accounts(user["workspaceId"])}


@get(["accounting", "accounts"])
def accounting_accounts_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"accounts": list_accounts(user["workspaceId"])}


@get(["accounting", "accounts", "groups"])
def accounting_account_groups(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"groups": list_account_groups()}


@post(["accounting", "accounts"])
def accounting_accounts_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_account(user["workspaceId"], _validated_payload(AccountCreateRequest, body))}


@patch(["accounting", "accounts", ":id"])
def accounting_accounts_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"account": update_account(user["workspaceId"], id, _validated_payload(AccountUpdateRequest, body))}


@delete(["accounting", "accounts", ":id"])
def accounting_accounts_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_account(user["workspaceId"], id)


@post(["accounting", "journal-entries"])
def accounting_journal_entries_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_journal_entry(user["workspaceId"], user["id"], user["name"], _validated_payload(JournalEntryCreateRequest, body))}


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


@get(["accounting", "journal-entries", ":id"])
def accounting_journal_entries_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"journalEntry": get_journal_entry(user["workspaceId"], id)}


@delete(["accounting", "journal-entries", ":id"])
def accounting_journal_entries_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_journal_entry(user["workspaceId"], id)


@post(["accounting", "close-period"])
def accounting_close_period(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": close_period(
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


@get(["accounting", "accounts", ":id", "ledger"])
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
    return {"data": create_voucher(user["workspaceId"], user["id"], user["name"], _validated_payload(VoucherCreateRequest, body))}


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


@get(["accounting", "vouchers", ":id"])
def accounting_vouchers_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"voucher": get_voucher(user["workspaceId"], id)}


@delete(["accounting", "vouchers", ":id"])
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
    return {"data": create_cost_center(user["workspaceId"], body)}


@patch(["accounting", "cost-centers", ":id"])
def accounting_cost_centers_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"costCenter": update_cost_center(user["workspaceId"], id, body)}


@delete(["accounting", "cost-centers", ":id"])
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
    return {"data": create_budget(user["workspaceId"], body)}


@patch(["accounting", "budgets", ":id"])
def accounting_budgets_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"budget": update_budget(user["workspaceId"], id, body)}


@delete(["accounting", "budgets", ":id"])
def accounting_budgets_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_budget(user["workspaceId"], id)


# ── Drill-down (Financial Statement → Ledger → Journal → Source) ─────────

@get(["accounting", "drill-down", ":id"])
def accounting_drill_down(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return drill_down(user["workspaceId"], id)


@get(["accounting", "ledger-to-journal", ":accountId"])
def accounting_ledger_to_journal(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], accountId: str, **kw: Any) -> dict[str, Any]:
    return ledger_to_journal(
        user["workspaceId"],
        accountId,
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


# ── Purchase Orders ──────────────────────────────────────────────────────

@get(["accounting", "purchase-orders"])
def mod_purchase_orders_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return mod_list_pos(
        user["workspaceId"],
        status=str(request.GET.get("status", "")) or None,
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["accounting", "purchase-orders"])
def mod_purchase_orders_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": mod_create_po(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "purchase-orders", ":id"])
def mod_purchase_orders_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return mod_get_po(user["workspaceId"], id)


@patch(["accounting", "purchase-orders", ":id"])
def mod_purchase_orders_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"purchaseOrder": mod_update_po(user["workspaceId"], id, body)}


# ── GRN (Goods Received Note) ────────────────────────────────────────────

@get(["accounting", "grns"])
def mod_grns_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return mod_list_grns(
        user["workspaceId"],
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["accounting", "grns"])
def mod_grns_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": mod_create_grn(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "grns", ":id"])
def mod_grns_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return mod_get_grn(user["workspaceId"], id)


# ── Supplier Invoices ────────────────────────────────────────────────────

@get(["accounting", "supplier-invoices"])
def mod_supplier_invoices_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return mod_list_sis(
        user["workspaceId"],
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["accounting", "supplier-invoices"])
def mod_supplier_invoices_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": mod_create_si(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "supplier-invoices", ":id"])
def mod_supplier_invoices_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return mod_get_si(user["workspaceId"], id)


# ── GDN (Goods Dispatch Note) ────────────────────────────────────────────

@post(["accounting", "gdns"])
def mod_gdns_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": mod_create_gdn(user["workspaceId"], user["id"], user["name"], body)}


# ── FX Rates ─────────────────────────────────────────────────────────────

@get(["accounting", "fx-rates"])
def mod_fx_rates_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"fxRates": list_fx_rates(user["workspaceId"], currency=str(request.GET.get("currency", "")) or None)}


@post(["accounting", "fx-rates"])
def mod_fx_rates_upsert(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": upsert_fx_rate(user["workspaceId"], body)}


@get(["accounting", "fx-rates", ":currency"])
def mod_fx_rates_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], currency: str, **kw: Any) -> dict[str, Any]:
    return get_fx_rate(user["workspaceId"], currency, as_of_date=str(request.GET.get("asOfDate", "")) or None)


# ── FX Revaluations ──────────────────────────────────────────────────────

@post(["accounting", "fx-revaluations"])
def mod_fx_revaluations_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": run_fx_revaluation(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "fx-revaluations"])
def mod_fx_revaluations_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_fx_revaluations(
        user["workspaceId"],
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


# ── ECL / Bad Debt ───────────────────────────────────────────────────────

@get(["accounting", "ecl", "calculate"])
def mod_ecl_calculate(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return calculate_ecl(user["workspaceId"], as_of_date=str(request.GET.get("asOfDate", "")) or None)


@post(["accounting", "ecl", "provisions"])
def mod_ecl_provisions_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": post_ecl_provision(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "ecl", "provisions"])
def mod_ecl_provisions_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_ecl_provisions(
        user["workspaceId"],
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["accounting", "ecl", "write-offs"])
def mod_ecl_writeoffs_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": write_off_bad_debt(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "ecl", "write-offs"])
def mod_ecl_writeoffs_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_bad_debt_writeoffs(
        user["workspaceId"],
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


# ── Fixed Assets ─────────────────────────────────────────────────────────

@get(["accounting", "fixed-assets", "categories"])
def mod_fa_categories(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.services.accounting_modules import FIXED_ASSET_CATEGORIES
    return {"categories": [{"slug": k, **v} for k, v in FIXED_ASSET_CATEGORIES.items()]}


@get(["accounting", "fixed-assets"])
def mod_fa_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_fixed_assets(
        user["workspaceId"],
        category=str(request.GET.get("category", "")) or None,
        status=str(request.GET.get("status", "")) or None,
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["accounting", "fixed-assets"])
def mod_fa_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": register_fixed_asset(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "fixed-assets", ":id"])
def mod_fa_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"asset": get_fixed_asset(user["workspaceId"], id)}


@patch(["accounting", "fixed-assets", ":id"])
def mod_fa_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"asset": update_fixed_asset(user["workspaceId"], id, body)}


@post(["accounting", "fixed-assets", ":id", "dispose"])
def mod_fa_dispose(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    body["assetId"] = id
    return {"data": dispose_fixed_asset(user["workspaceId"], user["id"], user["name"], body)}


# ── Depreciation ─────────────────────────────────────────────────────────

@get(["accounting", "depreciation", "calculate"])
def mod_depr_calculate(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return calculate_depreciation(user["workspaceId"], as_of_date=str(request.GET.get("asOfDate", "")) or None)


@post(["accounting", "depreciation", "run"])
def mod_depr_run(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": run_depreciation(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "depreciation", "runs"])
def mod_depr_runs_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_depreciation_runs(
        user["workspaceId"],
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


# ── Payroll ──────────────────────────────────────────────────────────────

@post(["accounting", "payroll"])
def mod_payroll_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": process_payroll(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "payroll"])
def mod_payroll_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_payroll_runs(
        user["workspaceId"],
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@get(["accounting", "payroll", ":id"])
def mod_payroll_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"payrollRun": get_payroll_run(user["workspaceId"], id)}


# ── Manufacturing Accounting ─────────────────────────────────────────────

@get(["accounting", "manufacturing", "entry-types"])
def mod_mfg_entry_types(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"entryTypes": ["material_issue", "labor_applied", "overhead_applied", "completion", "variance"]}


@post(["accounting", "manufacturing", "entries"])
def mod_mfg_entries_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": post_manufacturing_entry(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "manufacturing", "entries"])
def mod_mfg_entries_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_manufacturing_entries(
        user["workspaceId"],
        entry_type=str(request.GET.get("type", "")) or None,
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


# ── Adjusting Entries ────────────────────────────────────────────────────

@post(["accounting", "adjusting", "accruals"])
def mod_adjusting_accruals_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_accrual_entry(user["workspaceId"], user["id"], user["name"], body)}


@post(["accounting", "adjusting", "prepayments"])
def mod_adjusting_prepayments_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_prepayment_entry(user["workspaceId"], user["id"], user["name"], body)}


@post(["accounting", "adjusting", "provisions"])
def mod_adjusting_provisions_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_provision_entry(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "adjusting", "entries"])
def mod_adjusting_entries_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_adjusting_entries(
        user["workspaceId"],
        adj_type=str(request.GET.get("type", "")) or None,
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


# ── Sales Orders ─────────────────────────────────────────────────────────

@get(["accounting", "sales-orders"])
def mod_sales_orders_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return mod_list_sos(
        user["workspaceId"],
        status=str(request.GET.get("status", "")) or None,
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["accounting", "sales-orders"])
def mod_sales_orders_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": mod_create_so(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "sales-orders", ":id"])
def mod_sales_orders_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return mod_get_so(user["workspaceId"], id)


@patch(["accounting", "sales-orders", ":id"])
def mod_sales_orders_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"salesOrder": mod_update_so(user["workspaceId"], id, body)}


# ── Sales Invoices ───────────────────────────────────────────────────────

@get(["accounting", "sales-invoices"])
def mod_sales_invoices_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return list_sales_invoices(
        user["workspaceId"],
        page=_query_int(request, "page", 1),
        page_size=_query_int(request, "pageSize", 50, minimum=1, maximum=200),
    )


@post(["accounting", "sales-invoices"])
def mod_sales_invoices_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_sales_invoice(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "sales-invoices", ":id"])
def mod_sales_invoices_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"salesInvoice": get_sales_invoice(user["workspaceId"], id)}


# ── Adjusted Trial Balance ───────────────────────────────────────────────

@get(["accounting", "adjusted-trial-balance"])
def mod_adjusted_trial_balance(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return adjusted_trial_balance(
        user["workspaceId"],
        as_at=str(request.GET.get("asAt", "")) or None,
    )


# ── Inventory Adjustments ────────────────────────────────────────────────

@post(["accounting", "inventory-adjustments"])
def mod_inventory_adjustments_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": post_inventory_adjustment(user["workspaceId"], user["id"], user["name"], body)}


# ── GRN / GDN Accounting Integration ─────────────────────────────────────

@post(["accounting", "operations", "post-grn", ":id"])
def mod_post_grn_accounting(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"data": post_grn_accounting(user["workspaceId"], user["id"], user["name"], id)}


@post(["accounting", "operations", "post-gdn", ":id"])
def mod_post_gdn_accounting(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"data": post_gdn_accounting(user["workspaceId"], user["id"], user["name"], id)}


@post(["accounting", "operations", "manufacturing-completion"])
def mod_mfg_completion_accounting(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": post_manufacturing_completion_accounting(user["workspaceId"], user["id"], user["name"], body)}


# ── VAT Register ─────────────────────────────────────────────────────────

@get(["accounting", "vat-register"])
def mod_vat_register(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return vat_register(
        user["workspaceId"],
        from_date=str(request.GET.get("fromDate", "")) or None,
        to_date=str(request.GET.get("toDate", "")) or None,
    )


# ── Financial Statement Detail / Drill-down ──────────────────────────────

@get(["accounting", "financial-statement-detail"])
def mod_financial_statement_detail(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return financial_statement_detail(
        user["workspaceId"],
        statement_type=str(request.GET.get("type", "")),
        account_id=str(request.GET.get("accountId", "")) or None,
        from_date=str(request.GET.get("fromDate", "")) or None,
        to_date=str(request.GET.get("toDate", "")) or None,
    )


# ═══════════════════════════════════════════════════════════════════════
# NEW: Immutable Ledger — Reversal Entries
# ═══════════════════════════════════════════════════════════════════════

@post(["accounting", "journal-entries", ":id", "reverse"])
def accounting_journal_reverse(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"data": create_reversal_entry(
        user["workspaceId"], user["id"], user["name"], id,
        reversal_date=str(body.get("date", "")) or None,
    )}


@post(["accounting", "journal-entries", ":id", "correct"])
def accounting_journal_correct(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"data": correct_journal_entry(
        user["workspaceId"], user["id"], user["name"], id,
        corrected_lines=body.get("lines", []),
        memo=str(body.get("memo", "")),
    )}


@get(["accounting", "journal-entries", ":id", "audit-trail"])
def accounting_journal_audit_trail(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return get_entry_audit_trail(user["workspaceId"], id)


# ── Control Account Validation ───────────────────────────────────────

@get(["accounting", "control-accounts", "validate"])
def accounting_control_validate(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return validate_control_accounts(user["workspaceId"])


# ── Atomic Journal Post (ACID) ───────────────────────────────────────

@post(["accounting", "atomic-journal"])
def accounting_atomic_journal(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": atomic_journal_post(
        user["workspaceId"], user["id"], user["name"],
        body.get("journal", {}),
        sub_ledger_updates=body.get("subLedgerUpdates"),
    )}


# ── Fiscal Period Locking ────────────────────────────────────────────

@get(["accounting", "periods"])
def accounting_periods_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"periods": list_periods(
        user["workspaceId"],
        fiscal_year=str(request.GET.get("fiscalYear", "")) or None,
    )}


@get(["accounting", "periods", ":year", ":month"])
def accounting_periods_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], year: str, month: str, **kw: Any) -> dict[str, Any]:
    return get_period_status(user["workspaceId"], int(year), int(month))


@post(["accounting", "periods", ":year", ":month", "lock"])
def accounting_periods_lock(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], year: str, month: str, **kw: Any) -> dict[str, Any]:
    return {"data": lock_period(user["workspaceId"], int(year), int(month), user["name"])}


@post(["accounting", "periods", ":year", ":month", "unlock"])
def accounting_periods_unlock(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], year: str, month: str, **kw: Any) -> dict[str, Any]:
    return {"data": unlock_period(user["workspaceId"], int(year), int(month))}


@post(["accounting", "periods", ":year", ":month", "close"])
def accounting_periods_close(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], year: str, month: str, **kw: Any) -> dict[str, Any]:
    return {"data": close_fiscal_period(user["workspaceId"], int(year), int(month), user["name"])}


@post(["accounting", "validate-date"])
def accounting_validate_date(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    date_str = str(body.get("date", _now()[:10]))
    return {"valid": True, "period": validate_date_in_open_period(user["workspaceId"], date_str)}


# ── Reporting Engine (Materialized Views) ────────────────────────────

@get(["accounting", "reporting", "views"])
def accounting_reporting_views(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"views": list_materialized_views(user["workspaceId"])}


@post(["accounting", "reporting", "views", ":viewName", "refresh"])
def accounting_reporting_view_refresh(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], viewName: str, **kw: Any) -> dict[str, Any]:
    return {"data": refresh_materialized_view(user["workspaceId"], viewName)}


@get(["accounting", "reporting", "views", ":viewName"])
def accounting_reporting_view_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], viewName: str, **kw: Any) -> dict[str, Any]:
    return get_materialized_view(user["workspaceId"], viewName)


@post(["accounting", "reporting", "refresh-all"])
def accounting_reporting_refresh_all(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": refresh_all_views(user["workspaceId"])}


@get(["accounting", "reporting", "snapshot"])
def accounting_reporting_snapshot(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return financial_snapshot(user["workspaceId"])


# ── Journal Generator Service ────────────────────────────────────────

@get(["accounting", "generators"])
def accounting_generators_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"generators": list_registered_journalizers()}


@post(["accounting", "generate"])
def accounting_generate_journal(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": generate_journal_entry(
        user["workspaceId"],
        str(body.get("sourceType", "")),
        str(body.get("sourceId", "")),
        user["id"], user["name"],
    )}


# ── Multi-Dimension: Branches ────────────────────────────────────────

@get(["accounting", "branches"])
def accounting_branches_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"branches": list_branches(user["workspaceId"])}


@post(["accounting", "branches"])
def accounting_branches_create(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": create_branch(user["workspaceId"], body)}


@get(["accounting", "branches", ":id"])
def accounting_branches_get(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"branch": get_branch(user["workspaceId"], id)}


@patch(["accounting", "branches", ":id"])
def accounting_branches_patch(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return {"branch": update_branch(user["workspaceId"], id, body)}


@delete(["accounting", "branches", ":id"])
def accounting_branches_delete(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    return delete_branch(user["workspaceId"], id)


@post(["accounting", "dimension-journal"])
def accounting_dimension_journal(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return {"data": post_dimension_journal(user["workspaceId"], user["id"], user["name"], body)}


@get(["accounting", "dimension", ":dimension", ":id", "trial-balance"])
def accounting_dimension_tb(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], dimension: str, id: str, **kw: Any) -> dict[str, Any]:
    return dimension_trial_balance(user["workspaceId"], dimension, id)


# ── Annex 5/6 Compliance (IRD Nepal) ─────────────────────────────────

@get(["compliance", "ird", "annex-5"])
def compliance_annex5(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return generate_annex_5(
        user["workspaceId"],
        fiscal_year=str(request.GET.get("fiscalYear", "2081/82")),
        month=int(request.GET.get("month", 1)),
    )


@get(["compliance", "ird", "annex-6"])
def compliance_annex6(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    return generate_annex_6(
        user["workspaceId"],
        fiscal_year=str(request.GET.get("fiscalYear", "2081/82")),
    )


# ── Schema Audit ──────────────────────────────────────────────────────────────

@get(["schema", "audit"])
def schema_audit_handler(request: HttpRequest, body: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.services.mongo_service import schema_audit
    return schema_audit()


# ═══════════════════════════════════════════════════════════════════════
# Core Platform: Notifications
# ═══════════════════════════════════════════════════════════════════════

@get(["notifications"])
def notifications_list(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.services.notification_service import list_notifications as _list_notifs
    limit = _query_int(request, "limit", 50, minimum=1, maximum=200)
    offset = _query_int(request, "offset", 0, minimum=0)
    notifs = _list_notifs(user["workspaceId"], user["id"], limit=limit, offset=offset)
    return {"notifications": notifs}


@post(["notifications", ":id", "read"])
def notifications_mark_read(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], id: str, **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.services.notification_service import mark_read as _mark_read
    return _mark_read(id, user["id"])


@post(["notifications", "read-all"])
def notifications_mark_all_read(request: HttpRequest, body: dict[str, Any], user: dict[str, Any], **kw: Any) -> dict[str, Any]:
    from apps.rhinokhata.services.notification_service import mark_all_read as _mark_all_read
    return _mark_all_read(user["workspaceId"], user["id"])


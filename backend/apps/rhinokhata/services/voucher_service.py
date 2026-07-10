"""
Voucher service - All 8 Tally Prime 9 voucher types.
Each voucher type defines a specific accounting template.
"""
from __future__ import annotations
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now, _make_id, _recalc, NATURE_DEBIT

VOUCHER_TYPE_META = {
    "payment": {"name": "Payment", "prefix": "PMT", "description": "Record outgoing payments"},
    "receipt": {"name": "Receipt", "prefix": "RCT", "description": "Record incoming payments"},
    "contra": {"name": "Contra", "prefix": "CTR", "description": "Transfer between cash/bank accounts"},
    "credit_note": {"name": "Credit Note", "prefix": "CN", "description": "Sales return / reduce receivable"},
    "debit_note": {"name": "Debit Note", "prefix": "DN", "description": "Purchase return / reduce payable"},
    "sales": {"name": "Sales", "prefix": "SAL", "description": "Record sales of goods/services"},
    "purchase": {"name": "Purchase", "prefix": "PUR", "description": "Record purchases of goods/services"},
    "journal": {"name": "Journal", "prefix": "JRN", "description": "Adjustment entries"},
    "deferred_revenue": {"name": "Deferred Revenue", "prefix": "DEF", "description": "Advance from customer (unearned revenue)"},
    "dividend": {"name": "Dividend", "prefix": "DIV", "description": "Dividend payment to owners"},
    "inventory_writeoff": {"name": "Inventory Write-Off", "prefix": "IWO", "description": "Inventory loss / theft write-off"},
}
VOUCHER_TYPES = list(VOUCHER_TYPE_META.keys())

def _get_acc(ws, aid, idx=0):
    a = collection("accounts").find_one({"workspaceId": ws, "accountId": aid})
    if not a: raise AppError(400, f"Line {idx+1}: Account not found")
    if not a.get("active"): raise AppError(400, f"Line {idx+1}: Inactive account")
    return a

def _line(acc, dr, cr):
    return {"accountId": acc["accountId"], "accountCode": acc.get("code",""), "accountName": acc.get("name",""), "nature": acc.get("nature",""), "debit": round(dr,2), "credit": round(cr,2)}

def _save(ws, uid, uname, vtype, payload, lines):
    td = sum(l["debit"] for l in lines)
    tc = sum(l["credit"] for l in lines)
    if abs(td-tc)>0.01: raise AppError(400, f"Not balanced: dr={td:.2f} cr={tc:.2f}")
    date=payload.get("date",_now()[:10]); memo=payload.get("memo","").strip() or f"{vtype.replace('_',' ').title()} voucher"
    vid=payload.get("voucherId",_make_id(VOUCHER_TYPE_META[vtype]["prefix"]))
    doc={"workspaceId":ws,"journalId":vid,"voucherType":vtype,"date":date,"source":vtype.replace("_"," ").title(),"sourceId":vid,"memo":memo,"lines":lines,"totalDebit":round(td,2),"totalCredit":round(tc,2),"locked":False,"createdBy":uname,"createdByUserId":uid,"createdAt":_now(),"updatedAt":_now(),"partyId":payload.get("partyId",""),"partyName":payload.get("partyName",""),"paymentMethod":payload.get("paymentMethod","")}
    doc={k:v for k,v in doc.items() if v}
    c=collection("journal_entries")
    if c.find_one({"workspaceId":ws,"journalId":vid}):
        vid=_make_id(VOUCHER_TYPE_META[vtype]["prefix"]); doc["journalId"]=vid; doc["sourceId"]=vid
    c.insert_one(doc); _recalc(ws)
    return strip_mongo_id(doc)

def create_payment_voucher(ws, uid, uname, payload):
    amt=float(payload.get("amount",0))
    if amt<=0: raise AppError(400,"Amount must be >0")
    fa=payload.get("fromAccountId","").strip(); ta=payload.get("toAccountId","").strip()
    if not fa or not ta: raise AppError(400,"fromAccountId (cash/bank) and toAccountId (expense) required")
    return _save(ws,uid,uname,"payment",payload,[_line(_get_acc(ws,ta),amt,0),_line(_get_acc(ws,fa),0,amt)])

def create_receipt_voucher(ws, uid, uname, payload):
    amt=float(payload.get("amount",0))
    if amt<=0: raise AppError(400,"Amount must be >0")
    fa=payload.get("fromAccountId","").strip(); ta=payload.get("toAccountId","").strip()
    if not fa or not ta: raise AppError(400,"fromAccountId (income) and toAccountId (cash/bank) required")
    return _save(ws,uid,uname,"receipt",payload,[_line(_get_acc(ws,ta),amt,0),_line(_get_acc(ws,fa),0,amt)])

def create_contra_voucher(ws, uid, uname, payload):
    amt=float(payload.get("amount",0))
    if amt<=0: raise AppError(400,"Amount must be >0")
    fa=payload.get("fromAccountId","").strip(); ta=payload.get("toAccountId","").strip()
    if not fa or not ta: raise AppError(400,"fromAccountId and toAccountId required")
    if fa==ta: raise AppError(400,"Source and destination must differ")
    return _save(ws,uid,uname,"contra",payload,[_line(_get_acc(ws,ta),amt,0),_line(_get_acc(ws,fa),0,amt)])

def create_credit_note_voucher(ws, uid, uname, payload):
    amt=float(payload.get("amount",0))
    if amt<=0: raise AppError(400,"Amount must be >0")
    sa=payload.get("salesReturnAccountId","").strip(); ra=payload.get("receivableAccountId","").strip()
    if not sa or not ra: raise AppError(400,"salesReturnAccountId and receivableAccountId required")
    return _save(ws,uid,uname,"credit_note",payload,[_line(_get_acc(ws,sa),amt,0),_line(_get_acc(ws,ra),0,amt)])

def create_debit_note_voucher(ws, uid, uname, payload):
    amt=float(payload.get("amount",0))
    if amt<=0: raise AppError(400,"Amount must be >0")
    pa=payload.get("payableAccountId","").strip(); pra=payload.get("purchaseReturnAccountId","").strip()
    if not pa or not pra: raise AppError(400,"payableAccountId and purchaseReturnAccountId required")
    return _save(ws,uid,uname,"debit_note",payload,[_line(_get_acc(ws,pa),amt,0),_line(_get_acc(ws,pra),0,amt)])

def create_sales_voucher(ws, uid, uname, payload):
    amt=float(payload.get("amount",0))
    if amt<=0: raise AppError(400,"Amount must be >0")
    da=payload.get("debitAccountId","").strip(); sa=payload.get("salesAccountId","").strip()
    if not da or not sa: raise AppError(400,"debitAccountId and salesAccountId required")
    ta=float(payload.get("taxAmount",0)); ns=amt-ta
    lines=[_line(_get_acc(ws,da),amt,0),_line(_get_acc(ws,sa),0,ns)]
    if ta>0:
        va=payload.get("vatAccountId","").strip()
        if va: lines.append(_line(_get_acc(ws,va),0,ta))
    return _save(ws,uid,uname,"sales",payload,lines)

def create_purchase_voucher(ws, uid, uname, payload):
    amt=float(payload.get("amount",0))
    if amt<=0: raise AppError(400,"Amount must be >0")
    ca=payload.get("creditAccountId","").strip(); pa=payload.get("purchaseAccountId","").strip()
    if not ca or not pa: raise AppError(400,"creditAccountId and purchaseAccountId required")
    ta=float(payload.get("taxAmount",0)); np_=amt-ta
    lines=[_line(_get_acc(ws,pa),np_,0),_line(_get_acc(ws,ca),0,amt)]
    if ta>0:
        va=payload.get("vatAccountId","").strip()
        if va: lines.append(_line(_get_acc(ws,va),ta,0))
    return _save(ws,uid,uname,"purchase",payload,lines)

def create_deferred_revenue_voucher(ws, uid, uname, payload):
    amt = float(payload.get("amount", 0))
    if amt <= 0: raise AppError(400, "Amount must be >0")
    ba = payload.get("fromAccountId", "").strip()  # cash/bank account
    ua = payload.get("toAccountId", "").strip()    # unearned revenue account
    if not ba or not ua: raise AppError(400, "fromAccountId (cash/bank) and toAccountId (unearned revenue) required")
    return _save(ws, uid, uname, "deferred_revenue", payload, [
        _line(_get_acc(ws, ba), amt, 0),
        _line(_get_acc(ws, ua), 0, amt),
    ])

def create_dividend_voucher(ws, uid, uname, payload):
    amt = float(payload.get("amount", 0))
    if amt <= 0: raise AppError(400, "Amount must be >0")
    ea = payload.get("debitAccountId", "").strip()  # retained earnings
    ca = payload.get("creditAccountId", "").strip()  # cash/bank
    if not ea or not ca: raise AppError(400, "debitAccountId (retained earnings) and creditAccountId (cash/bank) required")
    return _save(ws, uid, uname, "dividend", payload, [
        _line(_get_acc(ws, ea), amt, 0),
        _line(_get_acc(ws, ca), 0, amt),
    ])

def create_inventory_writeoff_voucher(ws, uid, uname, payload):
    amt = float(payload.get("amount", 0))
    if amt <= 0: raise AppError(400, "Amount must be >0")
    ea = payload.get("debitAccountId", "").strip()  # inventory loss expense
    ia = payload.get("creditAccountId", "").strip()  # inventory account
    if not ea or not ia: raise AppError(400, "debitAccountId (inventory loss expense) and creditAccountId (inventory) required")
    return _save(ws, uid, uname, "inventory_writeoff", payload, [
        _line(_get_acc(ws, ea), amt, 0),
        _line(_get_acc(ws, ia), 0, amt),
    ])

VOUCHER_CREATORS = {
    "payment": create_payment_voucher, "receipt": create_receipt_voucher,
    "contra": create_contra_voucher, "credit_note": create_credit_note_voucher,
    "debit_note": create_debit_note_voucher, "sales": create_sales_voucher,
    "purchase": create_purchase_voucher,
    "deferred_revenue": create_deferred_revenue_voucher,
    "dividend": create_dividend_voucher,
    "inventory_writeoff": create_inventory_writeoff_voucher,
}

def create_voucher(ws, uid, uname, payload):
    vt=payload.get("voucherType","").strip().lower()
    if vt not in VOUCHER_CREATORS: raise AppError(400,f"Invalid type: {vt}")
    return VOUCHER_CREATORS[vt](ws,uid,uname,payload)

def list_vouchers(ws, page=1, page_size=50, from_date=None, to_date=None, voucher_type=None):
    c=collection("journal_entries"); q={"workspaceId":ws}
    if from_date or to_date:
        dq={}
        if from_date: dq["$gte"]=from_date
        if to_date: dq["$lte"]=to_date
        q["date"]=dq
    if voucher_type in VOUCHER_TYPES: q["voucherType"]=voucher_type
    t=c.count_documents(q)
    e=list(c.find(q).sort("date",-1).skip((page-1)*page_size).limit(page_size))
    return {"entries":[strip_mongo_id(x) for x in e],"pagination":{"page":page,"pageSize":page_size,"total":t,"totalPages":max(1,(t+page_size-1)//page_size)}}

def get_voucher(ws, vid):
    e=collection("journal_entries").find_one({"workspaceId":ws,"journalId":vid})
    if not e: raise AppError(404,"Not found")
    return strip_mongo_id(e)

def delete_voucher(ws, vid):
    c=collection("journal_entries"); e=c.find_one({"workspaceId":ws,"journalId":vid})
    if not e: raise AppError(404,"Not found")
    if e.get("locked"): raise AppError(400,"Locked voucher cannot be deleted")
    c.delete_one({"journalId":vid}); _recalc(ws)
    return {"ok":True}

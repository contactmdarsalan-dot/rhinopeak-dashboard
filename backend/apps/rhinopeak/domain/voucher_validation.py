from __future__ import annotations
from pydantic import BaseModel, Field
from typing import Any

class VoucherLineModel(BaseModel):
    accountId: str = Field(...)
    debit: float = Field(default=0, ge=0)
    credit: float = Field(default=0, ge=0)

class VoucherCreateRequest(BaseModel):
    voucherType: str = Field(...)
    date: str | None = None
    memo: str | None = None
    amount: float | None = Field(default=None, ge=0)
    fromAccountId: str | None = None
    toAccountId: str | None = None
    debitAccountId: str | None = None
    creditAccountId: str | None = None
    salesAccountId: str | None = None
    purchaseAccountId: str | None = None
    salesReturnAccountId: str | None = None
    purchaseReturnAccountId: str | None = None
    receivableAccountId: str | None = None
    payableAccountId: str | None = None
    vatAccountId: str | None = None
    taxAmount: float | None = Field(default=None, ge=0)
    partyId: str | None = None
    partyName: str | None = None
    paymentMethod: str | None = None
    lines: list[VoucherLineModel] | None = None

class AccountLedgerRequest(BaseModel):
    accountId: str = Field(...)
    fromDate: str | None = None
    toDate: str | None = None
    page: int = Field(default=1, ge=1)
    pageSize: int = Field(default=50, ge=1, le=500)

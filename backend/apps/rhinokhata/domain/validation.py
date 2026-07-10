"""
Request validation schemas using Pydantic.

This module provides runtime validation for API request payloads,
preventing malformed data from reaching the application logic.
"""

from __future__ import annotations

import re
from datetime import datetime
from typing import Any
from pydantic import BaseModel, Field, field_validator, model_validator


EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _validate_email(value: str) -> str:
    email = value.strip().lower()
    if not EMAIL_RE.match(email):
        raise ValueError("Enter a valid email address")
    return email


class EmailValidatedModel(BaseModel):
    @field_validator("email", check_fields=False)
    @classmethod
    def email_format(cls, value: str) -> str:
        return _validate_email(value)


# ── Authentication Schemas ───────────────────────────────────────────────────

class UserCreate(EmailValidatedModel):
    """Schema for user registration (test-friendly alias)."""
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=8, max_length=128)
    businessName: str = Field(..., min_length=1, max_length=200)

    @field_validator('password')
    @classmethod
    def password_strength(cls, v: str) -> str:
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v


class UserLogin(EmailValidatedModel):
    """Schema for user login."""
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)


class WorkspaceCreate(BaseModel):
    """Schema for workspace creation."""
    name: str = Field(..., max_length=200)


class LoginRequest(EmailValidatedModel):
    """Schema for user login request."""
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)


class RegisterRequest(EmailValidatedModel):
    """Schema for user registration request."""
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=8, max_length=128)
    businessName: str = Field(..., min_length=1, max_length=200)

    @field_validator('password')
    @classmethod
    def password_strength(cls, v: str) -> str:
        """Validate password meets minimum security requirements."""
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v


class RefreshRequest(BaseModel):
    """Schema for session refresh request."""
    refreshToken: str = Field(..., min_length=1)


class PasswordResetRequest(EmailValidatedModel):
    """Schema for password reset request."""
    email: str = Field(..., min_length=3, max_length=254)


class PasswordResetConfirmRequest(EmailValidatedModel):
    """Schema for password reset confirmation."""
    email: str = Field(..., min_length=3, max_length=254)
    token: str = Field(..., min_length=1)
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator('password')
    @classmethod
    def password_strength(cls, v: str) -> str:
        """Validate password meets minimum security requirements."""
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v


class LogoutRequest(BaseModel):
    """Schema for logout request."""
    refreshToken: str | None = None


class GoogleLoginRequest(BaseModel):
    """Schema for Google login/registration request."""
    idToken: str = Field(..., min_length=1)
    businessName: str | None = Field(default=None, max_length=200)


class SetupProfileRequest(BaseModel):
    """Schema for business profile setup after Google registration."""
    businessName: str = Field(..., min_length=1, max_length=200)
    businessCategory: str = Field(..., min_length=1, max_length=200)
    panVatNumber: str = Field(..., min_length=1, max_length=50)
    phone: str = Field(..., min_length=1, max_length=50)
    address: str = Field(..., min_length=1, max_length=500)
    logo: str | None = Field(default=None, max_length=500000)


# ── Sale Schemas ────────────────────────────────────────────────────────────

class SaleRequest(BaseModel):
    """Schema for creating/updating a sale."""
    id: str | None = None
    partyId: str | None = None
    date: str
    items: list[dict[str, Any]] = Field(..., min_length=1)
    total: float = Field(..., ge=0)
    tax: float | None = Field(default=0, ge=0)
    discount: float | None = Field(default=0, ge=0)
    paymentMethod: str | None = None
    notes: str | None = None


class SalePatchRequest(BaseModel):
    """Schema for patching a sale."""
    partyId: str | None = None
    date: str | None = None
    items: list[dict[str, Any]] | None = None
    total: float | None = Field(default=None, ge=0)
    tax: float | None = Field(default=None, ge=0)
    discount: float | None = Field(default=None, ge=0)
    paymentMethod: str | None = None
    notes: str | None = None
    deletedAt: str | None = None


# ── Party Schemas ───────────────────────────────────────────────────────────

class PartyRequest(BaseModel):
    """Schema for creating/updating a party (customer/supplier)."""
    id: str | None = None
    name: str = Field(..., min_length=1, max_length=200)
    phone: str | None = None
    email: str | None = None
    address: str | None = None
    type: str = Field(...)  # 'Customer' or 'Supplier'
    balance: float | None = Field(default=0)
    creditLimit: float | None = Field(default=None, ge=0)
    notes: str | None = None

    @field_validator("email")
    @classmethod
    def optional_email_format(cls, value: str | None) -> str | None:
        if value is not None:
            return _validate_email(value)
        return value


class PartyPatchRequest(BaseModel):
    """Schema for patching a party."""
    name: str | None = Field(default=None, min_length=1, max_length=200)
    phone: str | None = None
    email: str | None = None
    address: str | None = None
    balance: float | None = Field(default=None, ge=0)
    creditLimit: float | None = Field(default=None, ge=0)
    notes: str | None = None

    @field_validator("email")
    @classmethod
    def optional_email_format(cls, value: str | None) -> str | None:
        if value is not None:
            return _validate_email(value)
        return value


# ── Purchase Schemas ────────────────────────────────────────────────────────

class PurchaseRequest(BaseModel):
    """Schema for creating/updating a purchase."""
    id: str | None = None
    partyId: str | None = None
    date: str
    items: list[dict[str, Any]] = Field(..., min_length=1)
    total: float = Field(..., ge=0)
    tax: float | None = Field(default=0, ge=0)
    discount: float | None = Field(default=0, ge=0)
    paymentMethod: str | None = None
    notes: str | None = None


class PurchasePatchRequest(BaseModel):
    """Schema for patching a purchase."""
    partyId: str | None = None
    date: str | None = None
    items: list[dict[str, Any]] | None = None
    total: float | None = Field(default=None, ge=0)
    tax: float | None = Field(default=None, ge=0)
    discount: float | None = Field(default=None, ge=0)
    paymentMethod: str | None = None
    notes: str | None = None
    deletedAt: str | None = None


# ── Expense Schemas ─────────────────────────────────────────────────────────

class ExpenseRequest(BaseModel):
    """Schema for creating/updating an expense."""
    id: str | None = None
    date: str
    category: str = Field(..., min_length=1)
    amount: float = Field(..., ge=0)
    description: str | None = None
    paymentMethod: str | None = None
    receipt: str | None = None
    notes: str | None = None


class ExpensePatchRequest(BaseModel):
    """Schema for patching an expense."""
    date: str | None = None
    category: str | None = Field(default=None, min_length=1)
    amount: float | None = Field(default=None, ge=0)
    description: str | None = None
    paymentMethod: str | None = None
    receipt: str | None = None
    notes: str | None = None
    deletedAt: str | None = None


# ── Inventory Schemas ───────────────────────────────────────────────────────

class InventoryProductRequest(BaseModel):
    """Schema for creating/updating an inventory product."""
    id: str | None = None
    name: str = Field(..., min_length=1, max_length=200)
    sku: str | None = None
    category: str | None = None
    unit: str = Field(default="piece")
    purchasePrice: float | None = Field(default=None, ge=0)
    salePrice: float = Field(..., ge=0)
    currentStock: float = Field(default=0, ge=0)
    lowStockThreshold: float | None = Field(default=None, ge=0)
    description: str | None = None


class InventoryPatchRequest(BaseModel):
    """Schema for patching an inventory product."""
    name: str | None = Field(default=None, min_length=1, max_length=200)
    sku: str | None = None
    category: str | None = None
    unit: str | None = None
    purchasePrice: float | None = Field(default=None, ge=0)
    salePrice: float | None = Field(default=None, ge=0)
    currentStock: float | None = Field(default=None, ge=0)
    lowStockThreshold: float | None = Field(default=None, ge=0)
    description: str | None = None
    deletedAt: str | None = None


# ── Payment Schemas ────────────────────────────────────────────────────────

class PaymentInitiateRequest(BaseModel):
    """Schema for initiating a payment."""
    gateway: str = Field(..., pattern="^(esewa|khalti)$")
    amount: float = Field(..., gt=0)
    plan: str = Field(default="pro")
    billingCycle: str = Field(default="monthly", pattern="^(monthly|annual)$")


class KhaltiVerifyRequest(BaseModel):
    """Schema for Khalti payment verification."""
    pidx: str = Field(..., min_length=1)
    amount: int | None = Field(default=None, gt=0)
    transactionUuid: str | None = None


# ── Pagination Schemas ──────────────────────────────────────────────────────

class PaginationParams(BaseModel):
    """Schema for pagination parameters."""
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=50, ge=1, le=200)
    sort_by: str | None = Field(default="created_at")
    sort_order: str = Field(default="desc", pattern="^(asc|desc)$")


# ── Accounting Schemas ──────────────────────────────────────────────────

class VoucherCreate(BaseModel):
    """Schema for creating a voucher."""
    voucherType: str = Field(..., pattern="^(payment|receipt|sales|purchase|contra|journal)$")
    amount: float = Field(..., gt=0)
    date: str = Field(...)

    @field_validator('date')
    @classmethod
    def date_format(cls, v: str) -> str:
        if not re.match(r'^\d{4}-\d{2}-\d{2}$', v):
            raise ValueError('Date must be in YYYY-MM-DD format')
        return v


class ProductCreate(BaseModel):
    """Schema for creating a product."""
    name: str = Field(..., min_length=1, max_length=200)
    sku: str = Field(..., min_length=1)
    unit: str = Field(default="pcs")
    rate: float = Field(..., ge=0)


class OrderItem(BaseModel):
    productName: str = Field(..., min_length=1)
    qty: float = Field(..., gt=0)
    rate: float = Field(..., ge=0)


class OrderCreate(BaseModel):
    """Schema for creating an order."""
    type: str = Field(..., pattern="^(purchase|sales)$")
    items: list[OrderItem] = Field(..., min_length=1)


class PlatformCreate(BaseModel):
    """Schema for creating a platform."""
    name: str = Field(..., min_length=1, max_length=200)
    slug: str = Field(..., min_length=1)


class FeatureFlagCreate(BaseModel):
    """Schema for creating a feature flag."""
    key: str = Field(..., min_length=1)
    enabled: bool = Field(default=False)
    platformId: str = Field(..., min_length=1)


class SupportTicketCreate(BaseModel):
    """Schema for creating a support ticket."""
    subject: str = Field(..., min_length=1)
    status: str = Field(..., pattern="^(open|in_progress|resolved|closed)$")
    priority: str = Field(..., pattern="^(low|medium|high)$")
    platformId: str = Field(..., min_length=1)


class PlanCreate(BaseModel):
    """Schema for creating a plan."""
    name: str = Field(..., min_length=1)
    price: float = Field(..., ge=0)
    interval: str = Field(..., pattern="^(monthly|annual)$")


class InvoiceCreate(BaseModel):
    """Schema for creating an invoice."""
    amount: float = Field(..., ge=0)
    status: str = Field(..., pattern="^(pending|paid|cancelled)$")
    workspaceId: str = Field(..., min_length=1)


class CheckoutSessionCreate(BaseModel):
    """Schema for creating a checkout session."""
    workspaceId: str = Field(..., min_length=1)
    planId: str = Field(..., min_length=1)
    amount: float = Field(..., ge=0)
    currency: str = Field(..., pattern="^(INR|NPR|USD)$")


class CostCenterCreate(BaseModel):
    """Schema for creating a cost center."""
    name: str = Field(..., min_length=1)
    code: str = Field(..., min_length=1)
    workspaceId: str = Field(..., min_length=1)


class BudgetLine(BaseModel):
    accountCode: str = Field(..., min_length=1)
    budgeted: float = Field(..., ge=0)


class BudgetCreate(BaseModel):
    """Schema for creating a budget."""
    fiscalYear: str = Field(..., min_length=1)
    workspaceId: str = Field(..., min_length=1)
    items: list[BudgetLine] = Field(..., min_length=1)


class BankStatementCreate(BaseModel):
    """Schema for creating a bank statement."""
    period: str = Field(..., min_length=1)
    accountId: str = Field(..., min_length=1)
    workspaceId: str = Field(..., min_length=1)
    lines: list[dict] = Field(default_factory=list)


class ReconciliationMatch(BaseModel):
    """Schema for a reconciliation match."""
    statementLineIndex: int = Field(..., ge=0)
    journalEntryId: str = Field(..., min_length=1)
    workspaceId: str = Field(..., min_length=1)


class AccountCreateRequest(BaseModel):
    """Schema for creating an account."""
    name: str = Field(..., min_length=1, max_length=200)
    groupSlug: str = Field(...)
    openingBalance: float | None = Field(default=0, ge=0)


class AccountUpdateRequest(BaseModel):
    """Schema for updating an account."""
    name: str | None = Field(default=None, min_length=1, max_length=200)
    groupSlug: str | None = None
    active: bool | None = None
    openingBalance: float | None = None


class JournalLineModel(BaseModel):
    """Single line in a journal entry."""
    accountId: str = Field(...)
    debit: float = Field(default=0, ge=0)
    credit: float = Field(default=0, ge=0)

    @field_validator('debit')
    @classmethod
    def debit_or_credit(cls, v: float, info: Any) -> float:
        return v

    @model_validator(mode='after')
    def check_debit_or_credit(self) -> 'JournalLineModel':
        if self.debit > 0 and self.credit > 0:
            raise ValueError('A line cannot have both debit and credit')
        return self


class JournalEntryCreateRequest(BaseModel):
    """Schema for creating a journal entry (voucher)."""
    date: str | None = None
    memo: str | None = None
    source: str | None = Field(default="Adjustment")
    sourceId: str | None = None
    lines: list[JournalLineModel] = Field(..., min_length=2)
    description: str | None = None

    @field_validator('date')
    @classmethod
    def date_format(cls, v: str | None) -> str | None:
        if v is not None and not re.match(r'^\d{4}-\d{2}-\d{2}$', v):
            raise ValueError('Date must be in YYYY-MM-DD format')
        return v


class JournalEntryUpdateRequest(BaseModel):
    """Schema for updating a journal entry."""
    date: str | None = None
    memo: str | None = None


class PaginatedResponse(BaseModel):
    """Schema for paginated API responses."""
    data: list[Any]
    pagination: dict[str, Any]


# ── Identity Schemas ──────────────────────────────────────────────────────

class EmailVerifySendRequest(BaseModel):
    """Schema for requesting email verification."""
    pass


class EmailVerifyConfirmRequest(BaseModel):
    """Schema for confirming email verification."""
    token: str = Field(..., min_length=1)


class MfaSetupRequest(BaseModel):
    """Schema for MFA setup."""
    password: str = Field(..., min_length=1)


class MfaVerifyRequest(BaseModel):
    """Schema for MFA verification."""
    code: str = Field(..., min_length=6, max_length=6)
    preAuthToken: str | None = None


class MfaDisableRequest(BaseModel):
    """Schema for disabling MFA."""
    password: str = Field(..., min_length=1)


class ChangePasswordRequest(BaseModel):
    """Schema for changing password."""
    currentPassword: str = Field(..., min_length=1)
    newPassword: str = Field(..., min_length=8, max_length=128)

    @field_validator('newPassword')
    @classmethod
    def password_strength(cls, v: str) -> str:
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v


class SessionRevokeRequest(BaseModel):
    """Schema for revoking a session."""
    sessionId: str = Field(..., min_length=1)


class ApiKeyCreateRequest(BaseModel):
    """Schema for creating an API key."""
    name: str = Field(..., min_length=1, max_length=100)
    permissions: list[str] | None = None


class CaptchaVerifyRequest(BaseModel):
    """Schema for CAPTCHA verification."""
    captchaToken: str | None = None


class RegisterWithCaptchaRequest(RegisterRequest):
    """Schema for registration with CAPTCHA."""
    captchaToken: str | None = None


class LoginWithCaptchaRequest(LoginRequest):
    """Schema for login with CAPTCHA."""
    captchaToken: str | None = None


# ── Domain Model Aliases ─────────────────────────────────────────────────

AccountCreate = AccountCreateRequest
AccountUpdate = AccountUpdateRequest
JournalLine = JournalLineModel
JournalEntryCreate = JournalEntryCreateRequest


# ── Validation Helper ────────────────────────────────────────────────────────

def validate_request(schema_class: type[BaseModel], data: dict[str, Any]) -> BaseModel:
    """Validate request data against a Pydantic schema.

    Raises AppError with status 400 if validation fails.
    """
    from apps.rhinokhata.domain.errors import AppError

    try:
        return schema_class(**data)
    except Exception as e:
        errors = e.errors() if hasattr(e, 'errors') else [{"msg": str(e)}]
        error_messages = []
        for err in errors:
            loc = err.get('loc') if isinstance(err, dict) else None
            field = str(loc[-1]) if loc else "Payload"
            label = field[:1].upper() + field[1:]
            error_messages.append(f"{label}: {err.get('msg', str(err))}")
        raise AppError(400, f"Validation error: {'; '.join(error_messages)}")

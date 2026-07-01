from django.utils import timezone
from rest_framework import serializers

from apps.rhinopeak.models.auth import UserAccount
from apps.rhinopeak.models.records import Business, WorkspaceRecord


# ── Auth Serializers ──────────────────────────────────────────────────────────

class UserSerializer(serializers.ModelSerializer):
    workspace_id = serializers.CharField(source="workspace_id", read_only=True)
    is_active = serializers.SerializerMethodField()

    class Meta:
        model = UserAccount
        fields = (
            "id",
            "email",
            "name",
            "workspace_id",
            "role",
            "is_active",
            "created_at",
        )
        read_only_fields = ("id", "created_at")

    def get_is_active(self, obj):
        return obj.status == "Active"


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    name = serializers.CharField(max_length=160)
    business_name = serializers.CharField(max_length=180)


class TokenSerializer(serializers.Serializer):
    access_token = serializers.CharField()
    refresh_token = serializers.CharField()
    expires_at = serializers.DateTimeField()


class PasswordResetSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=8)


# ── Tenant / Business Serializers ─────────────────────────────────────────────

class BusinessSerializer(serializers.ModelSerializer):
    class Meta:
        model = Business
        fields = "__all__"
        read_only_fields = ("id", "created_at")


class TeamMemberSerializer(serializers.ModelSerializer):
    user_id = serializers.CharField(source="id")
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = UserAccount
        fields = ("user_id", "email", "name", "role", "permissions")

    def get_permissions(self, obj):
        if obj.role_record:
            return obj.role_record.permissions
        return []


# ── Line Item Serializers (nested payload arrays) ────────────────────────────

class SaleLineItemSerializer(serializers.Serializer):
    product_id = serializers.CharField(required=False, allow_blank=True)
    product_name = serializers.CharField(required=False, allow_blank=True)
    quantity = serializers.FloatField(default=0)
    rate = serializers.FloatField(default=0)
    amount = serializers.FloatField(default=0)


class JournalLineSerializer(serializers.Serializer):
    account_id = serializers.CharField(required=False, allow_blank=True)
    account_name = serializers.CharField(required=False, allow_blank=True)
    debit = serializers.FloatField(default=0)
    credit = serializers.FloatField(default=0)


# ── Base Mixin for WorkspaceRecord-based serializers ─────────────────────────

class WorkspaceRecordSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)

    PAYLOAD_MAP: dict[str, str] = {}
    RECORD_KIND: str = ""

    def to_representation(self, instance):
        payload = instance.payload or {}
        data = {"id": instance.id, "created_at": instance.created_at}
        for field, key in self.PAYLOAD_MAP.items():
            data[field] = payload.get(key)
        return data

    def create(self, validated_data):
        payload = {}
        for field, key in self.PAYLOAD_MAP.items():
            value = validated_data.pop(field, None)
            if value is not None:
                payload[key] = value
        validated_data["kind"] = self.RECORD_KIND
        validated_data["payload"] = payload
        validated_data.setdefault("created_at", timezone.now())
        validated_data.setdefault("updated_at", timezone.now())
        return WorkspaceRecord.objects.create(**validated_data)

    def update(self, instance, validated_data):
        payload = dict(instance.payload or {})
        for field, key in self.PAYLOAD_MAP.items():
            value = validated_data.pop(field, None)
            if isinstance(value, list):
                payload[key] = value
            elif value is not None:
                payload[key] = value
        instance.payload = payload
        instance.save(update_fields=["payload"])
        return instance


# ── Sale Serializer ──────────────────────────────────────────────────────────

class SaleSerializer(WorkspaceRecordSerializer):
    invoice_no = serializers.CharField()
    customer_id = serializers.CharField(required=False, allow_blank=True)
    customer_name = serializers.CharField(required=False, allow_blank=True)
    items = SaleLineItemSerializer(many=True, required=False)
    subtotal = serializers.FloatField(default=0)
    discount = serializers.FloatField(default=0)
    vat = serializers.FloatField(default=0)
    grand_total = serializers.FloatField(default=0)
    status = serializers.CharField(default="draft")

    PAYLOAD_MAP = {
        "invoice_no": "invoiceNo",
        "customer_id": "customerId",
        "customer_name": "customerName",
        "items": "items",
        "subtotal": "subtotal",
        "discount": "discount",
        "vat": "vat",
        "grand_total": "grandTotal",
        "status": "status",
    }
    RECORD_KIND = "sale"

    def to_representation(self, instance):
        data = super().to_representation(instance)
        payload = instance.payload or {}
        items = payload.get("items", [])
        data["items"] = SaleLineItemSerializer(items, many=True).data if items else []
        return data


# ── Customer Serializer ───────────────────────────────────────────────────────

class CustomerSerializer(WorkspaceRecordSerializer):
    name = serializers.CharField()
    phone = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    credit_limit = serializers.FloatField(default=0)
    balance = serializers.FloatField(default=0)

    PAYLOAD_MAP = {
        "name": "name",
        "phone": "phone",
        "address": "address",
        "email": "email",
        "credit_limit": "creditLimit",
        "balance": "balance",
    }
    RECORD_KIND = "customer"


# ── Purchase Serializer ───────────────────────────────────────────────────────

class PurchaseLineItemSerializer(serializers.Serializer):
    product_id = serializers.CharField(required=False, allow_blank=True)
    product_name = serializers.CharField(required=False, allow_blank=True)
    quantity = serializers.FloatField(default=0)
    rate = serializers.FloatField(default=0)
    amount = serializers.FloatField(default=0)


class PurchaseSerializer(WorkspaceRecordSerializer):
    bill_no = serializers.CharField()
    supplier_id = serializers.CharField(required=False, allow_blank=True)
    supplier_name = serializers.CharField(required=False, allow_blank=True)
    items = PurchaseLineItemSerializer(many=True, required=False)
    subtotal = serializers.FloatField(default=0)
    discount = serializers.FloatField(default=0)
    vat = serializers.FloatField(default=0)
    grand_total = serializers.FloatField(default=0)
    status = serializers.CharField(default="draft")

    PAYLOAD_MAP = {
        "bill_no": "billNo",
        "supplier_id": "supplierId",
        "supplier_name": "supplierName",
        "items": "items",
        "subtotal": "subtotal",
        "discount": "discount",
        "vat": "vat",
        "grand_total": "grandTotal",
        "status": "status",
    }
    RECORD_KIND = "purchase"

    def to_representation(self, instance):
        data = super().to_representation(instance)
        payload = instance.payload or {}
        items = payload.get("items", [])
        data["items"] = PurchaseLineItemSerializer(items, many=True).data if items else []
        return data


# ── Expense Serializer ────────────────────────────────────────────────────────

class ExpenseSerializer(WorkspaceRecordSerializer):
    category = serializers.CharField()
    amount = serializers.FloatField()
    description = serializers.CharField(required=False, allow_blank=True)
    date = serializers.CharField(required=False, allow_blank=True)
    paid_from = serializers.CharField(required=False, allow_blank=True)
    vendor = serializers.CharField(required=False, allow_blank=True)

    PAYLOAD_MAP = {
        "category": "category",
        "amount": "amount",
        "description": "description",
        "date": "date",
        "paid_from": "paidFrom",
        "vendor": "vendor",
    }
    RECORD_KIND = "expense"


# ── Inventory Product Serializer ──────────────────────────────────────────────

class InventoryProductSerializer(WorkspaceRecordSerializer):
    name = serializers.CharField()
    sku = serializers.CharField(required=False, allow_blank=True)
    category = serializers.CharField(required=False, allow_blank=True)
    unit = serializers.CharField(required=False, allow_blank=True)
    stock_qty = serializers.FloatField(default=0)
    cost_price = serializers.FloatField(default=0)
    selling_price = serializers.FloatField(default=0)
    reorder_point = serializers.FloatField(default=0)

    PAYLOAD_MAP = {
        "name": "name",
        "sku": "sku",
        "category": "category",
        "unit": "unit",
        "stock_qty": "stockQty",
        "cost_price": "costPrice",
        "selling_price": "sellingPrice",
        "reorder_point": "reorderPoint",
    }
    RECORD_KIND = "inventory"


# ── Party (Customer/Supplier) Serializer ──────────────────────────────────────

class PartySerializer(WorkspaceRecordSerializer):
    name = serializers.CharField()
    type = serializers.ChoiceField(choices=["customer", "supplier"])
    phone = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    credit_limit = serializers.FloatField(default=0)
    balance = serializers.FloatField(default=0)

    PAYLOAD_MAP = {
        "name": "name",
        "type": "type",
        "phone": "phone",
        "address": "address",
        "credit_limit": "creditLimit",
        "balance": "balance",
    }
    RECORD_KIND = "party"


# ── Journal Entry Serializer ──────────────────────────────────────────────────

class JournalEntrySerializer(WorkspaceRecordSerializer):
    entry_no = serializers.CharField()
    date = serializers.CharField(required=False, allow_blank=True)
    description = serializers.CharField(required=False, allow_blank=True)
    lines = JournalLineSerializer(many=True, required=False)

    PAYLOAD_MAP = {
        "entry_no": "entryNo",
        "date": "date",
        "description": "description",
        "lines": "lines",
    }
    RECORD_KIND = "journal"

    def to_representation(self, instance):
        data = super().to_representation(instance)
        payload = instance.payload or {}
        lines = payload.get("lines", [])
        data["lines"] = JournalLineSerializer(lines, many=True).data if lines else []
        return data

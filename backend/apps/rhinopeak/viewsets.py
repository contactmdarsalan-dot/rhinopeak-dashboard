import logging

from rest_framework import filters, status, viewsets
from rest_framework.exceptions import APIException, PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.rhinopeak.domain.security import make_id
from apps.rhinopeak.models.auth import UserAccount
from apps.rhinopeak.models.records import WorkspaceRecord
from apps.rhinopeak.services.feature_flag_service import (
    check_workspace_billing_automation,
    is_platform_feature_enabled_for_workspace,
)


class PaymentRequired(APIException):
    status_code = 402
    default_detail = "Payment required."


def _check_billing(workspace_id: str) -> None:
    if not is_platform_feature_enabled_for_workspace("pf-billing-automation", workspace_id):
        return
    check_workspace_billing_automation(workspace_id)
    from apps.rhinopeak.data.mongo import collection
    workspace = collection("workspaces").find_one({"id": workspace_id})
    status_val = workspace.get("status", "Trial") if workspace else "Trial"
    if status_val in {"Expired", "Suspended"}:
        raise PaymentRequired(f"Your workspace status is {status_val}. Payment required.")
from apps.rhinopeak.serializers import (
    CustomerSerializer,
    ExpenseSerializer,
    InventoryProductSerializer,
    JournalEntrySerializer,
    PartySerializer,
    PurchaseSerializer,
    SaleSerializer,
    UserSerializer,
)

logger = logging.getLogger(__name__)


# ── Permissions ───────────────────────────────────────────────────────────────

def _workspace_id(request) -> str:
    return getattr(request.user, "workspace_id", "")


def _require_perm(user, permission: str) -> None:
    if not getattr(user, "is_authenticated", False):
        raise PermissionDenied("Authentication required.")
    if permission == "admin" and getattr(user, "role", "") not in ("Admin", "Owner"):
        raise PermissionDenied("Admin access required.")


# ── Base ViewSet ──────────────────────────────────────────────────────────────

class WorkspaceRecordViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = []
    ordering_fields = ["created_at", "updated_at"]
    ordering = ["-created_at"]
    record_kind: str = ""

    def get_queryset(self):
        qs = WorkspaceRecord.objects.filter(
            kind=self.record_kind,
            workspace_id=_workspace_id(self.request),
            deleted_at__isnull=True,
        )
        return self._apply_filters(qs)

    def _apply_filters(self, qs):
        params = self.request.query_params

        status_val = params.get("status")
        if status_val:
            qs = qs.filter(payload__status=status_val)

        date_from = params.get("date_from")
        if date_from:
            qs = qs.filter(created_at__gte=date_from)

        date_to = params.get("date_to")
        if date_to:
            qs = qs.filter(created_at__lte=date_to)

        return qs

    def create(self, request, *args, **kwargs):
        _check_billing(_workspace_id(self.request))
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def perform_create(self, serializer):
        serializer.save(
            workspace_id=_workspace_id(self.request),
            id=make_id(self.record_kind[:3]),
        )

    def perform_update(self, serializer):
        _check_billing(_workspace_id(self.request))
        serializer.save()

    def perform_destroy(self, instance):
        _check_billing(_workspace_id(self.request))
        instance.deleted_at = instance.created_at.isoformat()
        instance.save(update_fields=["deleted_at"])


# ── User ViewSet ──────────────────────────────────────────────────────────────

class UserViewSet(viewsets.ModelViewSet):
    queryset = UserAccount.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "email", "role"]
    ordering_fields = ["created_at", "name", "email"]
    ordering = ["-created_at"]

    def get_queryset(self):
        _require_perm(self.request.user, "admin")
        ws_id = _workspace_id(self.request)
        return UserAccount.objects.filter(workspace_id=ws_id)

    def perform_create(self, serializer):
        _require_perm(self.request.user, "admin")
        serializer.save()

    def perform_update(self, serializer):
        _require_perm(self.request.user, "admin")
        serializer.save()

    def perform_destroy(self, instance):
        _require_perm(self.request.user, "admin")
        instance.delete()


# ── Sale ViewSet ──────────────────────────────────────────────────────────────

class SaleViewSet(WorkspaceRecordViewSet):
    serializer_class = SaleSerializer
    record_kind = "sale"
    search_fields = ["payload__invoiceNo", "payload__customerName"]


# ── Customer ViewSet ──────────────────────────────────────────────────────────

class CustomerViewSet(WorkspaceRecordViewSet):
    serializer_class = CustomerSerializer
    record_kind = "customer"
    search_fields = ["payload__name", "payload__phone", "payload__email"]


# ── Purchase ViewSet ──────────────────────────────────────────────────────────

class PurchaseViewSet(WorkspaceRecordViewSet):
    serializer_class = PurchaseSerializer
    record_kind = "purchase"
    search_fields = ["payload__billNo", "payload__supplierName"]


# ── Expense ViewSet ───────────────────────────────────────────────────────────

class ExpenseViewSet(WorkspaceRecordViewSet):
    serializer_class = ExpenseSerializer
    record_kind = "expense"
    search_fields = ["payload__category", "payload__vendor", "payload__description"]


# ── Inventory Product ViewSet ─────────────────────────────────────────────────

class InventoryProductViewSet(WorkspaceRecordViewSet):
    serializer_class = InventoryProductSerializer
    record_kind = "inventory"
    search_fields = ["payload__name", "payload__sku", "payload__category"]


# ── Party ViewSet ─────────────────────────────────────────────────────────────

class PartyViewSet(WorkspaceRecordViewSet):
    serializer_class = PartySerializer
    record_kind = "party"
    search_fields = ["payload__name", "payload__phone"]


# ── Journal Entry ViewSet ─────────────────────────────────────────────────────

class JournalEntryViewSet(WorkspaceRecordViewSet):
    serializer_class = JournalEntrySerializer
    record_kind = "journal"
    search_fields = ["payload__entryNo", "payload__description"]

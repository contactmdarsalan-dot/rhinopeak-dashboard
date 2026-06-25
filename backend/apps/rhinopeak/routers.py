from rest_framework.routers import DefaultRouter

from .viewsets import (
    CustomerViewSet,
    ExpenseViewSet,
    InventoryProductViewSet,
    JournalEntryViewSet,
    PartyViewSet,
    PurchaseViewSet,
    SaleViewSet,
    UserViewSet,
)

router = DefaultRouter(trailing_slash=False)
router.register(r"users", UserViewSet)
router.register(r"sales", SaleViewSet)
router.register(r"customers", CustomerViewSet)
router.register(r"purchases", PurchaseViewSet)
router.register(r"expenses", ExpenseViewSet)
router.register(r"inventory", InventoryProductViewSet)
router.register(r"parties", PartyViewSet)
router.register(r"journal-entries", JournalEntryViewSet)

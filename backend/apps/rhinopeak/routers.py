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
router.register(r"sales", SaleViewSet, basename="sales")
router.register(r"customers", CustomerViewSet, basename="customers")
router.register(r"purchases", PurchaseViewSet, basename="purchases")
router.register(r"expenses", ExpenseViewSet, basename="expenses")
router.register(r"inventory", InventoryProductViewSet, basename="inventory")
router.register(r"parties", PartyViewSet, basename="parties")
router.register(r"journal-entries", JournalEntryViewSet, basename="journal-entries")

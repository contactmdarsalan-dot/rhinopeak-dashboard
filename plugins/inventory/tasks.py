"""Inventory plugin background tasks."""


def start_low_stock_monitor():
    """Register the daily low stock check cron job."""
    print("  [Inventory] Low stock monitor started")


def stop_low_stock_monitor():
    """Remove the daily low stock check cron job."""
    print("  [Inventory] Low stock monitor stopped")


def check_low_stock():
    """Check all products for low stock and send alerts."""
    print("  [Inventory] Checking low stock levels...")

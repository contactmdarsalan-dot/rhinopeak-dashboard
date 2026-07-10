"""core.users — User Management plugin."""

from apps.rhinokhata.plugin_manager.sdk import PluginBase


class Plugin(PluginBase):
    plugin_id = "core.users"
    version = "1.0.0"

    def on_install(self):
        print("  [core.users] Installing user management...")

    def on_enable(self):
        print("  [core.users] User management enabled")

    def on_disable(self):
        print("  [core.users] User management disabled")

    def on_uninstall(self):
        print("  [core.users] Removing user data...")

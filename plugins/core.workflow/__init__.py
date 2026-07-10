"""core.workflow — Workflow Engine plugin."""

from apps.rhinokhata.plugin_manager.sdk import PluginBase


class Plugin(PluginBase):
    plugin_id = "core.workflow"
    version = "1.0.0"

    def on_install(self):
        print("  [core.workflow] Installing workflow engine...")

    def on_enable(self):
        print("  [core.workflow] Workflow engine enabled")
        from .signals import register_handlers
        register_handlers()

    def on_disable(self):
        print("  [core.workflow] Workflow engine disabled")

    def on_uninstall(self):
        print("  [core.workflow] Removing workflow data...")

"""CRM — Customer Relationship Management plugin."""

import logging

from apps.rhinokhata.plugin_manager.sdk import PluginBase

logger = logging.getLogger(__name__)


class Plugin(PluginBase):
    plugin_id = "crm"
    version = "1.0.0"

    def on_install(self):
        print("  [crm] Installing CRM...")
        self._create_default_pipeline()

    def on_enable(self):
        print("  [crm] CRM enabled")
        self._register_ai_skills()
        self._register_event_handlers()

    def on_disable(self):
        print("  [crm] CRM disabled")

    def on_uninstall(self):
        print("  [crm] Removing CRM data...")

    def _register_ai_skills(self):
        try:
            from apps.rhinokhata.plugin_manager.sdk import ai
            from .ai.skills import skills
            for name, skill_def in skills.items():
                ai.register(name, skill_def["handler"], skill_def["description"])
        except Exception as e:
            logger.warning("Could not register AI skills: %s", e, exc_info=True)

    def _register_event_handlers(self):
        try:
            from .signals import register_handlers
            register_handlers()
        except Exception as e:
            print(f"  [crm] Warning: could not register handlers: {e}")

    def _create_default_pipeline(self):
        """Seed a default sales pipeline."""
        try:
            from .models import Pipeline
            existing = Pipeline.find(is_default=True, limit=1)
            if existing.get("total", 0) == 0:
                Pipeline.create(
                    name="Sales Pipeline",
                    is_default=True,
                    workspace_id="*",
                )
        except Exception as e:
            print(f"  [crm] Warning: could not create default pipeline: {e}")

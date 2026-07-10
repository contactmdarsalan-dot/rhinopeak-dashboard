"""core.reports — Reports Engine plugin."""

import logging

from apps.rhinokhata.plugin_manager.sdk import PluginBase

logger = logging.getLogger(__name__)


class Plugin(PluginBase):
    plugin_id = "core.reports"
    version = "1.0.0"

    def on_install(self):
        print("  [core.reports] Installing reports engine...")

    def on_enable(self):
        print("  [core.reports] Reports engine enabled")
        self._register_ai_skills()

    def on_disable(self):
        print("  [core.reports] Reports engine disabled")

    def on_uninstall(self):
        print("  [core.reports] Removing report data...")

    def _register_ai_skills(self):
        try:
            from apps.rhinokhata.plugin_manager.sdk import ai
            from .ai.skills import skills
            for name, skill_def in skills.items():
                ai.register(name, skill_def["handler"], skill_def["description"])
        except Exception as e:
            logger.warning("Could not register AI skills: %s", e, exc_info=True)

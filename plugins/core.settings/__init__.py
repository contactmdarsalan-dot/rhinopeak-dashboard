"""core.settings — System Settings plugin."""

import logging

from apps.rhinokhata.plugin_manager.sdk import PluginBase

logger = logging.getLogger(__name__)


class Plugin(PluginBase):
    plugin_id = "core.settings"
    version = "1.0.0"

    def on_install(self):
        print("  [core.settings] Installing settings engine...")

    def on_enable(self):
        print("  [core.settings] Settings engine enabled")
        self._register_ai_skills()

    def on_disable(self):
        print("  [core.settings] Settings engine disabled")

    def on_uninstall(self):
        print("  [core.settings] Removing settings data...")

    def _register_ai_skills(self):
        try:
            from apps.rhinokhata.plugin_manager.sdk import ai
            from .ai.skills import skills
            for name, skill_def in skills.items():
                ai.register(name, skill_def["handler"], skill_def["description"])
        except Exception as e:
            logger.warning("Could not register AI skills: %s", e, exc_info=True)

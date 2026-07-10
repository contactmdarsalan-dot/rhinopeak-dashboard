"""
E-commerce — E-commerce Management plugin.
"""

import logging

from apps.rhinokhata.plugin_manager.sdk import PluginBase

logger = logging.getLogger(__name__)


class Plugin(PluginBase):
    plugin_id = "ecommerce"
    version = "1.0.0"

    def on_install(self):
        print("  [ecommerce] Installing E-commerce...")

    def on_enable(self):
        print("  [ecommerce] E-commerce enabled")
        self._register_ai_skills()
        self._register_event_handlers()

    def on_disable(self):
        print("  [ecommerce] E-commerce disabled")

    def on_uninstall(self):
        print("  [ecommerce] Removing e-commerce data...")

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
            print(f"  [ecommerce] Warning: could not register handlers: {e}")

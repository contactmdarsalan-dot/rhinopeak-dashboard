from __future__ import annotations

import logging

from django.apps import AppConfig

logger = logging.getLogger(__name__)


class RhinoKhataConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.rhinokhata"
    label = "rhinokhata"
    verbose_name = "RhinoKhata"

    def ready(self) -> None:
        """
        Called once by Django after all apps are loaded.
        - Ensures MongoDB indexes
        - Auto-discovers plugins and restores their persistent state
        """
        try:
            from apps.rhinokhata.services.mongo_service import ensure_indexes
            ensure_indexes()
        except Exception as exc:
            logger.warning("Could not ensure MongoDB indexes on startup.", extra={"error": str(exc)})

        try:
            from apps.rhinokhata.plugin_manager.manager import manager
            from apps.rhinokhata.plugin_manager.storage import store
            plugins = manager.discover()
            if plugins:
                logger.info("Discovered %d plugins on startup", len(plugins))
            # Log any plugins that were previously in error state
            error_plugins = [p_id for p_id in store.get_all_statuses()
                            if store.get_status(p_id).value == "error"]
            if error_plugins:
                logger.warning("Plugins in error state: %s", ", ".join(error_plugins))
        except Exception as exc:
            logger.warning("Could not auto-discover plugins on startup.", extra={"error": str(exc)})

        # Seed industries/plugins from hardcoded constants (legacy fallback)
        try:
            from apps.rhinokhata.services.mongo_service import seed_industries_and_plugins
            seed_industries_and_plugins()
        except Exception as exc:
            logger.info("Could not seed industries/plugins (already seeded or DB not ready).", extra={"error": str(exc)})

        # Load industry blueprints into cache (Blueprint Engine)
        try:
            from apps.rhinokhata.services.blueprint_service import load_all_blueprints
            count = len(load_all_blueprints())
            logger.info("Blueprint Engine loaded %d industry blueprints", count)
        except Exception as exc:
            logger.warning("Could not load blueprints on startup.", extra={"error": str(exc)})

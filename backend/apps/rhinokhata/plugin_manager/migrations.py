"""
Plugin Migration Runner — manages data schema migrations for plugins.

Each plugin can define migrations as Python files in a `migrations/` directory:
    plugins/myplugin/
        migrations/
            __init__.py
            0001_initial.py
            0002_add_batch_field.py

Migration files must have a `migrate(plugin, db)` function.
"""

import importlib
import importlib.util
import re
from pathlib import Path
from typing import Any, Optional

from .exceptions import PluginError
from .models import PluginInfo


MIGRATIONS_DIR = "migrations"
MIGRATION_FILE_PATTERN = re.compile(r"^(\d{4})_.+\.py$")


class MigrationError(PluginError):
    """Base migration exception."""


class Migration:
    """Represents a single migration file."""

    def __init__(self, number: int, name: str, path: Path):
        self.number = number
        self.name = name
        self.path = path
        self._module = None

    @property
    def module(self):
        if self._module is None:
            self._module = self._load()
        return self._module

    def _load(self):
        safe_name = f"migration_{self.number}"
        spec = importlib.util.spec_from_file_location(safe_name, str(self.path))
        if spec is None or spec.loader is None:
            raise MigrationError(f"Could not load migration: {self.path}")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod

    def run(self, plugin: PluginInfo, db: Any) -> None:
        if not hasattr(self.module, "migrate"):
            raise MigrationError(
                f"Migration {self.number} missing 'migrate(plugin, db)' function"
            )
        self.module.migrate(plugin, db)


class MigrationRunner:
    """Discovers and runs plugin migrations in order."""

    def __init__(self):
        self._migrations: dict[str, list[Migration]] = {}

    def discover(self, plugin: PluginInfo) -> list[Migration]:
        plugin_path = Path(plugin.path)
        migrations_dir = plugin_path / MIGRATIONS_DIR

        if not migrations_dir.exists():
            return []

        migrations = []
        for f in sorted(migrations_dir.iterdir()):
            match = MIGRATION_FILE_PATTERN.match(f.name)
            if match:
                number = int(match.group(1))
                name = f.stem
                migrations.append(Migration(number, name, f))

        self._migrations[plugin.id] = migrations
        return migrations

    def get_migrations(self, plugin_id: str) -> list[Migration]:
        return self._migrations.get(plugin_id, [])

    def run_pending(self, plugin: PluginInfo, applied: set[int], db: Any = None) -> list[int]:
        migrations = self.discover(plugin)
        ran = []

        for m in migrations:
            if m.number not in applied:
                m.run(plugin, db)
                ran.append(m.number)

        return ran

    def run_all(self, plugin: PluginInfo, db: Any = None) -> list[int]:
        return self.run_pending(plugin, set(), db)


migration_runner = MigrationRunner()

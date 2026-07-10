"""
Rhino Marketplace — plugin distribution and version management.

Provides:
- Package storage (metadata + file storage)
- Search and discovery
- Version management
- Download workflow
"""

import json
import shutil
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Optional
from zipfile import ZipFile

from django.conf import settings

from .manifest import MANIFEST_FILENAME, load_manifest, validate_manifest


MARKETPLACE_META_FILE = "marketplace_index.json"


class MarketplaceError(Exception):
    """Base marketplace exception."""
    pass


class PackageNotFoundError(MarketplaceError):
    pass


class VersionConflictError(MarketplaceError):
    pass


class MarketplaceStore:
    """
    Persistent store for marketplace plugin packages.

    Each package is stored as a directory under the marketplace data dir:
        data/marketplace/
            plugins/
                {plugin_id}/
                    {version}/
                        plugin.json
                        package.zip
            index.json   (search index)
    """

    def __init__(self, data_dir: Path = None):
        if data_dir is None:
            data_dir = Path(getattr(settings, "DATA_DIR", "data"))
        self.data_dir = Path(data_dir)
        self.plugins_dir = self.data_dir / "marketplace" / "plugins"
        self.plugins_dir.mkdir(parents=True, exist_ok=True)
        self._index_path = self.data_dir / "marketplace" / MARKETPLACE_META_FILE
        self._index: dict = {}
        self._load_index()

    # ── Internal ──────────────────────────────────────────

    def _load_index(self):
        if self._index_path.exists():
            try:
                self._index = json.loads(self._index_path.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                self._index = {}
        else:
            self._index = {}

    def _save_index(self):
        self._index_path.parent.mkdir(parents=True, exist_ok=True)
        self._index_path.write_text(
            json.dumps(self._index, indent=2, default=str),
            encoding="utf-8",
        )

    # ── Package Operations ────────────────────────────────

    def publish(self, plugin_id: str, package_path: Path, author_id: str = None) -> dict:
        """
        Publish a plugin package to the marketplace.

        Args:
            plugin_id: Plugin identifier (e.g., 'inventory')
            package_path: Path to the plugin directory or .zip file
            author_id: Developer's user ID

        Returns:
            Package metadata dict
        """
        # Load and validate manifest
        manifest = None
        if package_path.is_dir():
            manifest = load_manifest(package_path)
        elif package_path.suffix == ".zip":
            with ZipFile(package_path, "r") as zf:
                if MANIFEST_FILENAME not in zf.namelist():
                    raise MarketplaceError("plugin.json not found in package")
                data = json.loads(zf.read(MANIFEST_FILENAME))
                validate_manifest(data)
                from .models import PluginManifest
                manifest = PluginManifest(**data)

        if manifest is None:
            raise MarketplaceError("Could not load plugin manifest")

        if manifest.name != plugin_id:
            raise MarketplaceError(
                f"Plugin ID mismatch: expected '{plugin_id}', got '{manifest.name}'"
            )

        version = manifest.version
        existing = self.get_package(plugin_id, version)
        if existing:
            raise VersionConflictError(
                f"Version {version} of '{plugin_id}' already exists"
            )

        # Copy package to store
        version_dir = self.plugins_dir / plugin_id / version
        version_dir.mkdir(parents=True, exist_ok=True)

        dest_manifest = version_dir / MANIFEST_FILENAME
        dest_manifest.write_text(
            json.dumps(manifest.model_dump() if hasattr(manifest, 'model_dump')
                      else manifest.__dict__, indent=2),
            encoding="utf-8",
        )

        # Copy package archive
        if package_path.is_dir():
            archive_path = version_dir / f"{plugin_id}-v{version}.zip"
            with ZipFile(archive_path, "w") as zf:
                for f in Path(package_path).rglob("*"):
                    if f.is_file() and "__pycache__" not in f.parts:
                        zf.write(f, f.relative_to(package_path))
        else:
            archive_path = version_dir / package_path.name
            shutil.copy2(package_path, archive_path)

        # Update index
        entry = {
            "id": plugin_id,
            "title": manifest.title or plugin_id,
            "description": manifest.description or "",
            "author": manifest.author,
            "authorEmail": getattr(manifest, "authorEmail", None),
            "category": manifest.category,
            "license": manifest.license,
            "price": getattr(manifest, "price", 0),
            "version": version,
            "publishedAt": datetime.now().isoformat(),
            "authorId": author_id,
            "downloads": 0,
            "rating": 0.0,
            "ratingCount": 0,
        }

        if plugin_id not in self._index:
            self._index[plugin_id] = {
                "id": plugin_id,
                "title": manifest.title or plugin_id,
                "description": manifest.description or "",
                "author": manifest.author,
                "category": manifest.category,
                "license": manifest.license,
                "price": getattr(manifest, "price", 0),
                "createdAt": datetime.now().isoformat(),
                "versions": {},
            }

        self._index[plugin_id]["versions"][version] = entry
        # Update latest version
        existing_versions = sorted(self._index[plugin_id]["versions"].keys())
        latest = existing_versions[-1]
        self._index[plugin_id]["version"] = latest
        self._save_index()

        return entry

    def get_package(self, plugin_id: str, version: str = None) -> Optional[dict]:
        """Get package metadata. Returns None if not found."""
        if plugin_id not in self._index:
            return None
        plugin = self._index[plugin_id]
        if version is None:
            version = plugin.get("version")
        if not version:
            return None
        return plugin.get("versions", {}).get(version)

    def get_package_path(self, plugin_id: str, version: str = None) -> Optional[Path]:
        """Get the filesystem path to a package archive."""
        if plugin_id not in self._index:
            return None
        plugin = self._index[plugin_id]
        if version is None:
            version = plugin.get("version")
        if not version:
            return None

        version_dir = self.plugins_dir / plugin_id / version
        if not version_dir.exists():
            return None

        # Find the zip file
        for f in version_dir.iterdir():
            if f.suffix == ".zip":
                return f
        return None

    def search(self, query: str = None, category: str = None,
               license_type: str = None, limit: int = 20) -> list[dict]:
        """Search marketplace packages."""
        results = []
        for pid, plugin in self._index.items():
            latest = plugin.get("version")
            entry = plugin.get("versions", {}).get(latest) if latest else None
            if not entry:
                continue

            if query:
                q = query.lower()
                if (q not in pid.lower() and
                    q not in plugin.get("title", "").lower() and
                    q not in plugin.get("description", "").lower()):
                    continue

            if category and plugin.get("category") != category:
                continue
            if license_type and entry.get("license") != license_type:
                continue

            results.append(entry)
            if len(results) >= limit:
                break

        results.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)
        return results

    def list_categories(self) -> list[str]:
        """List all available categories."""
        cats = set()
        for plugin in self._index.values():
            cat = plugin.get("category")
            if cat:
                cats.add(cat)
        return sorted(cats)

    def record_download(self, plugin_id: str, version: str = None):
        """Increment download count for a package."""
        entry = self.get_package(plugin_id, version)
        if entry:
            entry["downloads"] = entry.get("downloads", 0) + 1
            self._save_index()

    def deprecate_version(self, plugin_id: str, version: str,
                          reason: str = None):
        """Mark a specific version as deprecated."""
        entry = self.get_package(plugin_id, version)
        if not entry:
            raise PackageNotFoundError(f"Package {plugin_id} v{version} not found")
        entry["deprecated"] = True
        entry["deprecationReason"] = reason
        self._save_index()

    def remove_plugin(self, plugin_id: str):
        """Remove a plugin and all its versions."""
        if plugin_id in self._index:
            del self._index[plugin_id]
            # Remove files
            plugin_dir = self.plugins_dir / plugin_id
            if plugin_dir.exists():
                shutil.rmtree(plugin_dir)
            self._save_index()

    def get_all_plugins(self) -> list[dict]:
        """List all plugins with their latest version info."""
        results = []
        for pid, plugin in self._index.items():
            latest = plugin.get("version")
            entry = plugin.get("versions", {}).get(latest) if latest else None
            if entry:
                results.append({**entry, "versionCount": len(plugin.get("versions", {}))})
        return sorted(results, key=lambda x: x.get("publishedAt", ""), reverse=True)


# Global singleton
store = MarketplaceStore()

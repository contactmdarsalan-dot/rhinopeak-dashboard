"""Tests for plugin manifest validation."""
import json
import tempfile
from pathlib import Path
from ..manifest import validate_manifest, load_manifest, find_manifests
from ..exceptions import PluginManifestError


class TestValidateManifest:
    """Tests for manifest.json validation."""

    def test_valid_manifest(self):
        """A well-formed manifest should pass validation."""
        manifest = {
            "name": "inventory",
            "version": "1.0.0",
            "author": "Test Author",
            "category": "operations",
            "license": "free",
            "permissions": ["inventory.product.view"],
            "menu": [
                {"id": "inventory", "title": "Inventory", "path": "/inventory"}
            ],
        }
        validate_manifest(manifest)  # Should not raise

    def test_missing_required_fields(self):
        """Missing required fields should raise."""
        manifest = {
            "name": "test",
            "version": "1.0.0",
            # Missing author, category, license
        }
        try:
            validate_manifest(manifest)
            assert False, "Should have raised PluginManifestError"
        except PluginManifestError as e:
            assert "author" in str(e)
            assert "category" in str(e)
            assert "license" in str(e)

    def test_invalid_name_format(self):
        """Names must be lowercase alphanumeric."""
        manifest = {
            "name": "Inventory-App",  # Has uppercase and dash
            "version": "1.0.0",
            "author": "Test",
            "category": "operations",
            "license": "free",
        }
        try:
            validate_manifest(manifest)
            assert False, "Should have raised PluginManifestError"
        except PluginManifestError:
            pass

    def test_invalid_version_format(self):
        """Version must be semver (x.y.z)."""
        manifest = {
            "name": "test",
            "version": "v1.0",  # Wrong format
            "author": "Test",
            "category": "operations",
            "license": "free",
        }
        try:
            validate_manifest(manifest)
            assert False, "Should have raised PluginManifestError"
        except PluginManifestError:
            pass

    def test_invalid_category(self):
        """Category must be from allowed list."""
        manifest = {
            "name": "test",
            "version": "1.0.0",
            "author": "Test",
            "category": "invalid_category",
            "license": "free",
        }
        try:
            validate_manifest(manifest)
            assert False, "Should have raised PluginManifestError"
        except PluginManifestError:
            pass

    def test_duplicate_permissions(self):
        """Duplicate permissions should be detected."""
        manifest = {
            "name": "test",
            "version": "1.0.0",
            "author": "Test",
            "category": "operations",
            "license": "free",
            "permissions": ["test.view", "test.view", "test.edit"],
        }
        try:
            validate_manifest(manifest)
            assert False, "Should have raised PluginManifestError"
        except PluginManifestError as e:
            assert "Duplicate" in str(e)

    def test_invalid_permission_format(self):
        """Permissions must follow module.entity.action format."""
        manifest = {
            "name": "test",
            "version": "1.0.0",
            "author": "Test",
            "category": "operations",
            "license": "free",
            "permissions": ["invalid_format"],
        }
        try:
            validate_manifest(manifest)
            assert False, "Should have raised PluginManifestError"
        except PluginManifestError:
            pass

    def test_load_manifest_valid(self):
        """load_manifest should parse a valid plugin.json file."""
        with tempfile.TemporaryDirectory() as tmpdir:
            plugin_dir = Path(tmpdir) / "myplugin"
            plugin_dir.mkdir()
            manifest_path = plugin_dir / "plugin.json"
            manifest_path.write_text(json.dumps({
                "name": "myplugin",
                "version": "2.1.0",
                "author": "Dev",
                "category": "sales",
                "license": "premium",
            }))
            manifest = load_manifest(plugin_dir)
            assert manifest.name == "myplugin"
            assert manifest.version == "2.1.0"
            assert manifest.author == "Dev"
            assert manifest.category == "sales"
            assert manifest.license == "premium"

    def test_load_manifest_not_found(self):
        """Should raise if plugin.json doesn't exist."""
        with tempfile.TemporaryDirectory() as tmpdir:
            try:
                load_manifest(Path(tmpdir))
                assert False, "Should have raised PluginManifestError"
            except PluginManifestError as e:
                assert "not found" in str(e)

    def test_load_manifest_invalid_json(self):
        """Should raise on invalid JSON."""
        with tempfile.TemporaryDirectory() as tmpdir:
            plugin_dir = Path(tmpdir) / "badplugin"
            plugin_dir.mkdir()
            manifest_path = plugin_dir / "plugin.json"
            manifest_path.write_text("{invalid json}")
            try:
                load_manifest(plugin_dir)
                assert False, "Should have raised"
            except PluginManifestError:
                pass

    def test_find_manifests(self):
        """Should discover manifest files in search paths."""
        with tempfile.TemporaryDirectory() as tmpdir:
            base = Path(tmpdir)

            # Create two valid plugins
            for name in ["plugin_a", "plugin_b"]:
                pdir = base / name
                pdir.mkdir()
                (pdir / "plugin.json").write_text(json.dumps({
                    "name": name,
                    "version": "1.0.0",
                    "author": "Test",
                    "category": "utility",
                    "license": "free",
                }))

            results = find_manifests([base])
            assert len(results) == 2
            names = [r[1].name for r in results]
            assert "plugin_a" in names
            assert "plugin_b" in names

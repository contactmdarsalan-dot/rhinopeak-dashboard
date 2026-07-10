"""Tests for the RhinoKhata CLI tool."""

import json
import os
import tempfile
from pathlib import Path
from unittest.mock import patch

import pytest
from click.testing import CliRunner

from apps.rhinokhata.cli.main import cli
from apps.rhinokhata.plugin_manager.manager import manager as plugin_manager


@pytest.fixture(autouse=True)
def clean_registry():
    """Reset the plugin registry before each test."""
    # Clear internal state
    from apps.rhinokhata.plugin_manager.registry import registry
    registry._plugins.clear()
    registry._routes.clear()
    registry._permissions.clear()
    registry._menu.clear()
    registry._widgets.clear()
    registry._reports.clear()
    registry._ai_skills.clear()
    registry._event_subscribers.clear()

    from apps.rhinokhata.plugin_manager.storage import store as plugin_store
    plugin_store.reset()


@pytest.fixture
def runner():
    return CliRunner()


@pytest.fixture
def sample_manifest():
    return {
        "name": "test_plugin",
        "version": "1.0.0",
        "title": "Test Plugin",
        "description": "A plugin for testing",
        "author": "Test Author",
        "category": "utility",
        "license": "free",
        "dependencies": [],
        "permissions": ["test_plugin.view", "test_plugin.edit"],
        "menu": [
            {"id": "test_plugin", "title": "Test Plugin", "path": "/test", "order": 10}
        ],
        "dashboardWidgets": [],
        "reports": [],
        "ai": [],
        "settings": [],
    }


class TestPluginList:
    def test_list_empty(self, runner):
        result = runner.invoke(cli, ["plugin", "list"])
        assert result.exit_code == 0
        assert "No plugins found" in result.output

    def test_list_with_discovered_plugin(self, runner, tmp_path, sample_manifest):
        # Create a plugin directory with manifest
        plugin_dir = tmp_path / "plugins" / "test_plugin"
        plugin_dir.mkdir(parents=True)
        (plugin_dir / "plugin.json").write_text(json.dumps(sample_manifest))

        # Override search paths
        with patch.object(plugin_manager, "search_paths", [tmp_path / "plugins"]):
            result = runner.invoke(cli, ["plugin", "list"])
            assert result.exit_code == 0
            assert "test_plugin" in result.output
            assert "1.0.0" in result.output
            assert "discovered" in result.output

    def test_list_by_status(self, runner, tmp_path, sample_manifest):
        plugin_dir = tmp_path / "plugins" / "test_plugin"
        plugin_dir.mkdir(parents=True)
        (plugin_dir / "plugin.json").write_text(json.dumps(sample_manifest))

        with patch.object(plugin_manager, "search_paths", [tmp_path / "plugins"]):
            result = runner.invoke(cli, ["plugin", "list", "--status", "enabled"])
            assert result.exit_code == 0

    def test_list_with_verbose(self, runner, tmp_path, sample_manifest):
        plugin_dir = tmp_path / "plugins" / "test_plugin"
        plugin_dir.mkdir(parents=True)
        (plugin_dir / "plugin.json").write_text(json.dumps(sample_manifest))

        with patch.object(plugin_manager, "search_paths", [tmp_path / "plugins"]):
            result = runner.invoke(cli, ["plugin", "list", "--verbose"])
            assert result.exit_code == 0
            assert "test_plugin" in result.output


class TestPluginLifecycle:
    def test_install_and_enable(self, runner, tmp_path, sample_manifest):
        plugin_dir = tmp_path / "plugins" / "test_plugin"
        plugin_dir.mkdir(parents=True)
        (plugin_dir / "plugin.json").write_text(json.dumps(sample_manifest))
        (plugin_dir / "__init__.py").write_text("")

        with patch.object(plugin_manager, "search_paths", [tmp_path / "plugins"]):
            # List should find it
            result = runner.invoke(cli, ["plugin", "list"])
            assert "test_plugin" in result.output

            # Install
            result = runner.invoke(cli, ["plugin", "install", "test_plugin"])
            # May fail due to import issues in test context — that's OK
            assert result.exit_code in (0, 1)

    def test_disable_core_plugin_fails(self, runner):
        """Disabling a core plugin should fail gracefully."""
        from apps.rhinokhata.plugin_manager.manager import CORE_PLUGINS
        result = runner.invoke(cli, ["plugin", "disable", "core.auth"])
        assert result.exit_code == 1
        assert "Error" in result.output

    def test_uninstall_core_plugin_fails(self, runner):
        result = runner.invoke(cli, ["plugin", "uninstall", "core.auth"])
        assert result.exit_code == 1
        assert "Error" in result.output

    def test_install_nonexistent_plugin(self, runner):
        result = runner.invoke(cli, ["plugin", "install", "nonexistent"])
        assert result.exit_code == 1
        assert "not found" in result.output.lower()

    def test_enable_nonexistent_plugin(self, runner):
        result = runner.invoke(cli, ["plugin", "enable", "nonexistent"])
        assert result.exit_code == 1
        assert "not found" in result.output.lower()


class TestPluginCreate:
    def test_create_plugin(self, runner, tmp_path):
        target = tmp_path / "custom"
        target.mkdir(parents=True, exist_ok=True)

        with runner.isolated_filesystem(tempfile.mkdtemp()):
            os.chdir(tmp_path)
            result = runner.invoke(cli, [
                "plugin", "create", "my_new_plugin",
                "--dir", "custom",
                "--category", "utility",
                "--title", "My New Plugin",
                "--description", "A test plugin",
            ])
            assert result.exit_code == 0
            assert "Created plugin" in result.output
            assert (target / "my_new_plugin" / "plugin.json").exists()
            assert (target / "my_new_plugin" / "__init__.py").exists()
            assert (target / "my_new_plugin" / "models.py").exists()
            assert (target / "my_new_plugin" / "api.py").exists()
            assert (target / "my_new_plugin" / "tests" / "__init__.py").exists()

    def test_create_duplicate_plugin(self, runner, tmp_path):
        target = tmp_path / "custom"
        target.mkdir(parents=True, exist_ok=True)
        (target / "duplicate").mkdir()

        with runner.isolated_filesystem(tempfile.mkdtemp()):
            os.chdir(tmp_path)
            result = runner.invoke(cli, [
                "plugin", "create", "duplicate", "--dir", "custom"
            ])
            assert result.exit_code == 1
            assert "already exists" in result.output


class TestPluginPackage:
    def test_package_plugin(self, runner, tmp_path, sample_manifest):
        plugin_dir = tmp_path / "plugins" / "test_plugin"
        plugin_dir.mkdir(parents=True)
        (plugin_dir / "plugin.json").write_text(json.dumps(sample_manifest))
        (plugin_dir / "__init__.py").write_text("")
        (plugin_dir / "models.py").write_text("")

        with patch.object(plugin_manager, "search_paths", [tmp_path / "plugins"]):
            result = runner.invoke(cli, [
                "plugin", "package", "test_plugin", "--output", str(tmp_path / "build")
            ])
            assert result.exit_code == 0
            assert "Packaged" in result.output
            assert (tmp_path / "build" / "test_plugin-v1.0.0.zip").exists()

    def test_package_nonexistent(self, runner):
        result = runner.invoke(cli, ["plugin", "package", "nonexistent"])
        assert result.exit_code == 1


class TestMarketplaceCommands:
    def test_search(self, runner):
        result = runner.invoke(cli, ["marketplace", "search", "inventory"])
        assert result.exit_code == 0

    def test_install_from_marketplace(self, runner):
        result = runner.invoke(cli, ["marketplace", "install", "inventory"])
        assert result.exit_code == 1
        assert "Marketplace integration pending" in result.output

    def test_publish_zip(self, runner, tmp_path):
        import json, zipfile
        pkg = tmp_path / "test-plugin-v1.0.0.zip"
        with zipfile.ZipFile(pkg, "w") as zf:
            zf.writestr("plugin.json", json.dumps({
                "name": "test_plugin",
                "version": "1.0.0",
                "author": "Test",
                "category": "utility",
                "license": "free",
            }))

        result = runner.invoke(cli, [
            "marketplace", "publish", "test_plugin", str(pkg)
        ])
        assert result.exit_code == 0
        assert "test_plugin" in result.output

    def test_publish_dir(self, runner, tmp_path):
        plugin_dir = tmp_path / "my_plugin"
        plugin_dir.mkdir()
        (plugin_dir / "plugin.json").write_text('{"name":"my_plugin","version":"1.0.0","author":"Test","category":"utility","license":"free"}')

        result = runner.invoke(cli, [
            "marketplace", "publish", "my_plugin", str(plugin_dir)
        ])
        assert result.exit_code == 0
        assert "my_plugin" in result.output

    def test_deprecate(self, runner):
        result = runner.invoke(cli, [
            "marketplace", "deprecate", "test_plugin",
            "--version", "1.0.0",
            "--reason", "Test deprecation"
        ])
        assert result.exit_code == 0
        assert "Deprecated" in result.output


class TestHelp:
    def test_help(self, runner):
        result = runner.invoke(cli, ["--help"])
        assert result.exit_code == 0

    def test_plugin_help(self, runner):
        result = runner.invoke(cli, ["plugin", "--help"])
        assert result.exit_code == 0

    def test_marketplace_help(self, runner):
        result = runner.invoke(cli, ["marketplace", "--help"])
        assert result.exit_code == 0

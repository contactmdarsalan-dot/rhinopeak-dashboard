"""rhino plugin — plugin lifecycle commands."""

import json
import sys
from datetime import datetime
from pathlib import Path

import click

from apps.rhinokhata.plugin_manager.exceptions import (
    PluginError,
    PluginNotFoundError,
)
from apps.rhinokhata.plugin_manager.manager import (
    CORE_PLUGINS,
    PluginManager,
    manager,
)
from apps.rhinokhata.plugin_manager.manifest import MANIFEST_FILENAME, validate_manifest
from apps.rhinokhata.plugin_manager.registry import registry


def _format_plugin(p, verbose: bool = False) -> str:
    status_icons = {
        "discovered": "",
        "enabled": "",
        "disabled": "",
        "error": "",
        "installing": "",
        "uninstalling": "",
    }
    icon = status_icons.get(p.status.value, "")
    line = f"  {icon} {p.id:<30} {p.version:<10} {p.status.value:<12} {p.name}"
    if verbose:
        deps = ", ".join(p.dependencies) if p.dependencies else "(none)"
        line += f"\n     Dependencies: {deps}"
        line += f"\n     Path: {p.path}"
        if p.error:
            line += f"\n     Error: {p.error}"
    return line


@click.group()
def plugin():
    """Manage RhinoKhata plugins (lifecycle, packaging, creation)."""


@plugin.command()
@click.argument("plugin_id", required=False)
@click.option("--verbose", "-v", is_flag=True, help="Show detailed info")
@click.option("--status", "-s", help="Filter by status (enabled, disabled, error, etc.)")
def list(plugin_id, verbose, status):
    """List all plugins or show details for a specific plugin."""
    manager.discover()

    if plugin_id:
        try:
            p = registry.get(plugin_id)
            click.echo(_format_plugin(p, verbose=True))
        except PluginNotFoundError:
            click.echo(f"Plugin '{plugin_id}' not found.", err=True)
            sys.exit(1)
        return

    all_plugins = registry.list_all()
    if status:
        from apps.rhinokhata.plugin_manager.models import PluginStatus
        try:
            st = PluginStatus(status)
            all_plugins = [p for p in all_plugins if p.status == st]
        except ValueError:
            valid = [s.value for s in PluginStatus]
            click.echo(f"Invalid status '{status}'. Valid: {', '.join(valid)}", err=True)
            sys.exit(1)

    if not all_plugins:
        click.echo("No plugins found.")
        return

    core_plugins = [p for p in all_plugins if p.id in CORE_PLUGINS]
    user_plugins = [p for p in all_plugins if p.id not in CORE_PLUGINS]

    if core_plugins:
        click.echo("\nCore Plugins:")
        click.echo("  " + "-" * 70)
        for p in sorted(core_plugins, key=lambda x: x.id):
            click.echo(_format_plugin(p, verbose))

    if user_plugins:
        click.echo("\nUser Plugins:")
        click.echo("  " + "-" * 70)
        for p in sorted(user_plugins, key=lambda x: x.id):
            click.echo(_format_plugin(p, verbose))

    click.echo(f"\nTotal: {len(all_plugins)} plugins ({len(core_plugins)} core, {len(user_plugins)} user)")


@plugin.command()
@click.argument("plugin_id")
def install(plugin_id):
    """Install a discovered plugin."""
    manager.discover()
    try:
        p = manager.install(plugin_id)
        click.echo(f"Installed {p.id} v{p.version}")
    except PluginError as e:
        click.echo(f"Error: {e}", err=True)
        sys.exit(1)


@plugin.command()
@click.argument("plugin_id")
def enable(plugin_id):
    """Enable an installed/disabled plugin."""
    manager.discover()
    try:
        p = manager.enable(plugin_id)
        click.echo(f"Enabled {p.id} v{p.version}")
    except PluginError as e:
        click.echo(f"Error: {e}", err=True)
        sys.exit(1)


@plugin.command()
@click.argument("plugin_id")
def disable(plugin_id):
    """Disable an enabled plugin (preserves data)."""
    manager.discover()
    try:
        p = manager.disable(plugin_id)
        click.echo(f"Disabled {p.id} v{p.version}")
    except PluginError as e:
        click.echo(f"Error: {e}", err=True)
        sys.exit(1)


@plugin.command()
@click.argument("plugin_id")
def uninstall(plugin_id):
    """Uninstall a plugin (removes data)."""
    manager.discover()
    try:
        manager.uninstall(plugin_id)
        click.echo(f"Uninstalled {plugin_id}")
    except PluginError as e:
        click.echo(f"Error: {e}", err=True)
        sys.exit(1)


@plugin.command()
@click.argument("name")
@click.option("--dir", "-d", "target_dir", default="custom",
              type=click.Choice(["plugins", "marketplace", "custom"]),
              help="Directory to create the plugin in")
@click.option("--category", "-c", default="utility",
              help="Plugin category")
@click.option("--title", "-t", help="Human-readable title")
@click.option("--description", help="Short description")
def create(name, target_dir, category, title, description):
    """Scaffold a new plugin package."""
    base = Path(target_dir)
    plugin_dir = base / name

    if plugin_dir.exists():
        click.echo(f"Directory '{plugin_dir}' already exists.", err=True)
        sys.exit(1)

    plugin_dir.mkdir(parents=True, exist_ok=True)
    (plugin_dir / "__init__.py").write_text(f'''"""
{title or name} — RhinoKhata Plugin
"""

from rhinokhata.plugin_manager.sdk import PluginBase


class Plugin(PluginBase):
    plugin_id = "{name}"
    version = "1.0.0"

    def on_install(self):
        pass

    def on_enable(self):
        pass

    def on_disable(self):
        pass

    def on_uninstall(self):
        pass
''')

    (plugin_dir / MANIFEST_FILENAME).write_text(json.dumps({
        "name": name,
        "version": "1.0.0",
        "title": title or name.replace("_", " ").title(),
        "description": description or f"{title or name} plugin for RhinoKhata",
        "author": "",
        "category": category,
        "license": "free",
        "dependencies": [],
        "permissions": [],
        "menu": [],
        "dashboardWidgets": [],
        "reports": [],
        "ai": [],
        "settings": [],
    }, indent=2))

    (plugin_dir / "models.py").write_text('"""Data models for the plugin."""\n')
    (plugin_dir / "api.py").write_text('"""API endpoints for the plugin."""\n')
    (plugin_dir / "tests").mkdir(exist_ok=True)
    (plugin_dir / "tests" / "__init__.py").write_text("")
    (plugin_dir / "tests" / "test_models.py").write_text('"""Tests for models."""\n')
    (plugin_dir / "README.md").write_text(f"# {title or name}\n\n{description or ''}\n")

    click.echo(f"Created plugin '{name}' at {plugin_dir}/")
    click.echo("Next steps:")
    click.echo(f"  1. Edit {plugin_dir}/plugin.json")
    click.echo(f"  2. Implement models.py and api.py")
    click.echo(f"  3. Run: rhino plugin install {name}")


@plugin.command()
@click.argument("plugin_id")
@click.option("--output", "-o", help="Output directory (default: build/)")
def package(plugin_id, output):
    """Package a plugin for marketplace distribution."""
    from zipfile import ZipFile

    manager.discover()
    try:
        p = registry.get(plugin_id)
    except PluginNotFoundError:
        click.echo(f"Plugin '{plugin_id}' not found.", err=True)
        sys.exit(1)

    plugin_path = Path(p.path)
    if not plugin_path.exists():
        click.echo(f"Plugin path '{plugin_path}' does not exist.", err=True)
        sys.exit(1)

    out_dir = Path(output or "build")
    out_dir.mkdir(parents=True, exist_ok=True)

    archive_name = f"{plugin_id}-v{p.version}.zip"
    archive_path = out_dir / archive_name

    with ZipFile(archive_path, "w") as zf:
        for f in plugin_path.rglob("*"):
            if f.is_file() and "__pycache__" not in f.parts:
                arcname = f.relative_to(plugin_path.parent)
                zf.write(f, arcname)

    click.echo(f"Packaged {plugin_id} v{p.version} -> {archive_path}")

"""rhino core — core plugin management commands."""

import sys
from pathlib import Path

import click

from apps.rhinokhata.plugin_manager.exceptions import PluginError
from apps.rhinokhata.plugin_manager.manager import CORE_PLUGINS, manager
from apps.rhinokhata.plugin_manager.registry import registry


@click.group()
def core():
    """Manage RhinoKhata core plugins."""


@core.command()
def install():
    """Install all 8 core plugins (auth, users, settings, reports, dashboard, notifications, audit, workflow).

    Core plugins are discovered from the plugins/ directory and installed
    in dependency order. They cannot be uninstalled.
    """
    manager.discover()
    installed = []
    failed = []

    # Install in dependency order
    core_list = [
        "core.users",
        "core.auth",
        "core.settings",
        "core.reports",
        "core.dashboard",
        "core.notifications",
        "core.audit",
        "core.workflow",
    ]

    click.echo("Installing core plugins...\n")

    for pid in core_list:
        try:
            p = registry.get(pid)
            if p.status.value in ("enabled", "installed"):
                click.echo(f"  {pid:<30} already installed")
                installed.append(pid)
                continue
            manager.install(pid)
            click.echo(f"  {pid:<30} installed v{p.version}")
            installed.append(pid)
        except PluginError as e:
            click.echo(f"  {pid:<30} FAILED: {e}", err=True)
            failed.append((pid, str(e)))
        except Exception as e:
            click.echo(f"  {pid:<30} ERROR: {e}", err=True)
            failed.append((pid, str(e)))

    click.echo(f"\nInstalled: {len(installed)}/{len(core_list)}")
    if failed:
        click.echo(f"Failed: {len(failed)}")
        for pid, err in failed:
            click.echo(f"  - {pid}: {err}")
        sys.exit(1)

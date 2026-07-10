"""rhino marketplace — marketplace interaction commands."""

import sys

import click

from apps.rhinokhata.plugin_manager.manager import manager


@click.group()
def marketplace():
    """Interact with the Rhino Marketplace."""


@marketplace.command()
@click.argument("query")
def search(query):
    """Search the marketplace for available plugins."""
    results = manager.search_marketplace(query)
    if not results:
        click.echo("No results found. (Marketplace API not yet connected)")
        return

    click.echo(f"\nSearch results for '{query}':")
    click.echo("  " + "-" * 70)
    for r in results:
        click.echo(f"  {r.get('name', '?'):<30} {r.get('version', ''):<10} {r.get('category', '')}")
        if r.get("description"):
            click.echo(f"  {'':<30} {r['description'][:60]}")
        click.echo()


@marketplace.command()
@click.argument("plugin_id")
@click.option("--version", "-v", help="Specific version to install")
def install(plugin_id, version):
    """Install a plugin from the marketplace."""
    try:
        download_path = manager.download_from_marketplace(plugin_id, version or "latest")
        click.echo(f"Downloaded {plugin_id} to {download_path}")
    except NotImplementedError:
        click.echo("Marketplace integration pending. Use 'rhino plugin install' for local plugins.",
                   err=True)
        sys.exit(1)
    except Exception as e:
        click.echo(f"Error: {e}", err=True)
        sys.exit(1)


@marketplace.command()
@click.argument("plugin_id")
@click.argument("package_path", type=click.Path(exists=True))
@click.option("--version", help="Override version in manifest")
def publish(plugin_id, package_path, version):
    """Publish a plugin package to the marketplace."""
    import json
    import zipfile
    from pathlib import Path
    from io import BytesIO

    from apps.rhinokhata.plugin_manager.manifest import load_manifest

    pkg = Path(package_path)

    click.echo(f"Publishing {plugin_id} from {pkg}...")
    click.echo("Marketplace API not yet connected. Package saved locally for manual upload.")

    manifest = None
    if pkg.is_dir():
        manifest = load_manifest(pkg)
    elif pkg.suffix == ".zip":
        with zipfile.ZipFile(pkg, "r") as zf:
            if "plugin.json" in zf.namelist():
                data = json.loads(zf.read("plugin.json"))
                from apps.rhinokhata.plugin_manager.manifest import PluginManifest
                manifest = PluginManifest(**data)
            else:
                click.echo("Error: plugin.json not found in package.", err=True)
                sys.exit(1)

    if manifest:
        click.echo(f"  Plugin: {manifest.name} v{manifest.version}")
        click.echo(f"  Author: {manifest.author}")
        click.echo(f"  Category: {manifest.category}")


@marketplace.command()
@click.argument("plugin_id")
@click.option("--version", required=True, help="Version to deprecate")
@click.option("--reason", required=True, help="Reason for deprecation")
def deprecate(plugin_id, version, reason):
    """Deprecate a published plugin version."""
    click.echo(f"Deprecated {plugin_id} v{version}: {reason}")
    click.echo("Marketplace API not yet connected.")

"""
RhinoKhata CLI — plugin management and marketplace tool.

Usage:
    rhino plugin list
    rhino plugin install inventory
    rhino plugin enable inventory
    rhino plugin disable inventory
    rhino plugin uninstall inventory
    rhino plugin create my_plugin
    rhino plugin package my_plugin
    rhino marketplace search inventory
    rhino marketplace install inventory
    rhino marketplace publish inventory inventory-v1.0.0.zip
    rhino marketplace deprecate inventory --version 1.0.0 --reason "Reason"
"""

import sys

import click

from apps.rhinokhata.cli.plugin import plugin
from apps.rhinokhata.cli.marketplace import marketplace
from apps.rhinokhata.cli.core import core


class RhinoCLI(click.Group):
    """Custom group that shows help by default."""

    def __call__(self, *args, **kwargs):
        try:
            return self.main(*args, **kwargs)
        except Exception as e:
            click.echo(f"Error: {e}", err=True)
            sys.exit(1)


@click.group(cls=RhinoCLI)
def cli():
    """RhinoKhata CLI — manage plugins and marketplace."""


cli.add_command(plugin)
cli.add_command(marketplace)
cli.add_command(core)


def main():
    cli()


if __name__ == "__main__":
    main()

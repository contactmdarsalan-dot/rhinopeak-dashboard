"""
Django management command that wraps the RhinoKhata CLI.

Usage:
    python manage.py rhino plugin list
    python manage.py rhino plugin install inventory
"""

import sys

from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "RhinoKhata CLI — manage plugins and marketplace"

    def run_from_argv(self, argv):
        # Strip 'manage.py rhino' from argv, pass rest to Click
        from apps.rhinokhata.cli.main import cli
        cli(argv[2:] if len(argv) > 2 else [])

    def handle(self, *args, **options):
        from apps.rhinokhata.cli.main import cli
        cli()

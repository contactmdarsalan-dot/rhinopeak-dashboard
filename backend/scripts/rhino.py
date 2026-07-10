#!/usr/bin/env python
"""
RhinoKhata CLI entry point.

This script configures Django and then delegates to the CLI.

Usage:
    python scripts/rhino.py plugin list
    python scripts/rhino.py plugin install inventory
"""

from __future__ import annotations

import os
import sys
from pathlib import Path


def main():
    # Ensure the backend root is on sys.path
    backend_root = Path(__file__).resolve().parent.parent
    sys.path.insert(0, str(backend_root))

    # Set up Django
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "rhinokhata_backend.settings")

    # Load .env if present
    env_path = Path(__file__).resolve().parent / ".env"
    if not env_path.exists():
        env_path = backend_root / ".env"
    if env_path.exists():
        try:
            from dotenv import load_dotenv

            load_dotenv(env_path)
        except ImportError:
            pass

    import django

    django.setup()

    # Now run the CLI
    from apps.rhinokhata.cli.main import cli

    cli()


if __name__ == "__main__":
    main()

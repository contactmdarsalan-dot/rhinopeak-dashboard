#!/usr/bin/env python
from __future__ import annotations

import os
import sys


def main() -> None:
    from pathlib import Path

    # Load .env file before Django starts
    env_path = Path(__file__).resolve().parent / ".env"
    if env_path.exists():
        try:
            from dotenv import load_dotenv

            load_dotenv(env_path)
        except ImportError:
            pass

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "rhinokhata_backend.settings")
    from django.core.management import execute_from_command_line

    execute_from_command_line(sys.argv)


if __name__ == "__main__":
    main()


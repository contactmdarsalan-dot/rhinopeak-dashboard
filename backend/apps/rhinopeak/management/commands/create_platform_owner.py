from __future__ import annotations

from typing import Any
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.rhinopeak.models import PlatformAdmin
from apps.rhinopeak.domain.security import hash_password, make_id
from apps.rhinopeak.services.common import normalize_email


class Command(BaseCommand):
    help = "Create the initial Platform Owner / Superadmin for RhinoKhata."

    def add_arguments(self, parser) -> None:
        parser.add_argument("--name", required=True, help="Full name of the Platform Owner")
        parser.add_argument("--email", required=True, help="Email address of the Platform Owner")
        parser.add_argument("--password", required=True, help="Secure password (at least 10 characters)")

    def handle(self, *args: Any, **options: Any) -> None:
        name = str(options["name"]).strip()
        email = normalize_email(str(options["email"]).strip())
        password = str(options["password"])

        if len(password) < 10:
            raise CommandError("Password must be at least 10 characters long.")

        if PlatformAdmin.objects.filter(role="Platform Owner").exists():
            raise CommandError("Platform owner already exists. Only one owner can be created.")

        if PlatformAdmin.objects.filter(email_normalized=email).exists():
            raise CommandError(f"A platform admin with email {email} already exists.")

        self.stdout.write(f"Creating platform owner for {email}...")

        salt, digest = hash_password(password)
        now = timezone.now()

        admin = PlatformAdmin.objects.create(
            id=make_id("padm"),
            name=name,
            email=email,
            email_normalized=email,
            role="Platform Owner",
            status="Active",
            last_active=now.isoformat(timespec="seconds"),
            password_salt=salt,
            password_hash=digest,
            created_by="system_cli",
            created_at=now,
        )

        self.stdout.write(self.style.SUCCESS(f"Successfully created Platform Owner: {admin.name} ({admin.email})"))

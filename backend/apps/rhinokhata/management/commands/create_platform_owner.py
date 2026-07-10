from __future__ import annotations

from typing import Any
from django.core.management.base import BaseCommand, CommandError

from apps.rhinokhata.data.mongo import collection
from apps.rhinokhata.domain.security import hash_password, make_id
from apps.rhinokhata.services.common import normalize_email, iso_now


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

        admins_collection = collection("platform_admins")

        if admins_collection.count_documents({"role": "Platform Owner"}) > 0:
            raise CommandError("Platform owner already exists. Only one owner can be created.")

        if admins_collection.count_documents({"emailNormalized": email}) > 0:
            raise CommandError(f"A platform admin with email {email} already exists.")

        self.stdout.write(f"Creating platform owner for {email}...")

        salt, digest = hash_password(password)
        now = iso_now()

        admin_doc = {
            "id": make_id("padm"),
            "name": name,
            "email": email,
            "emailNormalized": email,
            "role": "Platform Owner",
            "status": "Active",
            "lastActive": now,
            "phone": "",
            "permissions": ["platform.owner"],
            "lastLoginAt": now,
            "passwordSalt": salt,
            "passwordHash": digest,
            "createdBy": "system_cli",
            "createdAt": now,
            "updatedAt": now,
        }

        admins_collection.insert_one(admin_doc)

        self.stdout.write(self.style.SUCCESS(f"Successfully created Platform Owner: {name} ({email})"))

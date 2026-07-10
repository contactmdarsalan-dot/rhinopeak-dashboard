from __future__ import annotations

import os
from pathlib import Path

from django.core.management.base import BaseCommand
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa


class Command(BaseCommand):
    help = "Generate an RSA-2048 key pair for RS256 JWT signing"

    def add_arguments(self, parser):
        parser.add_argument(
            "--keys-dir",
            type=str,
            default="keys",
            help="Directory to write private.pem and public.pem (default: keys/)",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            help="Overwrite existing key files",
        )

    def handle(self, *args, **options):
        keys_dir = Path(options["keys_dir"]).resolve()
        if not keys_dir.is_absolute():
            keys_dir = Path.cwd() / keys_dir
        private_path = keys_dir / "private.pem"
        public_path = keys_dir / "public.pem"

        if private_path.exists() and not options["force"]:
            self.stderr.write(
                self.style.WARNING(
                    f"{private_path} already exists. Use --force to overwrite."
                )
            )
            return

        keys_dir.mkdir(parents=True, exist_ok=True)

        self.stdout.write("Generating RSA-2048 key pair...")
        private_key = rsa.generate_private_key(
            public_exponent=65537,
            key_size=2048,
        )
        private_bytes = private_key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption(),
        )
        public_key = private_key.public_key()
        public_bytes = public_key.public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo,
        )

        private_path.write_text(private_bytes.decode("utf-8"))
        public_path.write_text(public_bytes.decode("utf-8"))
        private_path.chmod(0o600)

        self.stdout.write(self.style.SUCCESS(f"Private key: {private_path}"))
        self.stdout.write(self.style.SUCCESS(f"Public key:  {public_path}"))
        self.stdout.write(
            self.style.WARNING(
                "Set RHINOKHATA_JWT_ALGORITHM=RS256 and the RSA_ key path env vars "
                "in your deployment to enable RS256 signing."
            )
        )

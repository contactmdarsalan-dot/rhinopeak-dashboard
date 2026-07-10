from __future__ import annotations

import os
import uuid

from .settings import *

MONGO_DB_NAME = os.environ.get("MONGO_DB_NAME", f"test_rhinokhata_{uuid.uuid4().hex[:16]}")

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
        "TEST": {
            "NAME": ":memory:",
        },
    }
}

SECRET_KEY = "test-secret-key-not-for-production"

RATE_LIMIT_GENERAL_MAX = 999999
RATE_LIMIT_AUTH_MAX = 999999

PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}

EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"

CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}

LOGGING = {
    "version": 1,
    "disable_existing_loggers": True,
    "handlers": {"null": {"class": "logging.NullHandler"}},
    "loggers": {"": {"handlers": ["null"]}},
}

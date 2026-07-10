from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
MONGO_URI = os.environ.get("RHINOKHATA_MONGO_URI", os.environ.get("MONGO_URI", "mongodb://localhost:27017"))
MONGO_DB_NAME = os.environ.get("RHINOKHATA_MONGO_DB_NAME", os.environ.get("RHINOKHATA_DB", "rhinokhata_dashboard"))
MONGO_SERVER_SELECTION_TIMEOUT_MS = int(os.environ.get("RHINOKHATA_MONGO_TIMEOUT_MS", "3000"))

# PRODUCTION-REQUIRED: set these env vars before deployment.
# DO NOT commit real values to source control.
SECRET_KEY = os.environ.get("RHINOKHATA_SECRET_KEY", "")
if not SECRET_KEY:
    raise RuntimeError("RHINOKHATA_SECRET_KEY environment variable is required.")
DEBUG = os.environ.get("RHINOKHATA_DEBUG", "0") == "1"
PRODUCTION = os.environ.get("RHINOKHATA_PRODUCTION", "0") == "1"
ALLOWED_HOSTS = [
    host.strip()
    for host in os.environ.get("RHINOKHATA_ALLOWED_HOSTS", "localhost,127.0.0.1,[::1]" if DEBUG else "").split(",")
    if host.strip()
]
if PRODUCTION and not ALLOWED_HOSTS:
    raise RuntimeError("RHINOKHATA_ALLOWED_HOSTS environment variable is required in production.")

# RSA key pair for JWT signing (RS256 algorithm)
# In production, use proper key management (HSM, AWS KMS, HashiCorp Vault)
RSA_PRIVATE_KEY_PATH = os.environ.get("RHINOKHATA_RSA_PRIVATE_KEY_PATH", str(BASE_DIR / "keys" / "private.pem"))
RSA_PUBLIC_KEY_PATH = os.environ.get("RHINOKHATA_RSA_PUBLIC_KEY_PATH", str(BASE_DIR / "keys" / "public.pem"))
JWT_ALGORITHM = os.environ.get("RHINOKHATA_JWT_ALGORITHM", "HS256")  # RS256 for production; genkeys command ships with 'manage.py genkeys'

# ── HttpOnly Cookie Configuration ────────────────────────────────────────────────
ACCESS_TOKEN_COOKIE_NAME = os.environ.get("RHINOKHATA_ACCESS_TOKEN_COOKIE", "rp_access_token")
REFRESH_TOKEN_COOKIE_NAME = os.environ.get("RHINOKHATA_REFRESH_TOKEN_COOKIE", "rp_refresh_token")
COOKIE_SECURE = os.environ.get("RHINOKHATA_COOKIE_SECURE", "1" if not DEBUG else "0") == "1"
COOKIE_SAMESITE = os.environ.get("RHINOKHATA_COOKIE_SAMESITE", "Strict")

# ── Redis Configuration ─────────────────────────────────────────────────────
REDIS_URL = os.environ.get("RHINOKHATA_REDIS_URL", "redis://localhost:6379/0")
REDIS_CACHE_TTL_SECONDS = int(os.environ.get("RHINOKHATA_REDIS_CACHE_TTL", "300"))  # 5 minutes default
REDIS_ENABLED = os.environ.get("RHINOKHATA_REDIS_ENABLED", "1") == "1"

# ── Celery Configuration ───────────────────────────────────────────────────
CELERY_BROKER_URL = os.environ.get("RHINOKHATA_CELERY_BROKER_URL", REDIS_URL)
CELERY_RESULT_BACKEND = os.environ.get("RHINOKHATA_CELERY_RESULT_BACKEND", REDIS_URL)
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = "UTC"

# ── API Versioning ───────────────────────────────────────────────────────────
API_VERSION = os.environ.get("RHINOKHATA_API_VERSION", "v1")
API_VERSION_HEADER = os.environ.get("RHINOKHATA_API_VERSION_HEADER", "X-API-Version")

# ── Monitoring & Observability ───────────────────────────────────────────────
SENTRY_DSN = os.environ.get("RHINOKHATA_SENTRY_DSN", "")
LOG_LEVEL = os.environ.get("RHINOKHATA_LOG_LEVEL", "INFO" if not DEBUG else "DEBUG")
LOG_FORMAT = os.environ.get("RHINOKHATA_LOG_FORMAT", "json")  # json or text
ENVIRONMENT = os.environ.get("RHINOKHATA_ENVIRONMENT", "development" if DEBUG else "production")
ENABLE_METRICS = os.environ.get("RHINOKHATA_ENABLE_METRICS", os.environ.get("ENABLE_METRICS", "1")) == "1"
ENABLE_AUDIT_LOGGING = os.environ.get("RHINOKHATA_ENABLE_AUDIT_LOGGING", "1") == "1"

# Hard-block startup if critical env vars are missing in non-debug mode
if not DEBUG:
    missing = []
    if SECRET_KEY == "rhinokhata-local-development-key" or len(SECRET_KEY) < 32:
        missing.append("RHINOKHATA_SECRET_KEY (must be ≥32 random chars)")
    if not ALLOWED_HOSTS:
        missing.append("RHINOKHATA_ALLOWED_HOSTS (comma-separated hostnames)")
    if not os.environ.get("RHINOKHATA_MONGO_URI"):
        missing.append("RHINOKHATA_MONGO_URI")
    if not os.environ.get("RHINOKHATA_CORS_ORIGINS"):
        missing.append("RHINOKHATA_CORS_ORIGINS")
    if missing:
        raise RuntimeError(f"Missing production environment variables: {', '.join(sorted(set(missing)))}")

INSTALLED_APPS = [
    "rest_framework",
    "apps.rhinokhata.apps.RhinoKhataConfig",
]

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'apps.rhinokhata.domain.auth_backend.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 50,
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ],
    'DEFAULT_PARSER_CLASSES': [
        'rest_framework.parsers.JSONParser',
        'rest_framework.parsers.FormParser',
        'rest_framework.parsers.MultiPartParser',
    ],
    'EXCEPTION_HANDLER': 'apps.rhinokhata.domain.exceptions.custom_exception_handler',
    'DEFAULT_THROTTLE_CLASSES': [
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
    ],
    'DEFAULT_THROTTLE_RATES': {
        'anon': '100/hour',
        'user': '1000/hour',
    },
}

MIDDLEWARE: list[str] = [
    "apps.rhinokhata.domain.csrf_middleware.CSRFMiddleware",
    "apps.rhinokhata.domain.security_headers_middleware.SecurityHeadersMiddleware",
    "apps.rhinokhata.domain.rate_limit_middleware.RateLimitMiddleware",
    "apps.rhinokhata.domain.request_logging_middleware.RequestLoggingMiddleware",
]
ROOT_URLCONF = "rhinokhata_backend.urls"
TEMPLATES: list[dict] = []
WSGI_APPLICATION = "rhinokhata_backend.wsgi.application"
ASGI_APPLICATION = "rhinokhata_backend.asgi.application"

# ── Database Configuration ────────────────────────────────────────────────
# Django ORM is no longer used for application data — all data lives in MongoDB
# via the native PyMongo driver. This SQLite database handles Django's internal
# tables (migrations, content types) that are required by the framework.
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}

USE_TZ = True
TIME_ZONE = "UTC"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
APPEND_SLASH = False

SESSION_TTL_MINUTES = int(os.environ.get("RHINOKHATA_SESSION_TTL_MINUTES", "60"))
REFRESH_TTL_DAYS = int(os.environ.get("RHINOKHATA_REFRESH_TTL_DAYS", "30"))
PASSWORD_RESET_TTL_MINUTES = int(os.environ.get("RHINOKHATA_PASSWORD_RESET_TTL_MINUTES", "15"))
# SECURITY FIX: Default to FALSE - never expose reset tokens in API responses
EXPOSE_RESET_TOKEN = os.environ.get("RHINOKHATA_EXPOSE_RESET_TOKEN", "0") == "1"
PLATFORM_SETUP_TOKEN = os.environ.get("RHINOKHATA_PLATFORM_SETUP_TOKEN", "")
# ── CORS (Django middleware level — also enforced per-request in api.py) ──
# Comma-separated list of allowed origins for browser requests.
# Do NOT use "*" in production — the app will block it.
RHINOKHATA_CORS_ORIGINS = {
    origin.strip()
    for origin in os.environ.get(
        "RHINOKHATA_CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://localhost:3002,http://localhost:3003,http://127.0.0.1:3002",
    ).split(",")
    if origin.strip()
}

# CORS enforcement: if not DEBUG and we receive a wildcard in env, reject it
# so nobody accidentally deploys with '*' CORS.
if not DEBUG:
    if "*" in RHINOKHATA_CORS_ORIGINS:
        raise RuntimeError(
            "RHINOKHATA_CORS_ORIGINS contains '*' which is not allowed in production. "
            "Provide a specific list of allowed origins."
        )

# ── Alias for compatibility with api.py ──────────────────────────────────────
CORS_ORIGINS = RHINOKHATA_CORS_ORIGINS

# ── Rate Limiting Configuration ─────────────────────────────────────────────
RATE_LIMIT_AUTH_MAX_ATTEMPTS = int(os.environ.get("RHINOKHATA_RATE_LIMIT_AUTH_MAX", "10"))
RATE_LIMIT_AUTH_WINDOW_SECONDS = int(os.environ.get("RHINOKHATA_RATE_LIMIT_AUTH_WINDOW", "60"))
RATE_LIMIT_PASSWORD_RESET_MAX = int(os.environ.get("RHINOKHATA_RATE_LIMIT_PWRESET_MAX", "3"))
RATE_LIMIT_PASSWORD_RESET_WINDOW = int(os.environ.get("RHINOKHATA_RATE_LIMIT_PWRESET_WINDOW", "3600"))
RATE_LIMIT_GENERAL_MAX = int(os.environ.get("RHINOKHATA_RATE_LIMIT_GENERAL_MAX", "120"))
RATE_LIMIT_GENERAL_WINDOW = int(os.environ.get("RHINOKHATA_RATE_LIMIT_GENERAL_WINDOW", "60"))

# ── Structured Logging Configuration ───────────────────────────────────────
import logging

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "verbose": {
            "format": "{levelname} {asctime} {module} {process:d} {thread:d} {message}",
            "style": "{",
        },
        "simple": {
            "format": "{levelname} {asctime} {module} {message}",
            "style": "{",
        },
        "json": {
            "format": '{"level": "%(levelname)s", "time": "%(asctime)s", "module": "%(module)s", "message": "%(message)s"}',
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "json" if LOG_FORMAT == "json" else "simple",
            "stream": "ext://sys.stdout",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": LOG_LEVEL,
    },
    "loggers": {
        "django": {
            "handlers": ["console"],
            "level": "WARNING",
            "propagate": False,
        },
        "apps.rhinokhata": {
            "handlers": ["console"],
            "level": LOG_LEVEL,
            "propagate": False,
        },
    },
}

# ── Sentry Error Tracking ──────────────────────────────────────────────────
if SENTRY_DSN and not DEBUG:
    try:
        import sentry_sdk
        sentry_sdk.init(
            dsn=SENTRY_DSN,
            environment=ENVIRONMENT,
            traces_sample_rate=0.2,
            send_default_pii=False,
        )
        logger = logging.getLogger(__name__)
        logger.info("Sentry error tracking initialized")
    except Exception:
        pass

CSP_DEFAULT_SRC = os.environ.get("RHINOKHATA_CSP_DEFAULT_SRC", "'self' https: http: data:")

GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.environ.get("GOOGLE_CLIENT_SECRET", "")
GOOGLE_OAUTH_REDIRECT_URI = os.environ.get("GOOGLE_OAUTH_REDIRECT_URI", "")
FRONTEND_URL = os.environ.get("RHINOKHATA_FRONTEND_URL", "http://localhost:3000")


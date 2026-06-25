#!/bin/bash
set -e

# Ensure Playwright Chromium is installed at runtime
# (downloaded during build was too slow and caused Coolify deployment timeouts)
if ! ls "$PLAYWRIGHT_BROWSERS_PATH"/chromium-* >/dev/null 2>&1; then
    echo "entrypoint: Installing Playwright Chromium browser..."
    python -m playwright install chromium 2>&1
    chmod -R a+rX "$PLAYWRIGHT_BROWSERS_PATH" 2>/dev/null || true
    echo "entrypoint: Chromium installation complete."
fi

exec "$@"

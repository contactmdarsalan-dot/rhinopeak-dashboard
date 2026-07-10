#!/bin/bash
set -e

# Ensure Playwright Chromium is installed at runtime.
# The download (175 MiB) runs in background so gunicorn starts immediately
# and the healthcheck passes. The browser will be ready for the first PDF job.
if ! ls "$PLAYWRIGHT_BROWSERS_PATH"/chromium-* >/dev/null 2>&1; then
    echo "entrypoint: Installing Playwright Chromium browser in background..."
    (python -m playwright install chromium 2>&1 && \
     chmod -R a+rX "$PLAYWRIGHT_BROWSERS_PATH" 2>/dev/null; \
     echo "entrypoint: Chromium installation complete.") &
fi

exec "$@"

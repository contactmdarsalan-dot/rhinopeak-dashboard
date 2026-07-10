'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { refreshAccessToken } from '@/lib/api';

const BUFFER_MS = 5 * 60 * 1000; // Refresh 5 min before expiry
const VISIBILITY_BUFFER_MS = 10 * 60 * 1000; // More aggressive on return from idle
const MIN_BACKOFF_MS = 30 * 1000; // At least 30s between retries

// Module-level ref count so the hook is idempotent when mounted by
// multiple components (e.g. ProactiveTokenRefresh in layout + useAuthSession).
// Only the first mount runs the timer/visibility lifecycle; the last unmount
// cleans up.
let _hookInstanceCount = 0;

/**
 * React hook that silently refreshes the access token before it expires.
 * - Schedules a setTimeout at (expiry - 5 min)
 * - On page visibility change, refreshes if within 10 min of expiry
 * - Stops retrying after a failed refresh (recovery via visibility or API calls)
 * - Cleans up timers and listeners on unmount or when session is cleared
 *
 * The hook is idempotent: mounting it in multiple components simultaneously
 * only runs one lifecycle cycle.
 */
export function useProactiveTokenRefresh(): void {
  const session = useAppStore((s) => s.session);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visibilityHandlerRef = useRef<(() => void) | null>(null);

  // Ref for recursive self-reference inside useCallback (avoids hoisting issue)
  const scheduleRef = useRef<((refreshSucceeded?: boolean) => void) | null>(null);

  const cleanup = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (visibilityHandlerRef.current && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', visibilityHandlerRef.current);
      visibilityHandlerRef.current = null;
    }
  }, []);

  const schedule = useCallback((refreshSucceeded?: boolean) => {
    // Stop retrying if the last refresh failed (visibility change can restart)
    if (refreshSucceeded === false) return;

    // Clear any existing timer
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    // Read the latest session from the store (not closure, avoids stale data)
    const expiresAt = useAppStore.getState().session?.expiresAt;
    if (!expiresAt) return;

    const expiresAtMs = new Date(expiresAt).getTime();
    const remainingMs = expiresAtMs - Date.now();

    // Already within buffer — refresh now
    if (remainingMs <= BUFFER_MS) {
      refreshAccessToken().then((ok) => scheduleRef.current?.(ok));
      return;
    }

    // Schedule refresh at (expiry - buffer), with minimum backoff
    const delayMs = Math.max(remainingMs - BUFFER_MS, MIN_BACKOFF_MS);
    timerRef.current = setTimeout(() => {
      refreshAccessToken().then((ok) => scheduleRef.current?.(ok));
    }, delayMs);
  }, []);

  // Keep ref in sync so recursive timeout/event callbacks always invoke the latest version
  useEffect(() => {
    scheduleRef.current = schedule;
  });

  const handleVisibilityChange = useCallback(() => {
    if (document.visibilityState !== 'visible') return;

    const expiresAt = useAppStore.getState().session?.expiresAt;
    if (!expiresAt) return;

    const remainingMs = new Date(expiresAt).getTime() - Date.now();
    if (remainingMs <= VISIBILITY_BUFFER_MS) {
      refreshAccessToken().then((ok) => scheduleRef.current?.(ok));
    }
  }, []); // stable — scheduleRef.current never needs to be a dependency

  useEffect(() => {
    _hookInstanceCount++;
    const isPrimary = _hookInstanceCount === 1;

    // Non-primary instances don't run the lifecycle — the first instance
    // handles the timer and visibility listener for all.
    if (!isPrimary) {
      return () => {
        _hookInstanceCount--;
      };
    }

    // No session or expired session — clean up
    if (!session?.expiresAt) {
      cleanup();
      _hookInstanceCount--;
      return;
    }

    // Start the proactive refresh cycle
    schedule();

    // Register visibility change listener (user returns from idle)
    visibilityHandlerRef.current = handleVisibilityChange;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      _hookInstanceCount--;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.expiresAt]);
}

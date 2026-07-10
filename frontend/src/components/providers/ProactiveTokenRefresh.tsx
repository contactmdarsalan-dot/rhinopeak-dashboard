'use client';

import { useProactiveTokenRefresh } from '@/lib/hooks/useProactiveTokenRefresh';

/**
 * Mount this component once at the app root to enable automatic,
 * silent token refresh before the access token expires.
 */
export function ProactiveTokenRefresh() {
  useProactiveTokenRefresh();
  return null;
}

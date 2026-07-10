'use client';

import { useAppStore } from '@/lib/store';
import { useProactiveTokenRefresh } from '@/lib/hooks/useProactiveTokenRefresh';
import type { CurrentUser, UserSession } from '@/lib/store/slices/authSlice';

export type { CurrentUser, UserSession };

export interface AuthSession {
  /** Whether the user is currently authenticated */
  isAuthenticated: boolean;
  /** The current authenticated user (empty fields when not authenticated) */
  currentUser: CurrentUser;
  /** The current session tokens, or null when not authenticated */
  session: UserSession | null;
}

/**
 * Hook that combines proactive token refresh with common auth selectors.
 *
 * Call this in any component that needs both automatic token refresh
 * and access to the current user/session state.
 *
 * @example
 * ```tsx
 * const { isAuthenticated, currentUser, session } = useAuthSession();
 * if (!isAuthenticated) return <LoginPage />;
 * ```
 */
export function useAuthSession(): AuthSession {
  // Enable silent proactive token refresh while this hook is mounted
  useProactiveTokenRefresh();

  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);

  return { isAuthenticated, currentUser, session };
}

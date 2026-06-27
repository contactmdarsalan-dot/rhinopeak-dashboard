'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthSession, type AuthSession } from '@/lib/hooks/useAuthSession';

export type { AuthSession } from '@/lib/hooks/useAuthSession';

export interface UseAuthGuardOptions {
  /** Route to redirect unauthenticated users to. Defaults to '/login'. */
  redirectTo?: string;
}

/**
 * Hook that guards a page or component by requiring authentication.
 *
 * Wraps {@link useAuthSession} and redirects to the login page (or a custom
 * path) when the user is not authenticated. Returns the auth session so you
 * can immediately use `currentUser`, `session`, etc.
 *
 * @example
 * ```tsx
 * function ProtectedPage() {
 *   const { currentUser } = useAuthGuard();
 *   return <p>Welcome, {currentUser.name}!</p>;
 * }
 * ```
 *
 * @example
 * ```tsx
 * function AdminPage() {
 *   const { currentUser } = useAuthGuard({ redirectTo: '/admin/login' });
 *   return <p>Admin: {currentUser.email}</p>;
 * }
 * ```
 */
export function useAuthGuard(options: UseAuthGuardOptions = {}): AuthSession {
  const { redirectTo = '/login' } = options;
  const auth = useAuthSession();
  const router = useRouter();

  useEffect(() => {
    if (!auth.isAuthenticated) {
      router.push(redirectTo);
    }
  }, [auth.isAuthenticated, router, redirectTo]);

  return auth;
}

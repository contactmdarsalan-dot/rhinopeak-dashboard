import { StateCreator } from 'zustand';
import {
  logoutFromBackend,
  startProactiveTokenRefresh,
  stopProactiveTokenRefresh,
  type BackendBootstrap,
} from '@/lib/api';
import type { UserRole } from '@/lib/domain';
import { AppState } from '../index';

export interface UserSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

const ownerUser: CurrentUser = {
  id: '',
  name: '',
  email: '',
  role: 'Owner',
};
export interface AuthSlice {
  isAuthenticated: boolean;
  currentUser: CurrentUser;
  session: UserSession | null;
  completeAuth: (user: CurrentUser, session: UserSession, bootstrap: BackendBootstrap, notice?: string) => void;
  logout: () => void;
  deleteAccount: () => void;
}

export const createAuthSlice: StateCreator<AppState, [], [], AuthSlice> = (set, get) => ({
  isAuthenticated: false,
  currentUser: ownerUser,
  session: null,

  completeAuth: (user, session, bootstrap, notice) => {
    get().hydrateFromBackend(bootstrap);
    set({
      isAuthenticated: true,
      currentUser: user,
      session,
      lastNotice: notice ?? null,
      backendStatus: 'online',
      backendMessage: '',
    });
    // Start proactive token refresh to prevent session expiry during idle periods
    startProactiveTokenRefresh();
  },

  logout: () => {
    // Stop proactive token refresh before clearing the session
    stopProactiveTokenRefresh();
    // Fire-and-forget backend request — local cleanup is synchronous
    logoutFromBackend().catch(() => {
      // Backend may be unreachable; local logout is already complete
    });
    set({
      isAuthenticated: false,
      currentUser: ownerUser,
      session: null,
    });
    if (typeof window !== 'undefined') {
      // Clear the persist storage so a subsequent page load doesn't rehydrate stale state
      localStorage.removeItem('rhinopeak-saas-state-v2');
    }
  },

  deleteAccount: () => {
    // Stop proactive token refresh since we're clearing the session
    stopProactiveTokenRefresh();
    set({
      isAuthenticated: false,
      session: null,
      lastNotice: 'Workspace data cleared.',
    });
  },
});

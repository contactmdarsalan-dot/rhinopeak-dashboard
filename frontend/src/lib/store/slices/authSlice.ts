import { StateCreator } from 'zustand';
import {
  logoutFromBackend,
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
  mfaPending: boolean;
  preAuthToken: string | null;
  completeAuth: (user: CurrentUser, session: UserSession, bootstrap: BackendBootstrap, notice?: string) => void;
  logout: () => void;
  deleteAccount: () => void;
  setMfaPending: (pending: boolean) => void;
  setPreAuthToken: (token: string | null) => void;
}

export const createAuthSlice: StateCreator<AppState, [], [], AuthSlice> = (set, get) => ({
  isAuthenticated: false,
  currentUser: ownerUser,
  session: null,
  mfaPending: false,
  preAuthToken: null,

  completeAuth: (user, session, bootstrap, notice) => {
    get().hydrateFromBackend(bootstrap);
    set({
      isAuthenticated: true,
      currentUser: user,
      session,
      mfaPending: false,
      preAuthToken: null,
      lastNotice: notice ?? null,
      backendStatus: 'online',
      backendMessage: '',
    });
  },

  logout: () => {
    logoutFromBackend().catch(() => {});
    set({
      isAuthenticated: false,
      currentUser: ownerUser,
      session: null,
      mfaPending: false,
      preAuthToken: null,
    });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('rhinokhata-saas-state-v2');
    }
  },

  deleteAccount: () => {
    set({
      isAuthenticated: false,
      session: null,
      mfaPending: false,
      preAuthToken: null,
      lastNotice: 'Workspace data cleared.',
    });
  },

  setMfaPending: (pending) => set({ mfaPending: pending }),

  setPreAuthToken: (token) => set({ preAuthToken: token }),
});

import { StateCreator } from 'zustand';
import {
  logoutFromBackend,
  type BackendBootstrap,
} from '@/lib/api';
import type { UserRole } from '@/lib/domain';
import { AppState } from '../index';

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface UserSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

const ownerUser: CurrentUser = {
  id: '',
  name: '',
  email: '',
  role: 'Owner',
};

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString().slice(-6)}`;
}

function nowStamp() {
  return new Date().toLocaleString('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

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
    });
  },

  logout: () => {
    logoutFromBackend();
    set({
      isAuthenticated: false,
      currentUser: ownerUser,
      session: null,
    });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('rhinopeak-store');
    }
  },

  deleteAccount: () => {
    set({
      isAuthenticated: false,
      session: null,
      lastNotice: 'Workspace data cleared.',
    });
  },
});

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi } from '@/api/endpoints';
import { setAuthBridge } from '@/api/http';
import { useCartStore } from '@/stores/cartStore';
import type { AuthResponse, LoginRequest, RegisterRequest, Role, UserResponse } from '@/types/api';

interface AuthState {
  user: UserResponse | null;
  /** Access token lives only in memory (never persisted). */
  accessToken: string | null;
  /** Refresh token is persisted so sessions survive reloads; the server rotates it. */
  refreshToken: string | null;
  /** True once the initial session bootstrap has finished. */
  initialized: boolean;
  setAuth: (auth: AuthResponse) => void;
  clearAuth: () => void;
  setUser: (user: UserResponse) => void;
  login: (body: LoginRequest) => Promise<AuthResponse>;
  register: (body: RegisterRequest) => Promise<AuthResponse>;
  logout: (logoutAll?: boolean) => Promise<void>;
  bootstrap: () => Promise<void>;
}

let bootstrapPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      initialized: false,

      setAuth: (auth) => {
        set({
          user: auth.user,
          accessToken: auth.accessToken,
          refreshToken: auth.refreshToken,
        });
        useCartStore.getState().setGuestToken(null);
      },

      clearAuth: () => {
        set({ user: null, accessToken: null, refreshToken: null });
      },

      setUser: (user) => set({ user }),

      login: async (body) => {
        const auth = await authApi.login(body);
        get().setAuth(auth);
        return auth;
      },

      register: async (body) => {
        const auth = await authApi.register(body);
        get().setAuth(auth);
        return auth;
      },

      logout: async (logoutAll = false) => {
        const refreshToken = get().refreshToken;
        try {
          if (refreshToken) {
            await authApi.logout(refreshToken, logoutAll);
          }
        } catch {
          // The local session is cleared regardless of the server response.
        }
        get().clearAuth();
        useCartStore.getState().setGuestToken(null);
      },

      bootstrap: async () => {
        if (get().initialized) return;
        if (bootstrapPromise) return bootstrapPromise;
        bootstrapPromise = (async () => {
          const { refreshToken } = get();
          if (!refreshToken) {
            set({ initialized: true });
            return;
          }
          try {
            const auth = await authApi.refresh(refreshToken);
            set({
              user: auth.user,
              accessToken: auth.accessToken,
              refreshToken: auth.refreshToken,
            });
          } catch {
            set({ user: null, accessToken: null, refreshToken: null });
          } finally {
            set({ initialized: true });
            bootstrapPromise = null;
          }
        })();
        return bootstrapPromise;
      },
    }),
    {
      name: 'shopsphere-auth',
      partialize: (state) => ({ refreshToken: state.refreshToken }),
    },
  ),
);

// The HTTP layer reads tokens through this bridge (avoids a circular import).
setAuthBridge({
  getAccessToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  getGuestToken: () => useCartStore.getState().guestToken,
  onRefreshed: (auth: AuthResponse) => {
    useAuthStore.setState({
      user: auth.user,
      accessToken: auth.accessToken,
      refreshToken: auth.refreshToken,
    });
  },
  onAuthFailure: () => useAuthStore.getState().clearAuth(),
});

// ---- Selectors / helpers ----------------------------------------------------

export function hasRole(user: UserResponse | null, ...roles: Role[]): boolean {
  if (!user) return false;
  return roles.some((role) => user.roles.includes(role));
}

export const isStaff = (user: UserResponse | null) => hasRole(user, 'ADMIN', 'MANAGER');
export const isAdmin = (user: UserResponse | null) => hasRole(user, 'ADMIN');
export const isDeliveryPartner = (user: UserResponse | null) => hasRole(user, 'DELIVERY_PARTNER');

/** Only one staff workspace is shown at a time: ADMIN/MANAGER → admin, else DELIVERY_PARTNER → delivery. */
export function homeRouteFor(user: UserResponse | null): string {
  if (!user) return '/';
  if (isStaff(user)) return '/admin';
  if (isDeliveryPartner(user)) return '/delivery';
  return '/';
}

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import type { LoginRequest, RegisterRequest } from '@/types/api';

/**
 * Session helpers that keep the query cache consistent with authentication state.
 * Signing in/out switches cart/wishlist/notification query keys, so data is re-fetched for the new identity.
 */
export function useSession() {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const login = async (values: LoginRequest) => {
    const auth = await useAuthStore.getState().login(values);
    await queryClient.invalidateQueries();
    return auth;
  };

  const register = async (values: RegisterRequest) => {
    const auth = await useAuthStore.getState().register(values);
    await queryClient.invalidateQueries();
    return auth;
  };

  const logout = async () => {
    await useAuthStore.getState().logout(false);
    queryClient.clear();
    navigate('/');
  };

  const logoutAll = async () => {
    await useAuthStore.getState().logout(true);
    queryClient.clear();
    navigate('/login');
  };

  return {
    user,
    initialized,
    isAuthenticated: user != null,
    login,
    register,
    logout,
    logoutAll,
  };
}

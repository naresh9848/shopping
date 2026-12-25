import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cartApi,
  catalogApi,
  notificationApi,
  wishlistApi,
} from '@/api/endpoints';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import type {
  AddToCartRequest,
  CartResponse,
  StoreSettingsResponse,
} from '@/types/api';

export const DEFAULT_STORE_SETTINGS: StoreSettingsResponse = {
  storeName: 'VV Boutique',
  storeTagline: 'Curated style, delivered with love.',
  announcement: null,
  supportEmail: 'support@vvboutique.local',
  supportPhone: '+91 90000 00000',
  storeAddress: 'VV Boutique Retail Pvt. Ltd., 42 MG Road, Bengaluru, Karnataka 560001, India',
  returnWindowDays: 7,
};

export function useStoreSettings(): StoreSettingsResponse {
  const query = useQuery({
    queryKey: ['store-settings'],
    queryFn: catalogApi.storeSettings,
    staleTime: 5 * 60_000,
  });
  return query.data ?? DEFAULT_STORE_SETTINGS;
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: catalogApi.categories,
    staleTime: 5 * 60_000,
  });
}

// ---- Cart -------------------------------------------------------------------

function cartKey(): [string, string] {
  return ['cart', useAuthStore.getState().user ? 'user' : 'guest'];
}

export function useCart() {
  const authed = useAuthStore((s) => !!s.user);
  return useQuery({
    queryKey: ['cart', authed ? 'user' : 'guest'],
    queryFn: async () => {
      const cart = await cartApi.get();
      if (!useAuthStore.getState().user && cart.guestToken) {
        useCartStore.getState().setGuestToken(cart.guestToken);
      }
      return cart;
    },
    staleTime: 10_000,
  });
}

function storeCart(queryClient: ReturnType<typeof useQueryClient>, cart: CartResponse) {
  if (!useAuthStore.getState().user && cart.guestToken) {
    useCartStore.getState().setGuestToken(cart.guestToken);
  }
  queryClient.setQueryData(cartKey(), cart);
}

export function useAddToCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: AddToCartRequest) => cartApi.add(body),
    onSuccess: (cart) => storeCart(queryClient, cart),
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { itemId: number; quantity: number }) =>
      cartApi.update(vars.itemId, vars.quantity),
    onSuccess: (cart) => storeCart(queryClient, cart),
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: number) => cartApi.remove(itemId),
    onSuccess: (cart) => storeCart(queryClient, cart),
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cartApi.clear(),
    onSuccess: (cart) => storeCart(queryClient, cart),
  });
}

// ---- Wishlist ---------------------------------------------------------------

export function useWishlist() {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  return useQuery({
    queryKey: ['wishlist', userId],
    queryFn: wishlistApi.get,
    enabled: userId != null,
    staleTime: 15_000,
  });
}

export function useAddToWishlist() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  return useMutation({
    mutationFn: (productId: number) => wishlistApi.add(productId),
    onSuccess: (data) => queryClient.setQueryData(['wishlist', userId], data),
  });
}

export function useRemoveFromWishlist() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  return useMutation({
    mutationFn: (productId: number) => wishlistApi.remove(productId),
    onSuccess: (data) => queryClient.setQueryData(['wishlist', userId], data),
  });
}

// ---- Notifications ----------------------------------------------------------

export function useUnreadCount() {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  return useQuery({
    queryKey: ['notifications-unread', userId],
    queryFn: notificationApi.unreadCount,
    enabled: userId != null,
    refetchInterval: 60_000,
  });
}

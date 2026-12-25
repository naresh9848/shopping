import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface CartState {
  /** Server-issued guest cart token, stored locally until the guest logs in. */
  guestToken: string | null;
  setGuestToken: (token: string | null) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      guestToken: null,
      setGuestToken: (guestToken) => set({ guestToken }),
    }),
    {
      name: 'shopsphere-guest-cart',
      partialize: (state) => ({ guestToken: state.guestToken }),
    },
  ),
);

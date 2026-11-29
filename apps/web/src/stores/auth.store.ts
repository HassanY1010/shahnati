'use client';

import type { AuthenticatedUserProfile } from '@shahnati/shared';
import { create } from 'zustand';

interface AuthState {
  accessToken: string | null;
  csrfToken: string | null;
  user: AuthenticatedUserProfile | null;
  activeMerchantId: string | null;
  initialized: boolean;
  setSession: (payload: {
    accessToken: string;
    user: AuthenticatedUserProfile;
    csrfToken?: string;
  }) => void;
  setActiveMerchantId: (merchantId: string) => void;
  clearSession: () => void;
  markInitialized: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  csrfToken: null,
  user: null,
  activeMerchantId: null,
  initialized: false,
  setSession: ({ accessToken, user, csrfToken }) =>
    set((state) => ({
      accessToken,
      user,
      csrfToken: csrfToken ?? state.csrfToken,
      activeMerchantId:
        state.activeMerchantId &&
        user.memberships.some((m) => m.merchantId === state.activeMerchantId)
          ? state.activeMerchantId
          : (user.memberships[0]?.merchantId ?? null),
      initialized: true,
    })),
  setActiveMerchantId: (merchantId) => set({ activeMerchantId: merchantId }),
  clearSession: () =>
    set({
      accessToken: null,
      csrfToken: null,
      user: null,
      activeMerchantId: null,
      initialized: true,
    }),
  markInitialized: () => set({ initialized: true }),
}));

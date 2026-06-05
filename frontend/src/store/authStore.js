import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      rememberMe: false,
      isAuthenticated: false,

      setSession: ({ user, accessToken, refreshToken, rememberMe }) =>
        set({
          user,
          accessToken,
          refreshToken: refreshToken || null,
          rememberMe: !!rememberMe,
          isAuthenticated: true,
        }),

      logout: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        }),

      updateUser: (partial) => {
        const user = get().user
        if (user) set({ user: { ...user, ...partial } })
      },
    }),
    {
      name: 'medisense-auth',
      partialize: (s) => ({
        user: s.user,
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
        rememberMe: s.rememberMe,
        isAuthenticated: s.isAuthenticated,
      }),
    }
  )
)

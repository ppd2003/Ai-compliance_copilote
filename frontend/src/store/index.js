import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useStore = create(
  persist(
    (set, get) => ({
      // ── Auth ──────────────────────────────────────────────
      user: null,
      accessToken: null,
      refreshToken: null,

      setAuth: (user, accessToken, refreshToken) =>
        set({ user, accessToken, refreshToken }),

      updateUser: (updates) =>
        set(state => ({ user: { ...state.user, ...updates } })),

      clearAuth: () =>
        set({ user: null, accessToken: null, refreshToken: null }),

      // ── Theme ─────────────────────────────────────────────
      theme: 'dark',

      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark'
        set({ theme: next })
        document.documentElement.setAttribute('data-theme', next)
      },

      initTheme: () => {
        const theme = get().theme || 'dark'
        document.documentElement.setAttribute('data-theme', theme)
      },

      // ── Settings ──────────────────────────────────────────
      settings: {
        fullyCompliantThreshold: 0.85,
        partialThreshold: 0.65,
        defaultFramework: 'General',
        emailNotifications: false,
        autoHumanReview: true,
      },

      updateSettings: (updates) =>
        set(state => ({ settings: { ...state.settings, ...updates } })),

      // ── Notifications (in-app) ────────────────────────────
      notifications: [],

      addNotification: (msg, type = 'info') =>
        set(state => ({
          notifications: [
            { id: Date.now(), msg, type, read: false, at: new Date().toISOString() },
            ...state.notifications,
          ].slice(0, 20), // keep max 20
        })),

      markAllRead: () =>
        set(state => ({
          notifications: state.notifications.map(n => ({ ...n, read: true })),
        })),

      clearNotifications: () => set({ notifications: [] }),
    }),
    {
      name: 'compliance-copilot',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        theme: state.theme,
        settings: state.settings,
        notifications: state.notifications,
      }),
    }
  )
)

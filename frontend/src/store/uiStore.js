import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useUiStore = create(
  persist(
    (set) => ({
      darkMode: false,
      sidebarCollapsed: false,
      fontSize: 'medium',
      highContrast: false,
      language: 'en',
      assistantOpen: false,
      notifications: [],

      toggleDarkMode: () =>
        set((s) => {
          const next = !s.darkMode
          document.documentElement.classList.toggle('dark', next)
          return { darkMode: next }
        }),

      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      setFontSize: (fontSize) => {
        document.body.classList.remove('font-small', 'font-medium', 'font-large')
        document.body.classList.add(`font-${fontSize}`)
        set({ fontSize })
      },
      setHighContrast: (highContrast) => {
        document.body.classList.toggle('high-contrast', highContrast)
        set({ highContrast })
      },
      setLanguage: (language) => set({ language }),
      setAssistantOpen: (assistantOpen) => set({ assistantOpen }),
      addNotification: (n) =>
        set((s) => ({
          notifications: [{ id: Date.now(), ...n, read: false }, ...s.notifications].slice(0, 50),
        })),
      markAllRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        })),
    }),
    { name: 'medisense-ui', partialize: (s) => ({ darkMode: s.darkMode, fontSize: s.fontSize, highContrast: s.highContrast, language: s.language, sidebarCollapsed: s.sidebarCollapsed }) }
  )
)

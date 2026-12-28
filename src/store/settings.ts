import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Category } from '../content/schema'
import type { SessionMode } from '../engine/types'
import { localSafeStorage } from './safeStorage'

export interface LastSetup {
  subjectId: string
  chapterSlugs: string[]
  mode: SessionMode
  categoryMode: 'mix' | 'choose'
  categories: Category[]
  count: number | 'all'
}

interface SettingsState {
  soundOn: boolean
  autoRead: boolean
  speechRate: number
  lastSetup?: LastSetup
  setSound: (soundOn: boolean) => void
  setLastSetup: (lastSetup: LastSetup) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      soundOn: true,
      autoRead: false,
      speechRate: 0.9,
      setSound: (soundOn) => set({ soundOn }),
      setLastSetup: (lastSetup) => set({ lastSetup }),
    }),
    {
      name: 'onter-tap:settings',
      storage: createJSONStorage(() => localSafeStorage),
      version: 1,
      migrate: (persisted) => persisted as SettingsState,
    },
  ),
)

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'onter-tap:settings') {
      void useSettingsStore.persist.rehydrate()
    }
  })
}

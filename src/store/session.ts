import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Answer, Session } from '../engine/types'
import { sessionSafeStorage } from './safeStorage'
import { copy } from '../copy/en'
import { getAllChapters } from '../content/loader'
import { playableContentHash } from '../lib/hash'

interface SessionStoreState {
  session?: Session
  discardMessage?: string
  start: (session: Session) => void
  answer: (answer: Answer) => void
  next: () => void
  skip: (answer: Answer) => void
  clear: () => void
  clearDiscardMessage: () => void
}

export const useSessionStore = create<SessionStoreState>()(
  persist(
    (set) => ({
      discardMessage: undefined,
      start: (session) => set({ session, discardMessage: undefined }),
      answer: (answer) =>
        set((state) => {
          if (!state.session) return state
          return {
            session: {
              ...state.session,
              answers: [
                ...state.session.answers.filter((entry) => entry.globalId !== answer.globalId),
                answer,
              ],
            },
          }
        }),
      next: () =>
        set((state) => {
          if (!state.session) return state
          return {
            session: {
              ...state.session,
              index: state.session.index + 1,
            },
          }
        }),
      skip: (answer) =>
        set((state) => {
          if (!state.session) return state
          return {
            session: {
              ...state.session,
              answers: [
                ...state.session.answers.filter((entry) => entry.globalId !== answer.globalId),
                answer,
              ],
            },
          }
        }),
      clear: () => set({ session: undefined }),
      clearDiscardMessage: () => set({ discardMessage: undefined }),
    }),
    {
      name: 'onter-tap:session',
      storage: createJSONStorage(() => sessionSafeStorage),
      version: 1,
      migrate: (persisted) => persisted as SessionStoreState,
      onRehydrateStorage: () => (state) => {
        if (!state?.session) return
        const age = Date.now() - state.session.startedAt
        const twelveHours = 12 * 60 * 60 * 1000
        const currentHash = playableContentHash(
          getAllChapters(),
          import.meta.env.DEV,
        )
        if (age > twelveHours || state.session.contentHash !== currentHash) {
          state.session = undefined
          state.discardMessage = copy.sessionExpired
        }
      },
    },
  ),
)

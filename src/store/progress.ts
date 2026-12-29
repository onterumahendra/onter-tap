import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Answer, ProgressItem } from '../engine/types'
import { applyResult } from '../engine/repeat'
import { localDayKey } from '../lib/date'
import { localSafeStorage } from './safeStorage'

export interface DayProgress {
  sessions: number
  answered: number
  firstTry: number
  ms: number
}

export interface Flag {
  at: number
  reason: string
  reported: boolean
}

export interface ProgressState {
  items: Record<string, ProgressItem>
  totalStars: number
  days: Record<string, DayProgress>
  flags: Record<string, Flag>
  lastResult?: { answers: Answer[]; completedAt: number }
  recordAnswer: (answer: Answer, now: number) => void
  recordCard: (globalId: string, firstTry: boolean, now: number) => void
  completeSession: (answers: Answer[], ms: number, now: number) => void
  completeLearnSession: (ms: number, now: number) => void
  flag: (globalId: string, reason: string, now: number) => void
  unflag: (globalId: string) => void
  markReported: (globalId: string) => void
  reset: () => void
}

function capDays(days: Record<string, DayProgress>): Record<string, DayProgress> {
  return Object.fromEntries(
    Object.entries(days)
      .sort(([left], [right]) => right.localeCompare(left))
      .slice(0, 400),
  )
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      items: {},
      totalStars: 0,
      days: {},
      flags: {},
      recordAnswer: (answer, now) =>
        set((state) => {
          const item = applyResult(state.items[answer.globalId], answer.firstTry, now)
          return {
            items: { ...state.items, [answer.globalId]: item },
          }
        }),
      recordCard: (globalId, firstTry, now) =>
        set((state) => {
          const item = applyResult(state.items[globalId], firstTry, now)
          return { items: { ...state.items, [globalId]: item } }
        }),
      completeSession: (answers, ms, now) =>
        set((state) => {
          const scored = answers.filter((answer) => !answer.skipped)
          const firstTry = scored.filter((answer) => answer.firstTry).length
          const stars = scored.length === 0
            ? 1
            : firstTry / scored.length >= 0.9
              ? 3
              : firstTry / scored.length >= 0.6
                ? 2
                : 1
          const key = localDayKey(new Date(now))
          const day = state.days[key] ?? { sessions: 0, answered: 0, firstTry: 0, ms: 0 }
          const nextDays = {
            ...state.days,
            [key]: {
              sessions: day.sessions + 1,
              answered: day.answered + scored.length,
              firstTry: day.firstTry + firstTry,
              ms: day.ms + ms,
            },
          }
          return {
            totalStars: state.totalStars + stars,
            days: capDays(nextDays),
            lastResult: { answers: [...answers], completedAt: now },
          }
        }),
      completeLearnSession: (ms, now) =>
        set((state) => {
          const key = localDayKey(new Date(now))
          const day = state.days[key] ?? { sessions: 0, answered: 0, firstTry: 0, ms: 0 }
          return {
            days: capDays({
              ...state.days,
              [key]: {
                ...day,
                sessions: day.sessions + 1,
                ms: day.ms + Math.max(0, ms),
              },
            }),
          }
        }),
      flag: (globalId, reason, now) =>
        set((state) => ({
          flags: {
            ...state.flags,
            [globalId]: { at: now, reason, reported: false },
          },
        })),
      unflag: (globalId) =>
        set((state) => {
          const flags = { ...state.flags }
          delete flags[globalId]
          return { flags }
        }),
      markReported: (globalId) =>
        set((state) => ({
          flags: state.flags[globalId]
            ? {
                ...state.flags,
                [globalId]: { ...state.flags[globalId], reported: true },
              }
            : state.flags,
        })),
      reset: () =>
        set({
          items: {},
          totalStars: 0,
          days: {},
          flags: {},
          lastResult: undefined,
        }),
    }),
    {
      name: 'onter-tap:progress',
      storage: createJSONStorage(() => localSafeStorage),
      version: 1,
      migrate: (persisted) => persisted as ProgressState,
    },
  ),
)

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'onter-tap:progress') {
      void useProgressStore.persist.rehydrate()
    }
  })
}

import type { StateStorage } from 'zustand/middleware'

const memory = new Map<string, string>()

export interface SafeStorageStatus {
  isPersistent: boolean
}

export const safeStorageStatus: SafeStorageStatus = { isPersistent: true }

export function createSafeStorage(type: 'localStorage' | 'sessionStorage'): StateStorage {
  return {
    getItem(name: string): string | null {
      try {
        const storage = window[type]
        const value = storage.getItem(name)
        if (value === null) return null
        try {
          JSON.parse(value)
          safeStorageStatus.isPersistent = true
          return value
        } catch {
          storage.removeItem(name)
          memory.delete(name)
          return null
        }
      } catch {
        safeStorageStatus.isPersistent = false
        return memory.get(name) ?? null
      }
    },
    setItem(name: string, value: string): void {
      memory.set(name, value)
      try {
        window[type].setItem(name, value)
        safeStorageStatus.isPersistent = true
      } catch {
        safeStorageStatus.isPersistent = false
      }
    },
    removeItem(name: string): void {
      memory.delete(name)
      try {
        window[type].removeItem(name)
      } catch {
        safeStorageStatus.isPersistent = false
      }
    },
  }
}

export const localSafeStorage = createSafeStorage('localStorage')
export const sessionSafeStorage = createSafeStorage('sessionStorage')

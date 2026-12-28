import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSafeStorage, safeStorageStatus } from './safeStorage'

describe('safeStorage', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('falls back to memory when setItem throws (EC-P01)', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const storage = createSafeStorage('localStorage')
    storage.setItem('key', 'value')
    expect(storage.getItem('key')).toBe('value')
    expect(safeStorageStatus.isPersistent).toBe(false)
    get.mockRestore()
    set.mockRestore()
  })

  it('resets only a corrupt key (EC-P02)', () => {
    localStorage.setItem('good', 'good')
    localStorage.setItem('bad', '{broken')
    const storage = createSafeStorage('localStorage')
    expect(storage.getItem('bad')).toBeNull()
    expect(localStorage.getItem('bad')).toBeNull()
    expect(localStorage.getItem('good')).toBe('good')
  })
})

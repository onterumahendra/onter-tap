import { vi } from 'vitest'

export const pwaMock = {
  needRefresh: false,
  setNeedRefresh: vi.fn(),
  updateServiceWorker: vi.fn(),
}

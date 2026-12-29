import { vi } from 'vitest'

vi.mock('virtual:pwa-register/react', async () => {
  const { pwaMock } = await import('./pwaMock')
  return {
    useRegisterSW: () => ({
      needRefresh: [pwaMock.needRefresh, pwaMock.setNeedRefresh],
      updateServiceWorker: pwaMock.updateServiceWorker,
    }),
  }
})

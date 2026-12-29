import { useLocation } from 'react-router'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { copy } from '../../copy/en'
import { Button } from './Button'

const updateRoutes = new Set(['/', '/s', '/progress', '/about'])

export function UpdateBanner() {
  const { pathname } = useLocation()
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()
  const route = pathname.split('/').filter(Boolean)[0]
  const allowed = pathname === '/' || (route && updateRoutes.has(`/${route}`))

  if (!needRefresh || !allowed) return null

  return (
    <aside
      role="status"
      aria-live="polite"
      className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-300 bg-indigo-50 p-3"
    >
      <p className="font-bold">{copy.updateReady}</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void updateServiceWorker(true)}>{copy.update}</Button>
        <Button variant="secondary" onClick={() => setNeedRefresh(false)}>
          {copy.later}
        </Button>
      </div>
    </aside>
  )
}

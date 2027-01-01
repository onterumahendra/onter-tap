import type { ReactNode } from 'react'

export function InlineNotice({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="rounded-2xl border border-warning-300 bg-warning-50 px-4 py-3 text-warning-950">
      {children}
    </div>
  )
}

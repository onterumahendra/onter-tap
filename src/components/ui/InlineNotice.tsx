import type { ReactNode } from 'react'

export function InlineNotice({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950">
      {children}
    </div>
  )
}

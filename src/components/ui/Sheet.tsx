import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './Button'
import { copy } from '../../copy/en'

interface SheetProps {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
  cancelLabel?: string
}

export function Sheet({ title, open, onClose, children, cancelLabel = copy.cancel }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const focusable = panel?.querySelectorAll<HTMLElement>('button, [href]')
    focusable?.[0]?.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab' || !panel) return
      const elements = Array.from(panel.querySelectorAll<HTMLElement>('button, [href]'))
      if (elements.length === 0) return
      const first = elements[0]
      const last = elements.at(-1)
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-overlay p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-xl rounded-3xl bg-white p-5 shadow-xl"
      >
        <h2 className="mb-4 text-2xl font-bold">{title}</h2>
        {children}
        <div className="mt-4">
          <Button variant="secondary" onClick={onClose}>{cancelLabel}</Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

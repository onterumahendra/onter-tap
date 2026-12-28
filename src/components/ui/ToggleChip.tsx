import clsx from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ToggleChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  pressed: boolean
  children: ReactNode
}

export function ToggleChip({ pressed, children, className, ...props }: ToggleChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={clsx(
        'min-h-14 min-w-14 rounded-2xl border-2 px-3 py-2 font-bold',
        'touch-manipulation select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300',
        pressed
          ? 'border-indigo-600 bg-indigo-100 text-indigo-900'
          : 'border-slate-300 bg-white text-slate-900',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

import clsx from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type AnswerOptionStatus = 'idle' | 'correct' | 'reveal'

interface AnswerOptionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  status?: AnswerOptionStatus
}

const statusClasses: Record<AnswerOptionStatus, string> = {
  idle: 'border-neutral-300 bg-white text-ink',
  correct: 'border-success-700 bg-success-100 text-success-800 disabled:opacity-100',
  reveal: 'border-warning-500 bg-warning-100 text-warning-950 disabled:opacity-100',
}

export function AnswerOption({
  children,
  className,
  status = 'idle',
  ...props
}: AnswerOptionProps) {
  return (
    <button
      type="button"
      className={clsx(
        'min-h-14 min-w-14 rounded-2xl border-2 px-4 font-bold touch-manipulation select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300 disabled:cursor-not-allowed disabled:opacity-50',
        statusClasses[status],
        className,
      )}
      {...props}
    >
      {children}
      {status === 'correct' && <span aria-hidden="true"> ✓</span>}
    </button>
  )
}

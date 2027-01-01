import clsx from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type SubjectId = 'computers' | 'english-lit' | 'social-studies'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'subject' | 'ghost'
  subjectId?: SubjectId
  children: ReactNode
}

const subjectClasses: Record<SubjectId, string> = {
  computers: 'bg-info-700 text-white border-info-800',
  'english-lit': 'bg-warning-400 text-ink border-warning-700',
  'social-studies': 'bg-success-700 text-white border-success-800',
}

export function Button({
  variant = 'primary',
  subjectId,
  className,
  children,
  ...props
}: ButtonProps) {
  const variantClass = {
    primary: 'bg-brand-600 text-white border-brand-700',
    secondary: 'bg-white text-ink border-neutral-300',
    subject: subjectId ? subjectClasses[subjectId] : 'bg-neutral-100 text-ink border-neutral-300',
    ghost: 'bg-transparent text-brand-700 border-transparent',
  }[variant]
  return (
    <button
      type="button"
      className={clsx(
        'min-h-14 min-w-14 rounded-2xl border-2 px-4 py-3 font-bold',
        'touch-manipulation select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300',
        'disabled:cursor-not-allowed disabled:opacity-50',
        variantClass,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

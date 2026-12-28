import clsx from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type SubjectId = 'computers' | 'english-lit' | 'social-studies'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'subject' | 'ghost'
  subjectId?: SubjectId
  children: ReactNode
}

const subjectClasses: Record<SubjectId, string> = {
  computers: 'bg-sky-500 text-white border-sky-700',
  'english-lit': 'bg-amber-400 text-slate-950 border-amber-700',
  'social-studies': 'bg-emerald-500 text-white border-emerald-700',
}

export function Button({
  variant = 'primary',
  subjectId,
  className,
  children,
  ...props
}: ButtonProps) {
  const variantClass = {
    primary: 'bg-indigo-600 text-white border-indigo-700',
    secondary: 'bg-white text-slate-900 border-slate-300',
    subject: subjectId ? subjectClasses[subjectId] : 'bg-slate-100 text-slate-900 border-slate-300',
    ghost: 'bg-transparent text-indigo-700 border-transparent',
  }[variant]
  return (
    <button
      type="button"
      className={clsx(
        'min-h-14 min-w-14 rounded-2xl border-2 px-4 py-3 font-bold',
        'touch-manipulation select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300',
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

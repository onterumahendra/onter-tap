import clsx from 'clsx'
import { Link } from 'react-router'
import { copy } from '../../copy/en'
import { Emoji } from './Emoji'

export function HomeLink({ compactOnMobile = false }: { compactOnMobile?: boolean }) {
  return (
    <Link
      aria-label={compactOnMobile ? copy.home : undefined}
      className={clsx(
        'inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-2xl border-2 border-brand-700 bg-white py-3 font-bold text-brand-700 touch-manipulation select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300',
        compactOnMobile ? 'w-14 px-0 sm:w-auto sm:px-4' : 'min-w-14 px-4',
      )}
      to="/"
    >
      <Emoji emoji="🏠" label="" decorative className="h-5 w-5" />
      <span className={compactOnMobile ? 'hidden sm:inline' : undefined}>
        {copy.home}
      </span>
    </Link>
  )
}

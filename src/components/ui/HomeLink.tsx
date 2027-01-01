import { Link } from 'react-router'
import { copy } from '../../copy/en'
import { Emoji } from './Emoji'

export function HomeLink() {
  return (
    <Link
      className="inline-flex min-h-14 min-w-14 items-center justify-center gap-2 rounded-2xl border-2 border-brand-700 bg-white px-4 py-3 font-bold text-brand-700 touch-manipulation select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
      to="/"
    >
      <Emoji emoji="🏠" label="" decorative className="h-5 w-5" />
      {copy.home}
    </Link>
  )
}

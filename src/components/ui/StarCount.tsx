import { Emoji } from './Emoji'
import { copy } from '../../copy/en'

export function StarCount({ count }: { count: number }) {
  return (
    <span className="inline-flex min-h-14 items-center gap-2 rounded-2xl px-3 font-bold" aria-label={copy.starsLabel(count)}>
      <Emoji emoji="⭐" label={copy.star} decorative className="h-6 w-6" />
      {count}
    </span>
  )
}

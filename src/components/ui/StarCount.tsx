import { Emoji } from './Emoji'

export function StarCount({ count }: { count: number }) {
  return (
    <span className="inline-flex min-h-14 items-center gap-2 rounded-2xl px-3 font-bold" aria-label={`${count} stars`}>
      <Emoji emoji="⭐" label="Star" decorative className="h-6 w-6" />
      {count}
    </span>
  )
}

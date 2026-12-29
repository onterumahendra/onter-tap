import { useState } from 'react'
import { emojiSrc, emojiToOpenMojiCandidates } from '../../lib/emoji'

interface EmojiProps {
  emoji: string
  label: string
  decorative?: boolean
  className?: string
}

export function Emoji({ emoji, label, decorative = false, className = '' }: EmojiProps) {
  const [candidateIndex, setCandidateIndex] = useState(0)
  const [nativeFallback, setNativeFallback] = useState(false)
  const candidates = emojiToOpenMojiCandidates(emoji)
  if (nativeFallback) {
    return decorative
      ? <span aria-hidden="true" className={className}>{emoji}</span>
      : <span role="img" aria-label={label} className={className}>{emoji}</span>
  }
  const src = candidateIndex < candidates.length
    ? `${import.meta.env.BASE_URL}openmoji/${candidates[candidateIndex]}.svg`
    : emojiSrc(emoji)
  return (
    <img
      src={src}
      alt={decorative ? '' : label}
      className={className}
      onError={() => {
        if (candidateIndex + 1 < candidates.length) setCandidateIndex(candidateIndex + 1)
        else setNativeFallback(true)
      }}
    />
  )
}

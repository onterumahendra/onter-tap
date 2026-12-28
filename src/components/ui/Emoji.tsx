import { useState } from 'react'
import { emojiSrc, emojiToOpenMojiCandidates } from '../../lib/emoji'

interface EmojiProps {
  emoji: string
  label: string
  className?: string
}

export function Emoji({ emoji, label, className = '' }: EmojiProps) {
  const [candidateIndex, setCandidateIndex] = useState(0)
  const [nativeFallback, setNativeFallback] = useState(false)
  const candidates = emojiToOpenMojiCandidates(emoji)
  if (nativeFallback) return <span role="img" aria-label={label} className={className}>{emoji}</span>
  const src = candidateIndex < candidates.length
    ? `${import.meta.env.BASE_URL}openmoji/${candidates[candidateIndex]}.svg`
    : emojiSrc(emoji)
  return (
    <img
      src={src}
      alt={label}
      className={className}
      onError={() => {
        if (candidateIndex + 1 < candidates.length) setCandidateIndex(candidateIndex + 1)
        else setNativeFallback(true)
      }}
    />
  )
}

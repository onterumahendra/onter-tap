export function emojiToOpenMojiFile(emoji: string): string {
  return Array.from(emoji, (character) =>
    character.codePointAt(0)?.toString(16).toUpperCase(),
  )
    .filter((codePoint): codePoint is string => codePoint !== undefined)
    .join('-')
}

export function emojiToOpenMojiCandidates(emoji: string): string[] {
  const exact = emojiToOpenMojiFile(emoji)
  const withoutVariationSelector = exact
    .split('-')
    .filter((codePoint) => codePoint !== 'FE0F')
    .join('-')
  return exact === withoutVariationSelector
    ? [exact]
    : [exact, withoutVariationSelector]
}

export function emojiSrc(emoji: string): string {
  return `${import.meta.env.BASE_URL}openmoji/${emojiToOpenMojiFile(emoji)}.svg`
}

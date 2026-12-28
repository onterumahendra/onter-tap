export const LIMITS = {
  prompt: { words: 12, characters: 72 },
  sentence: { words: 12, characters: 72 },
  quote: { words: 12, characters: 72 },
  explain: { words: 12, characters: 72 },
  optionText: { words: 3, characters: 18 },
  pictureLabel: { words: 3, characters: 18 },
  pairSide: { words: 3, characters: 18 },
  speakerName: { words: 3, characters: 18 },
  alsoAccept: { words: 3, characters: 18 },
  sortItemText: { words: 5, characters: 32 },
  basketLabel: { words: 2, characters: 12 },
  instruction: { words: 5, characters: 28 },
  flashcardFront: { words: 6, characters: 40 },
  flashcardBack: { words: 8, characters: 60 },
  chapterTitle: { words: 4, characters: 28 },
  wordBankWord: { words: 3, characters: 18 },
  wordBankOpposite: { words: 3, characters: 18 },
  wordBankMeaning: { words: 6, characters: 40 },
} as const

export type LimitKey = keyof typeof LIMITS

export type TextIssue =
  | { kind: 'words'; actual: number; limit: number }
  | { kind: 'characters'; actual: number; limit: number }

const ALL_CAPS_ALLOWLIST = new Set(['TV', 'PC', 'CD', 'USB', 'UT', 'OK', 'I'])

export function stripMarkup(value: string): string {
  return value.replace(/\*/g, '')
}

export function countWords(value: string): number {
  const visible = stripMarkup(value).trim()
  return visible.length === 0 ? 0 : visible.split(/\s+/u).length
}

export function normalise(value: string): string {
  return value
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .replace(/\p{P}/gu, '')
}

export function checkText(value: string, limitKey: LimitKey): TextIssue[] {
  const visible = stripMarkup(value)
  const limits = LIMITS[limitKey]
  const issues: TextIssue[] = []
  const words = countWords(value)

  if (words > limits.words) {
    issues.push({ kind: 'words', actual: words, limit: limits.words })
  }
  const characters = [...visible].length
  if (characters > limits.characters) {
    issues.push({
      kind: 'characters',
      actual: characters,
      limit: limits.characters,
    })
  }
  return issues
}

export function hasAllCaps(value: string): boolean {
  return [...value.matchAll(/(?<![\p{L}\p{N}])[\p{L}]{2,}(?![\p{L}\p{N}])/gu)]
    .map(([word]) => word)
    .some(
      (word) => word === word.toUpperCase() && !ALL_CAPS_ALLOWLIST.has(word),
    )
}

export function hasBalancedEmphasis(value: string): boolean {
  return (value.match(/\*/gu)?.length ?? 0) % 2 === 0
}

export function isCleanString(value: string): boolean {
  return (
    value === value.normalize('NFC') &&
    value === value.trim() &&
    !/\s{2,}/u.test(value)
  )
}

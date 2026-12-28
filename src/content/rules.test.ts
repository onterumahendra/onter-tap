import { describe, expect, it } from 'vitest'
import {
  LIMITS,
  checkText,
  countWords,
  hasAllCaps,
  hasBalancedEmphasis,
  isCleanString,
  normalise,
  stripMarkup,
} from './rules'

describe('content text rules', () => {
  it('strips emphasis markup and counts contractions and gaps as one word', () => {
    expect(stripMarkup('What does *stuck* mean?')).toBe('What does stuck mean?')
    expect(countWords("I don't know ___ yet.")).toBe(5)
  })

  it('normalises Unicode, whitespace, case, and punctuation', () => {
    expect(normalise('  Cafe\u0301,  DON’T! ')).toBe('café dont')
    expect(normalise("don't")).toBe(normalise('dont'))
  })

  it('uses the exact §6.3 limits and reports word and character overages', () => {
    expect(LIMITS).toEqual({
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
    })
    expect(checkText('one two three four', 'optionText')).toContainEqual({
      kind: 'words',
      actual: 4,
      limit: 3,
    })
    expect(checkText('abcdefghijklmnopqrs', 'optionText')).toContainEqual({
      kind: 'characters',
      actual: 19,
      limit: 18,
    })
  })

  it('enforces the capitalisation allowlist (EC-C09)', () => {
    expect(hasAllCaps('TV, PC, CD, USB, UT, OK, I')).toBe(false)
    expect(hasAllCaps('Read the USB manual')).toBe(false)
    expect(hasAllCaps('THIS is too loud')).toBe(true)
    expect(hasAllCaps('A')).toBe(false)
  })

  it('checks paired emphasis markers (EC-C10)', () => {
    expect(hasBalancedEmphasis('*word*')).toBe(true)
    expect(hasBalancedEmphasis('plain')).toBe(true)
    expect(hasBalancedEmphasis('*word')).toBe(false)
  })

  it('requires NFC, trimming, and single spaces (EC-C21)', () => {
    expect(isCleanString('café')).toBe(true)
    expect(isCleanString('cafe\u0301')).toBe(false)
    expect(isCleanString(' leading')).toBe(false)
    expect(isCleanString('two  spaces')).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { generateFromWordBank } from './wordbank'
import { ChapterSchema, type Chapter } from '../content/schema'

function makeChapter(
  opposites: Array<{
    word: string
    opposite: string
    alsoAccept?: string[]
    notWith?: string[]
  }> = [],
  meanings: Array<{
    word: string
    meaning: string
    alsoAccept?: string[]
    notWith?: string[]
  }> = [],
): Chapter {
  return ChapterSchema.parse({
    schemaVersion: 1,
    id: 'english-lit/word-bank-test',
    subject: 'english-lit',
    title: 'Word Bank Test',
    emoji: '⭐',
    order: 1,
    status: 'draft',
    source: 'Test fixture',
    wordBank: { opposites, meanings },
    flashcards: [],
    questions: [],
  })
}

describe('word-bank question generation', () => {
  it('generates stable opposite MCQs, all-pair matches, and flashcards (EC-C19)', () => {
    const chapter = makeChapter([
      {
        word: 'happy',
        opposite: 'sad',
        alsoAccept: ['unhappy'],
        notWith: ['angry'],
      },
      { word: 'glad', opposite: 'sad' },
      { word: 'wise', opposite: 'foolish' },
      { word: 'angry', opposite: 'calm' },
      { word: 'ripe', opposite: 'unripe' },
    ])
    const first = generateFromWordBank(chapter)
    const second = generateFromWordBank(chapter)
    const happy = first.questions.find(
      (question) => question.id === 'gen-opp-happy',
    )
    const glad = first.questions.find(
      (question) => question.id === 'gen-opp-glad',
    )
    expect(happy?.type).toBe('mcq')
    if (happy?.type === 'mcq') {
      expect(happy.options).toHaveLength(3)
      expect(happy.answer).toBe('sad')
      expect(happy.options.slice(1)).not.toContain('unhappy')
      expect(happy.options.slice(1)).not.toContain('angry')
      expect(happy.options.slice(1)).not.toContain('sad')
      if ('candidateDistractors' in happy) {
        expect(happy.candidateDistractors.length).toBeGreaterThanOrEqual(2)
        expect(happy.candidateDistractors).not.toContain('sad')
      }
    }
    if (glad?.type === 'mcq') {
      expect(glad.answer).toBe('sad')
      expect(glad.options.slice(1)).not.toContain('sad')
    }
    expect(
      first.questions.some((question) => question.id === 'gen-opp-match'),
    ).toBe(false)
    const match = generateFromWordBank(
      makeChapter([
        { word: 'happy', opposite: 'sad' },
        { word: 'wise', opposite: 'foolish' },
        { word: 'wide', opposite: 'narrow' },
      ]),
    ).questions.find((question) => question.id === 'gen-opp-match')
    expect(match?.type).toBe('matchPairs')
    if (match?.type === 'matchPairs') expect(match.pairs).toHaveLength(3)
    expect(first.flashcards.map((card) => card.id)).toContain(
      'gen-oppcard-happy',
    )
    expect(first.questions.map((question) => question.id)).toEqual(
      second.questions.map((question) => question.id),
    )
  })

  it('excludes alsoAccept, notWith, and multi-answer words from distractors (EC-C16)', () => {
    const chapter = makeChapter(
      [
        {
          word: 'happy',
          opposite: 'sad',
          alsoAccept: ['unhappy'],
          notWith: ['angry'],
        },
        { word: 'glad', opposite: 'sad' },
        { word: 'wise', opposite: 'foolish' },
        { word: 'angry', opposite: 'calm' },
        { word: 'unhappy', opposite: 'friendly' },
      ],
      [
        {
          word: 'fast',
          meaning: 'quick',
          alsoAccept: ['speedy'],
          notWith: ['slow'],
        },
        { word: 'speedy', meaning: 'moving fast' },
        { word: 'slow', meaning: 'not fast' },
        { word: 'kind', meaning: 'nice to others' },
        { word: 'gentle', meaning: 'soft and kind' },
        { word: 'brave', meaning: 'not afraid' },
      ],
    )
    const generated = generateFromWordBank(chapter)
    const happy = generated.questions.find(
      (question) => question.id === 'gen-opp-happy',
    )
    const fast = generated.questions.find(
      (question) => question.id === 'gen-word-fast',
    )
    expect(happy?.type).toBe('mcq')
    if (happy?.type === 'mcq') {
      expect(happy.options.slice(1)).not.toContain('unhappy')
      expect(happy.options.slice(1)).not.toContain('angry')
      expect(happy.options.slice(1)).not.toContain('sad')
    }
    expect(fast?.type).toBe('mcq')
    if (fast?.type === 'mcq') {
      expect(fast.options).not.toContain('speedy')
      expect(fast.options).not.toContain('slow')
    }
  })

  it('skips banks with fewer than three pairs or entries (EC-C15)', () => {
    const generated = generateFromWordBank(
      makeChapter(
        [
          { word: 'happy', opposite: 'sad' },
          { word: 'wise', opposite: 'foolish' },
        ],
        [
          { word: 'kind', meaning: 'nice' },
          { word: 'slow', meaning: 'not fast' },
        ],
      ),
    )
    expect(generated.questions).toHaveLength(0)
    expect(generated.skipped.map((item) => item.id)).toContain('gen-opp')
    expect(generated.skipped.map((item) => item.id)).toContain('gen-mean')
  })

  it('skips a target with fewer than two valid distractors (EC-C15)', () => {
    const generated = generateFromWordBank(
      makeChapter([
        { word: 'same', opposite: 'first' },
        { word: 'same', opposite: 'second' },
        { word: 'same', opposite: 'third' },
      ]),
    )
    expect(
      generated.questions.some((question) => question.id === 'gen-opp-same'),
    ).toBe(false)
    expect(
      generated.skipped.some(
        (item) => item.id === 'gen-opp-same' && item.reason.includes('EC-C15'),
      ),
    ).toBe(true)
  })

  it('skips generated meaning choices that exceed option readability (EC-C17)', () => {
    const generated = generateFromWordBank(
      makeChapter(
        [],
        [
          { word: 'clear', meaning: 'understandable' },
          { word: 'long', meaning: 'one two three four' },
          { word: 'kind', meaning: 'nice' },
        ],
      ),
    )
    expect(
      generated.questions.some((question) => question.id === 'gen-mean-long'),
    ).toBe(false)
    expect(
      generated.skipped.some(
        (item) => item.id === 'gen-mean-long' && item.reason.includes('EC-C17'),
      ),
    ).toBe(true)
  })

  it('rejects generated IDs that collide with authored items (EC-C01)', () => {
    const chapter = ChapterSchema.parse({
      schemaVersion: 1,
      id: 'english-lit/id-collision',
      subject: 'english-lit',
      title: 'ID Collision',
      emoji: '⭐',
      order: 1,
      status: 'draft',
      source: 'Test fixture',
      wordBank: {
        opposites: [
          { word: 'happy', opposite: 'sad' },
          { word: 'wise', opposite: 'foolish' },
          { word: 'wide', opposite: 'narrow' },
        ],
      },
      flashcards: [],
      questions: [
        {
          id: 'gen-opp-happy',
          type: 'trueFalse',
          category: 'trueFalse',
          prompt: 'A cat can meow.',
          answer: true,
        },
      ],
    })
    const generated = generateFromWordBank(chapter)
    expect(
      generated.questions.some((question) => question.id === 'gen-opp-happy'),
    ).toBe(false)
    expect(
      generated.skipped.some(
        (item) => item.id === 'gen-opp-happy' && item.reason.includes('EC-C01'),
      ),
    ).toBe(true)
  })

  it('keeps all eligible meaning pairs for later session-time sampling', () => {
    const meanings = Array.from({ length: 13 }, (_, index) => ({
      word: `word${index}`,
      meaning: `meaning ${index}`,
    }))
    const generated = generateFromWordBank(makeChapter([], meanings))
    const match = generated.questions.find(
      (question) => question.id === 'gen-mean-match',
    )
    expect(match?.type).toBe('matchPairs')
    if (match?.type === 'matchPairs') expect(match.pairs).toHaveLength(13)
  })

  it('generates word and meaning questions with concepts and inherited status (EC-C14)', () => {
    const generated = generateFromWordBank(
      makeChapter(
        [],
        [
          { word: 'stuck', meaning: 'unable to move' },
          { word: 'pluck', meaning: 'to pick' },
          { word: 'naughty', meaning: 'not well-behaved' },
        ],
      ),
    )
    const word = generated.questions.find(
      (question) => question.id === 'gen-word-stuck',
    )
    const meaning = generated.questions.find(
      (question) => question.id === 'gen-mean-stuck',
    )
    expect(word?.category).toBe('oneWord')
    expect(meaning?.category).toBe('meanings')
    expect(word?.status).toBe('draft')
    expect(word?.concepts).toEqual(['word:stuck'])
    expect(generated.flashcards.map((card) => card.id)).toContain(
      'gen-meancard-stuck',
    )
  })
})

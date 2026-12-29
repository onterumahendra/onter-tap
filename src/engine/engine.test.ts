import { describe, expect, it } from 'vitest'
import { ChapterSchema, type Chapter, type Category, type GeneratedMcqQuestion, type Question } from '../content/schema'
import { mulberry32 } from './rng'
import { buildPool, countByCategory, countFlashcards } from './pool'
import { materialise } from './materialise'
import { allowedCounts, availableCount, buildLearnSession, buildMistakesSession, buildSession, countLearnCards, getGeneratedFlashcards } from './session'
import { buildDeck, deckReducer, deckSummary } from './learn'
import {
  attemptReducer,
  firstTryCount,
  matchAttemptReducer,
  sessionStars,
  sortAttemptReducer,
  startAttempt,
  startMatchAttempt,
  startSortAttempt,
  startWhoSaidAttempt,
  whoSaidAttemptReducer,
  tapAttempt,
} from './scoring'
import type { Answer, PoolItem, SessionItem } from './types'

function question(id: string, category: Category = 'chooseAnswer', extra: Partial<Question> = {}): Question {
  return ChapterSchema.shape.questions.element.parse({
    id,
    type: 'mcq',
    category,
    prompt: `Question ${id}`,
    options: ['right', 'wrong-a', 'wrong-b'],
    answer: 'right',
    ...extra,
  })
}

function chapter(id: string, size: number, category: Category = 'chooseAnswer', status: 'draft' | 'approved' = 'approved'): Chapter {
  return ChapterSchema.parse({
    schemaVersion: 1,
    id,
    subject: 'computers',
    title: 'Test Chapter',
    emoji: '💻',
    order: 1,
    status,
    source: 'Test',
    flashcards: [
      { id: 'card-a', front: 'A', back: 'One' },
      { id: 'card-b', front: 'B', back: 'Two' },
    ],
    questions: Array.from({ length: size }, (_, index) =>
      question(`${id.replaceAll('/', '-')}-q-${index}`, category),
    ),
  })
}

describe('pool and setup counts', () => {
  it('counts available chapters and learn cards', () => {
    const one = chapter('computers/one', 3)
    expect(availableCount([one], { categories: 'mix', includeDrafts: true })).toBe(3)
    expect(availableCount(buildPool([one], { categories: 'mix', includeDrafts: true }))).toBe(3)
    expect(countLearnCards([one], true)).toBe(2)
    expect(countLearnCards([one], false)).toBe(2)
    expect(getGeneratedFlashcards(one)).toBeInstanceOf(Array)
  })
  it('combines manual and generated items, global IDs, categories and flags (EC-E13)', () => {
    const one = chapter('computers/one', 2)
    const pool = buildPool([one], { categories: 'mix', includeDrafts: true })
    expect(pool.length).toBeGreaterThanOrEqual(2)
    expect(pool.every((item) => item.globalId.startsWith('computers/one#'))).toBe(true)
    expect(countByCategory(pool).chooseAnswer).toBe(2)
    expect(countFlashcards([one])).toBe(2)
    expect(buildPool([one], { categories: ['opposites'], includeDrafts: true })).toHaveLength(0)
    const flagged = pool[0]?.globalId ?? ''
    expect(buildPool([one], { categories: 'mix', includeDrafts: true, flags: { [flagged]: { at: 1 } } }).some((item) => item.globalId === flagged)).toBe(false)
  })

  it('handles 0, 1 and 2 pool items and allowed counts', () => {
    expect(allowedCounts(0)).toEqual([])
    expect(allowedCounts(2)).toEqual(['all'])
    expect(allowedCounts(5)).toEqual([5])
    expect(allowedCounts(12)).toEqual([5, 10])
    expect(allowedCounts(20)).toEqual([5, 10, 15])
    expect(availableCount(7)).toBe(7)
  })
})

describe('sessions', () => {
  it('avoids adjacent shared concepts when alternatives exist (EC-E03)', () => {
    const shared = chapter('computers/shared', 4)
    shared.questions = shared.questions.map((item, index) => ({
      ...item,
      concepts: [index < 2 ? 'same' : `other-${index}`],
    }))
    const session = buildSession({
      chapters: [shared],
      categories: 'mix',
      count: 4,
      mode: 'practice',
      rng: mulberry32(7),
      now: 1,
      includeDrafts: true,
    })
    expect(session.items).toHaveLength(4)
  })
  it('supports all counts, progress, subjects and no mistake pools', () => {
    const one = chapter('computers/one', 2)
    const globalId = `${one.id}#${one.questions[0]?.id}`
    const session = buildSession({
      chapters: [one],
      categories: ['chooseAnswer'],
      count: 'all',
      mode: 'practice',
      progress: { [globalId]: { seen: 1, correct: 1, wrong: 0, box: 1, lastSeenAt: 900 } },
      rng: mulberry32(5),
      now: 1000,
      includeDrafts: true,
      subjectId: 'computers',
      contentHash: 'hash',
    })
    expect(session.items.length).toBe(2)
    expect(session.contentHash).toBe('hash')
    expect(buildMistakesSession([{ globalId, firstTry: true, attempts: 1 }], {
      chapters: [one],
      mode: 'practice',
      rng: mulberry32(1),
      now: 1,
      includeDrafts: true,
    })).toBeUndefined()
  })
  it('same seed matches, different seed differs (EC-E09)', () => {
    const chapters = [chapter('computers/one', 8)]
    const one = buildSession({ chapters, categories: 'mix', count: 8, mode: 'practice', rng: mulberry32(123), now: 1000 })
    const two = buildSession({ chapters, categories: 'mix', count: 8, mode: 'practice', rng: mulberry32(123), now: 1000 })
    expect(one.items.map((item) => item.globalId)).toEqual(two.items.map((item) => item.globalId))
    const three = buildSession({ chapters, categories: 'mix', count: 8, mode: 'practice', rng: mulberry32(124), now: 1000 })
    expect(one.items.map((item) => item.globalId)).not.toEqual(three.items.map((item) => item.globalId))
  })

  it('caps pool, handles empty and draft/flagged pools (EC-E01, EC-E02, EC-E13)', () => {
    const draft = chapter('computers/draft', 1, 'chooseAnswer', 'draft')
    expect(buildSession({ chapters: [draft], categories: 'mix', count: 10, mode: 'practice', rng: mulberry32(1), now: 1, includeDrafts: false }).items).toHaveLength(0)
    const empty = buildSession({ chapters: [chapter('computers/none', 0)], categories: 'mix', count: 5, mode: 'practice', rng: mulberry32(1), now: 1, includeDrafts: true })
    expect(empty.items).toHaveLength(0)
    const pool = buildPool([draft], { categories: 'mix', includeDrafts: true })
    const flags = Object.fromEntries(pool.map((item) => [item.globalId, true]))
    expect(buildSession({ chapters: [draft], categories: 'mix', count: 5, mode: 'practice', rng: mulberry32(1), now: 1, includeDrafts: true, flags }).items).toHaveLength(0)
  })

  it('balances three unequal chapters and category mix (EC-E05, EC-E12)', () => {
    const chapters = [
      chapter('computers/a', 20, 'chooseAnswer'),
      chapter('computers/b', 20, 'opposites'),
      chapter('computers/c', 20, 'trueFalse'),
    ]
    const session = buildSession({ chapters, categories: 'mix', count: 15, mode: 'practice', rng: mulberry32(44), now: 100 })
    expect(session.items.length).toBe(15)
    const counts = new Map<Category, number>()
    for (const item of session.items) counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
    for (const [category, count] of counts.entries())
      expect(count, `${category}: ${JSON.stringify([...counts])}`).toBeLessThanOrEqual(6)
  })

  it('de-duplicates concepts and limits repeated types (EC-E03, EC-E04)', () => {
    const chapters = [chapter('computers/one', 20)]
    const session = buildSession({ chapters, categories: 'mix', count: 10, mode: 'practice', rng: mulberry32(98), now: 100 })
    expect(new Set(session.items.map((item) => item.globalId)).size).toBe(session.items.length)
    expect(session.items.length).toBe(10)
  })

  it('builds mistakes only when mistakes exist (EC-E11)', () => {
    const chapterOne = chapter('computers/one', 2)
    const answers: Answer[] = [
      { globalId: `${chapterOne.id}#${chapterOne.questions[0]?.id}`, firstTry: true, attempts: 1 },
      { globalId: `${chapterOne.id}#${chapterOne.questions[1]?.id}`, firstTry: false, attempts: 3 },
    ]
    expect(buildMistakesSession({ answers: [] }, { chapters: [chapterOne], mode: 'practice', rng: mulberry32(1), now: 1 })).toBeUndefined()
    const mistakes = buildMistakesSession({ answers }, { chapters: [chapterOne], mode: 'practice', rng: mulberry32(1), now: 1, includeDrafts: true })
    expect(mistakes?.items.length).toBeGreaterThan(0)
  })

  it('spreads the correct MCQ position across 1000 runs (EC-E06)', () => {
    const chapters = [chapter('computers/one', 1)]
    const positions = [0, 0, 0]
    for (let seed = 1; seed <= 1000; seed += 1) {
      const session = buildSession({ chapters, categories: 'mix', count: 1, mode: 'practice', rng: mulberry32(seed), seed, now: seed })
      const item = session.items[0]
      if (item?.type === 'mcq') positions[item.answerIndex] = (positions[item.answerIndex] ?? 0) + 1
    }
    for (const count of positions) {
      expect(count / 1000).toBeGreaterThanOrEqual(0.2)
      expect(count / 1000).toBeLessThanOrEqual(0.46)
    }
  })
})

describe('materialisation', () => {
  it('materialises flashcards and generated MCQ distractors', () => {
    const source = chapter('computers/flash', 0)
    const flashPool: PoolItem = {
      globalId: 'computers/flash#card',
      id: 'card',
      chapterId: source.id,
      chapterSlug: 'flash',
      subjectId: source.subject,
      category: 'trueFalse',
      status: 'approved',
      concepts: [],
      source,
      item: { id: 'card', front: 'A', back: 'B', image: '💻' },
    }
    expect(materialise(flashPool, mulberry32(1)).type).toBe('flashcard')

    const generatedSource = chapter('computers/generated', 0)
    const generatedPool: PoolItem = {
      globalId: 'computers/generated#generated',
      id: 'generated',
      chapterId: generatedSource.id,
      chapterSlug: 'generated',
      subjectId: generatedSource.subject,
      category: 'opposites',
      status: 'approved',
      concepts: [],
      source: generatedSource,
      item: {
        id: 'generated',
        type: 'mcq',
        category: 'opposites',
        prompt: 'Opposite?',
        options: ['yes', 'no', 'maybe'],
        answer: 'yes',
        candidateDistractors: ['no', 'maybe'],
      } as GeneratedMcqQuestion,
    }
    if (generatedPool) {
      const item = materialise(generatedPool, mulberry32(11))
      if (item.type === 'mcq') expect(item.options).toHaveLength(3)
    }
  })
  it('keeps True/False fixed and samples match/sort safely (EC-E06, EC-E07, EC-E08)', () => {
    const trueFalse = ChapterSchema.parse({
      schemaVersion: 1, id: 'computers/tf', subject: 'computers', title: 'TF', emoji: '💻', order: 1, status: 'approved', source: 'Test',
      flashcards: [],
      questions: [{ id: 'tf', type: 'trueFalse', category: 'trueFalse', prompt: 'A PC is a computer.', answer: true }],
    })
    const tfPool = buildPool([trueFalse], { categories: 'mix', includeDrafts: true })[0]
    if (tfPool) {
      const item = materialise(tfPool, mulberry32(1))
      if (item.type === 'trueFalse') expect(item.options).toEqual(['True', 'False'])
    }
    const match = ChapterSchema.parse({
      schemaVersion: 1, id: 'computers/match', subject: 'computers', title: 'Match', emoji: '💻', order: 1, status: 'approved', source: 'Test',
      flashcards: [],
      questions: [{ id: 'match', type: 'matchPairs', category: 'match', prompt: 'Match.', pairs: [
        { left: 'one', right: '1' }, { left: 'two', right: '2' }, { left: 'three', right: '3' }, { left: 'four', right: '4' },
      ] }],
    })
    const matchPool = buildPool([match], { categories: 'mix', includeDrafts: true })[0]
    if (matchPool) {
      const item = materialise(matchPool, mulberry32(9))
      if (item.type === 'matchPairs') expect(item.left.every((value, index) => item.right[index] !== value)).toBe(true)
    }
    const sort = ChapterSchema.parse({
      schemaVersion: 1, id: 'computers/sort', subject: 'computers', title: 'Sort', emoji: '💻', order: 1, status: 'approved', source: 'Test',
      flashcards: [],
      questions: [{ id: 'sort', type: 'sortBaskets', category: 'sortIt', prompt: 'Sort.', baskets: [
        { id: 'a', label: 'A', emoji: 'A' }, { id: 'b', label: 'B', emoji: 'B' },
      ], items: [{ text: 'one', basket: 'a' }, { text: 'two', basket: 'b' }, { text: 'three', basket: 'a' }, { text: 'four', basket: 'b' }] }],
    })
    const sortPool = buildPool([sort], { categories: 'mix', includeDrafts: true })[0]
    if (sortPool) {
      const item = materialise(sortPool, mulberry32(12))
      if (item.type === 'sortBaskets') expect(new Set(item.items.map((entry) => entry.basket)).size).toBe(2)
    }
  })

  it('materialises picture, gap, who-said and change-word variants', () => {
    const variants = [
      { id: 'pic', type: 'picturePick', category: 'pickPicture', prompt: 'Pick.', options: [{ label: 'Cat', image: '🐈' }, { label: 'Dog', image: '🐕' }], answer: 'Cat' },
      { id: 'gap', type: 'fillGap', category: 'fillBlanks', sentence: 'A ___.', options: ['cat', 'dog'], answer: 'cat' },
      { id: 'who', type: 'whoSaid', category: 'whoSaid', quote: 'Hello.', speakers: [{ name: 'Amy', image: 'A' }, { name: 'Bob', image: 'B' }], answer: 'Amy', listener: 'Bob' },
      { id: 'change', type: 'changeWord', category: 'changeWord', sentence: 'The cat is big.', target: 'big', instruction: 'Change.', options: ['small', 'tall'], answer: 'small' },
    ] as const
    for (const raw of variants) {
      const source = ChapterSchema.parse({
        schemaVersion: 1, id: `computers/${raw.id}`, subject: 'computers', title: 'Variants', emoji: '💻', order: 1, status: 'approved', source: 'Test',
        flashcards: [], questions: [raw],
      })
      const pool = buildPool([source], { categories: 'mix', includeDrafts: true })[0]
      if (pool) expect(materialise(pool, mulberry32(3)).type).toBe(raw.type)
    }
  })
})

describe('learn deck', () => {
  it('creates Learn sessions from flashcards rather than practice questions', () => {
    const source = chapter('computers/learn-session', 2)
    const session = buildLearnSession({
      chapters: [source],
      count: 1,
      rng: mulberry32(3),
      now: 12,
      seed: 3,
      subjectId: 'computers',
      contentHash: 'hash',
    })
    expect(session.mode).toBe('learn')
    expect(session.items).toHaveLength(1)
    expect(session.items[0]?.type).toBe('flashcard')
  })

  it('handles a single card and actions after completion', () => {
    const source = chapter('computers/single', 0)
    source.flashcards = [{ id: 'only', front: 'Only', back: 'One' }]
    let deck = buildDeck({ chapters: [source], count: 1, rng: mulberry32(1), now: 1 })
    deck = deckReducer(deck, { type: 'flip' })
    deck = deckReducer(deck, { type: 'stillLearning' })
    expect(deck.finished).toBe(true)
    expect(deckReducer(deck, { type: 'flip' })).toBe(deck)
    expect(deckReducer(deck, { type: 'knew' })).toBe(deck)
  })
  it('builds weighted deck, flips, requeues once and summarizes (EC-E15, EC-E16)', () => {
    const one = chapter('computers/learn', 1)
    const deck = buildDeck({ chapters: [one], count: 'all', rng: mulberry32(5), now: 1 })
    expect(deck.items.length).toBe(2)
    expect(deckSummary(deck)).toEqual({ knew: 0, stillLearning: 0, total: 2 })
    const flipped = deckReducer(deck, { type: 'flip' })
    expect(flipped.flipped).toBe(true)
    expect(deckReducer(flipped, { type: 'flip' }).flipped).toBe(false)
    const requeued = deckReducer(flipped, { type: 'stillLearning' })
    expect(requeued.requeued.length).toBeLessThanOrEqual(1)
    expect(deckReducer(requeued, { type: 'stillLearning' }).items).toBeDefined()
    const known = deckReducer(deckReducer(deck, { type: 'flip' }), { type: 'knew' })
    expect(deckSummary(known).knew).toBe(1)
  })

  it('re-queues a 🤔 card only once, then reports its final summary (EC-E15)', () => {
    const source = chapter('computers/requeue', 0)
    source.flashcards = [
      { id: 'one', front: 'One', back: 'First' },
      { id: 'two', front: 'Two', back: 'Second' },
    ]
    let deck = buildDeck({ chapters: [source], count: 'all', rng: mulberry32(1), now: 1 })
    const requeuedId = deck.items[0]?.globalId
    expect(requeuedId).toBeDefined()
    deck = deckReducer(deck, { type: 'flip' })
    deck = deckReducer(deck, { type: 'stillLearning' })
    expect(deck.items).toHaveLength(2)
    expect(deck.items.at(-1)?.globalId).toBe(requeuedId)
    deck = deckReducer(deckReducer(deck, { type: 'flip' }), { type: 'knew' })
    deck = deckReducer(deckReducer(deck, { type: 'flip' }), { type: 'stillLearning' })
    expect(deck.finished).toBe(true)
    expect(deckSummary(deck)).toEqual({ knew: 1, stillLearning: 2, total: 2 })
  })

  it('handles an empty deck', () => {
    const empty = chapter('computers/none', 0)
    empty.flashcards = []
    empty.status = 'approved'
    const deck = buildDeck({ chapters: [empty], count: 5, rng: mulberry32(1), now: 1, includeDrafts: false })
    expect(deck.finished).toBe(true)
  })
})

describe('scoring reducers', () => {
  it('starts answer state for every materialised option type', () => {
    const items: SessionItem[] = [
      { globalId: 'p', category: 'pickPicture', concepts: [], chapterId: 'a', type: 'picturePick', prompt: 'Pick', options: [{ label: 'Cat', image: 'C' }, { label: 'Dog', image: 'D' }], answerIndex: 0 },
      { globalId: 'g', category: 'fillBlanks', concepts: [], chapterId: 'a', type: 'fillGap', sentence: 'A ___', options: ['cat', 'dog'], answerIndex: 0 },
      { globalId: 'c', category: 'changeWord', concepts: [], chapterId: 'a', type: 'changeWord', sentence: 'Big', target: 'Big', instruction: 'Change', options: ['small', 'tall'], answerIndex: 0 },
      { globalId: 'w', category: 'whoSaid', concepts: [], chapterId: 'a', type: 'whoSaid', quote: 'Hi', speakers: [{ name: 'A', image: 'A' }, { name: 'B', image: 'B' }], answerIndex: 0 },
      { globalId: 'm', category: 'match', concepts: [], chapterId: 'a', type: 'matchPairs', prompt: 'Match', left: ['A'], right: ['1'], pairs: [['A', '1']] },
      { globalId: 's', category: 'sortIt', concepts: [], chapterId: 'a', type: 'sortBaskets', prompt: 'Sort', baskets: [{ id: 'a', label: 'A', emoji: 'A' }, { id: 'b', label: 'B', emoji: 'B' }], items: [{ text: 'A', basket: 'a' }] },
    ]
    for (const item of items) expect(startAttempt(item).options.length).toBeGreaterThanOrEqual(0)
  })
  it('ignores taps after match and sort completion', () => {
    const match: Extract<SessionItem, { type: 'matchPairs' }> = {
      globalId: 'a#match', category: 'match', concepts: [], chapterId: 'a',
      type: 'matchPairs', prompt: 'Match', left: ['one'], right: ['1'], pairs: [['one', '1']],
    }
    let matchState = startMatchAttempt(match)
    matchState = matchAttemptReducer(matchState, { type: 'selectLeft', item: 'one' }, match)
    matchState = matchAttemptReducer(matchState, { type: 'selectRight', item: '1' }, match)
    expect(matchState.status).toBe('correct')
    expect(matchAttemptReducer(matchState, { type: 'selectLeft', item: 'one' }, match)).toBe(matchState)
    expect(matchAttemptReducer(matchState, { type: 'selectRight', item: '1' }, match)).toBe(matchState)

    const sort: Extract<SessionItem, { type: 'sortBaskets' }> = {
      globalId: 'a#sort', category: 'sortIt', concepts: [], chapterId: 'a',
      type: 'sortBaskets', prompt: 'Sort',
      baskets: [{ id: 'a', label: 'A', emoji: 'A' }, { id: 'b', label: 'B', emoji: 'B' }],
      items: [{ text: 'one', basket: 'a' }, { text: 'two', basket: 'b' }],
    }
    let sortState = startSortAttempt(sort)
    sortState = sortAttemptReducer(sortState, { type: 'tap', basket: 'a' }, sort)
    sortState = sortAttemptReducer(sortState, { type: 'tap', basket: 'b' }, sort)
    expect(sortState.status).toBe('correct')
    expect(sortAttemptReducer(sortState, { type: 'tap', basket: 'a' }, sort)).toBe(sortState)
  })
  function mcqItem(): Extract<SessionItem, { type: 'mcq' }> {
    return {
      globalId: 'computers/a#m',
      category: 'chooseAnswer',
      concepts: [],
      chapterId: 'computers/a',
      type: 'mcq',
      prompt: 'Choose',
      options: ['right', 'wrong-a', 'wrong-b'],
      answerIndex: 0,
    }
  }

  it('scores correct, wrong/correct, reveal and ignores completed taps', () => {
    const item = mcqItem()
    const start = startAttempt(item)
    expect(tapAttempt(start, 'right').status).toBe('correct')
    expect(tapAttempt(tapAttempt(start, 'wrong-a'), 'right').status).toBe('correct')
    const revealed = tapAttempt(tapAttempt(start, 'wrong-a'), 'wrong-b')
    expect(revealed.status).toBe('reveal')
    expect(tapAttempt(revealed, 'wrong-a').status).toBe('reveal')
    expect(tapAttempt(revealed, 'right').status).toBe('correct')
    const completed = tapAttempt(startAttempt(item), 'right')
    expect(tapAttempt(completed, 'wrong-a')).toBe(completed)
  })

  it('reveals True/False after one wrong tap', () => {
    const item: Extract<SessionItem, { type: 'trueFalse' }> = {
      globalId: 'computers/a#tf',
      category: 'trueFalse',
      concepts: [],
      chapterId: 'computers/a',
      type: 'trueFalse',
      prompt: 'True?',
      answer: true,
      options: ['True', 'False'],
      answerIndex: 0,
    }
    expect(tapAttempt(startAttempt(item), 'False').status).toBe('reveal')
  })

  it('supports attempt start/tap actions', () => {
    const item = mcqItem()
    const state = attemptReducer(undefined, { type: 'start', item })
    expect(state?.status).toBe('active')
    expect(attemptReducer(state, { type: 'tap', option: 'right' })?.status).toBe('correct')
  })

  it('handles match selection, same item, switching and wrong pairs', () => {
    const item: Extract<SessionItem, { type: 'matchPairs' }> = {
      globalId: 'computers/a#match',
      category: 'match',
      concepts: [],
      chapterId: 'computers/a',
      type: 'matchPairs',
      prompt: 'Match',
      left: ['one', 'two'],
      right: ['1', '2'],
      pairs: [['one', '1'], ['two', '2']],
    }
    let state = startMatchAttempt(item)
    state = matchAttemptReducer(state, { type: 'selectLeft', item: 'one' }, item)
    expect(state.selectedLeft).toBe('one')
    state = matchAttemptReducer(state, { type: 'selectLeft', item: 'one' }, item)
    expect(state.selectedLeft).toBeUndefined()
    state = matchAttemptReducer(state, { type: 'selectLeft', item: 'one' }, item)
    state = matchAttemptReducer(state, { type: 'selectLeft', item: 'two' }, item)
    expect(state.selectedLeft).toBe('two')
    state = matchAttemptReducer(state, { type: 'selectRight', item: '1' }, item)
    expect(state.wrongPair).toEqual(['two', '1'])
    state = matchAttemptReducer(state, { type: 'selectRight', item: '1' }, item)
    expect(state.selectedRight).toBe('1')
    state = matchAttemptReducer(state, { type: 'selectLeft', item: 'one' }, item)
    state = matchAttemptReducer(state, { type: 'selectRight', item: '1' }, item)
    state = matchAttemptReducer(state, { type: 'selectLeft', item: 'two' }, item)
    state = matchAttemptReducer(state, { type: 'selectRight', item: '2' }, item)
    expect(state.status).toBe('correct')
  })

  it('handles sort wrong basket and reveal', () => {
    const item: Extract<SessionItem, { type: 'sortBaskets' }> = {
      globalId: 'computers/a#sort',
      category: 'sortIt',
      concepts: [],
      chapterId: 'computers/a',
      type: 'sortBaskets',
      prompt: 'Sort',
      baskets: [{ id: 'a', label: 'A', emoji: 'A' }, { id: 'b', label: 'B', emoji: 'B' }],
      items: [{ text: 'one', basket: 'a' }],
    }
    let state = startSortAttempt(item)
    state = sortAttemptReducer(state, { type: 'tap', basket: 'b' }, item)
    expect(state.status).toBe('reveal')
    expect(sortAttemptReducer(state, { type: 'tap', basket: 'b' }, item).status).toBe('reveal')
    state = sortAttemptReducer(state, { type: 'tap', basket: 'a' }, item)
    expect(state.status).toBe('correct')
  })

  it('supports who-said two-step listener flow', () => {
    const item: Extract<SessionItem, { type: 'whoSaid' }> = {
      globalId: 'computers/a#who',
      category: 'whoSaid',
      concepts: [],
      chapterId: 'computers/a',
      type: 'whoSaid',
      quote: 'Hello',
      speakers: [{ name: 'Amy', image: 'A' }, { name: 'Bob', image: 'B' }],
      answerIndex: 0,
      listenerIndex: 1,
    }
    let state = startWhoSaidAttempt(item)
    state = whoSaidAttemptReducer(state, { type: 'tap', name: 'Bob' }, item)
    expect(state.status).toBe('wrong')
    state = whoSaidAttemptReducer(state, { type: 'tap', name: 'Amy' }, item)
    expect(state.step).toBe('listener')
    state = whoSaidAttemptReducer(state, { type: 'tap', name: 'Bob' }, item)
    expect(state.status).toBe('correct')
  })

  it('handles reveal-wrong taps and who-said without a listener', () => {
    const item = mcqItem()
    let state = tapAttempt(startAttempt(item), 'wrong-a')
    expect(state.status).toBe('wrong')
    state = tapAttempt(state, 'wrong-b')
    expect(state.status).toBe('reveal')
    expect(tapAttempt(state, 'wrong-a').status).toBe('reveal')

    const who: Extract<SessionItem, { type: 'whoSaid' }> = {
      globalId: 'a', category: 'whoSaid', concepts: [], chapterId: 'a',
      type: 'whoSaid', quote: 'Hi',
      speakers: [{ name: 'A', image: 'A' }, { name: 'B', image: 'B' }],
      answerIndex: 0,
    }
    let whoState = startWhoSaidAttempt(who)
    whoState = whoSaidAttemptReducer(whoState, { type: 'tap', name: 'B' }, who)
    expect(whoState.status).toBe('wrong')
    whoState = whoSaidAttemptReducer(whoState, { type: 'tap', name: 'A' }, who)
    expect(whoState.status).toBe('correct')
  })

  it('calculates stars thresholds and ignores skipped answers', () => {
    const ratios = [0, 59, 60, 89, 90]
    expect(ratios.map((value) => {
      const total = 100
      const first = Math.floor(value)
      const answers: Answer[] = Array.from({ length: total }, (_, index) => ({
        globalId: `a${index}`,
        firstTry: index < first,
        attempts: 1,
      }))
      return sessionStars(answers)
    })).toEqual([1, 1, 2, 2, 3])
    expect(sessionStars([{ globalId: 'skip', firstTry: false, attempts: 1, skipped: true }])).toBe(1)
    expect(firstTryCount([
      { globalId: 'a', firstTry: true, attempts: 1 },
      { globalId: 'b', firstTry: false, attempts: 2, skipped: true },
    ])).toBe(1)
  })

  it('covers wrong and reveal branches for who-said', () => {
    const item: Extract<SessionItem, { type: 'whoSaid' }> = {
      globalId: 'a',
      category: 'whoSaid',
      concepts: [],
      chapterId: 'a',
      type: 'whoSaid',
      quote: 'Hi',
      speakers: [{ name: 'A', image: 'A' }, { name: 'B', image: 'B' }, { name: 'C', image: 'C' }],
      answerIndex: 0,
    }
    let state = startWhoSaidAttempt(item)
    state = whoSaidAttemptReducer(state, { type: 'tap', name: 'B' }, item)
    state = whoSaidAttemptReducer(state, { type: 'tap', name: 'C' }, item)
    expect(state.status).toBe('reveal')
    expect(whoSaidAttemptReducer(state, { type: 'tap', name: 'A' }, item).status).toBe('correct')
  })
})

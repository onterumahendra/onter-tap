import { generateFromWordBank } from './wordbank'
import type { Chapter, Flashcard } from '../content/schema'
import { weightedSampleWithoutReplacement, type Rng } from './rng'
import { weightFor } from './repeat'
import type { LearnDeckSnapshot, ProgressItem, SessionItem } from './types'

export interface LearnDeckInput {
  chapters: readonly Chapter[]
  count?: number | 'all'
  progress?: Readonly<Record<string, ProgressItem>>
  rng: Rng
  now: number
  includeDrafts?: boolean
}

export type LearnDeckState = LearnDeckSnapshot

export type DeckAction =
  | { type: 'flip' }
  | { type: 'knew' }
  | { type: 'stillLearning' }

export function buildDeck(input: LearnDeckInput): LearnDeckState {
  const cards: (Flashcard & { chapterId: string })[] = []
  for (const chapter of input.chapters) {
    const manual = chapter.flashcards.map((card) => ({ ...card, chapterId: chapter.id }))
    const generated = generateFromWordBank(chapter).flashcards.map((card) => ({
      ...card,
      chapterId: chapter.id,
    }))
    for (const card of [...manual, ...generated]) {
      const status = card.status ?? chapter.status
      if (input.includeDrafts || status === 'approved') cards.push(card)
    }
  }
  const count = input.count === undefined || input.count === 'all'
    ? cards.length
    : Math.min(Math.max(0, input.count), cards.length)
  const selected = weightedSampleWithoutReplacement(
    input.rng,
    cards,
    (card) => weightFor(
      input.progress?.[`${card.chapterId}#${card.id}`],
      input.now,
    ),
    count,
  )
  const items: SessionItem[] = selected.map((card) => ({
    globalId: `${card.chapterId}#${card.id}`,
    category: 'trueFalse',
    concepts: [],
    chapterId: card.chapterId,
    type: 'flashcard',
    front: card.front,
    back: card.back,
    image: card.image,
  }))
  return createDeckState(items)
}

export function createDeckState(items: readonly SessionItem[]): LearnDeckState {
  return {
    items: [...items],
    index: 0,
    flipped: false,
    requeued: [],
    knew: 0,
    stillLearning: 0,
    total: items.length,
    finished: items.length === 0,
  }
}

export function deckReducer(
  state: LearnDeckState,
  action: DeckAction,
): LearnDeckState {
  if (action.type === 'flip') {
    return state.finished ? state : { ...state, flipped: !state.flipped }
  }
  if (!state.flipped) return state
  const current = state.items[state.index]
  if (action.type === 'knew') {
    if (state.finished || current === undefined) return state
    const items = [...state.items]
    items.splice(state.index, 1)
    const nextIndex = Math.min(state.index, items.length)
    return {
      ...state,
      items,
      index: nextIndex,
      flipped: false,
      knew: state.knew + 1,
      finished: items.length === 0,
    }
  }
  if (state.finished || current === undefined) return state
  // EC-E15: each card can be queued for one extra look only.
  if (state.requeued.includes(current.globalId) || state.items.length === 1) {
    const items = [...state.items]
    items.splice(state.index, 1)
    const nextIndex = Math.min(state.index, items.length)
    return {
      ...state,
      items,
      index: nextIndex,
      flipped: false,
      stillLearning: state.stillLearning + 1,
      finished: items.length === 0,
    }
  }
  const items = [...state.items]
  items.splice(state.index, 1)
  items.push(current)
  const requeued = [...state.requeued, current.globalId]
  return {
    ...state,
    items,
    index: state.index % items.length,
    flipped: false,
    requeued,
    stillLearning: state.stillLearning + 1,
  }
}

export function deckSummary(state: LearnDeckState): {
  knew: number
  stillLearning: number
  total: number
} {
  return {
    knew: state.knew,
    stillLearning: state.stillLearning,
    total: state.total,
  }
}

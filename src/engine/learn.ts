import { generateFromWordBank } from './wordbank'
import type { Chapter, Flashcard } from '../content/schema'
import { weightedSampleWithoutReplacement, type Rng } from './rng'
import { weightFor } from './repeat'
import type { ProgressItem, SessionItem } from './types'

export interface LearnDeckInput {
  chapters: readonly Chapter[]
  count?: number | 'all'
  progress?: Readonly<Record<string, ProgressItem>>
  rng: Rng
  now: number
  includeDrafts?: boolean
}

export interface LearnDeckState {
  items: SessionItem[]
  index: number
  flipped: boolean
  requeued: Set<string>
  knew: number
  stillLearning: number
  finished: boolean
}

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
  return {
    items,
    index: 0,
    flipped: false,
    requeued: new Set<string>(),
    knew: 0,
    stillLearning: 0,
    finished: items.length === 0,
  }
}

export function deckReducer(
  state: LearnDeckState,
  action: DeckAction,
): LearnDeckState {
  if (action.type === 'flip') {
    return state.finished ? state : { ...state, flipped: true }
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
  if (state.requeued.has(current.globalId) || state.items.length === 1) {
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
  const requeued = new Set(state.requeued)
  requeued.add(current.globalId)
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
    total: state.knew + state.stillLearning,
  }
}

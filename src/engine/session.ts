import { generateFromWordBank } from './wordbank'
import type { Category, Chapter, Flashcard } from '../content/schema'
import { buildDeck } from './learn'
import { buildPool, countFlashcards } from './pool'
import { weightedSampleWithoutReplacement, type Rng } from './rng'
import { weightFor } from './repeat'
import { materialise } from './materialise'
import type { Answer, PoolItem, ProgressItem, Session, SessionItem, SessionMode } from './types'

export type CategorySelection = Category[] | 'mix'

export interface BuildSessionInput {
  chapters: readonly Chapter[]
  categories: CategorySelection
  count: number | 'all'
  mode: SessionMode
  progress?: Readonly<Record<string, ProgressItem>>
  flags?: Readonly<Record<string, unknown>>
  rng: Rng
  now: number
  seed?: number
  includeDrafts?: boolean
  subjectId?: string
  contentHash?: string
}

function hasSharedConcept(left: readonly string[], right: readonly string[]): boolean {
  const concepts = new Set(left)
  return right.some((concept) => concepts.has(concept))
}

function reorderSessionItems(
  items: readonly PoolItem[],
  rng: Rng,
): PoolItem[] {
  const remaining = [...items]
  const result: PoolItem[] = []
  while (remaining.length > 0) {
    const lastItem = result.at(-1)?.item
    const secondItem = result.at(-2)?.item
    const lastType = lastItem && 'type' in lastItem ? lastItem.type : undefined
    const secondType = secondItem && 'type' in secondItem ? secondItem.type : undefined
    const lastConcepts = result.at(-1)?.concepts ?? []
    let candidates = remaining.filter((candidate) => {
      const candidateType =
        'type' in candidate.item ? candidate.item.type : undefined
      if (
        lastType !== undefined &&
        secondType === lastType &&
        candidateType === lastType
      )
        return false
      if (
        lastConcepts.length > 0 &&
        hasSharedConcept(lastConcepts, candidate.concepts)
      )
        return false
      return true
    })
    if (candidates.length === 0) candidates = remaining
    const index = Math.floor(rng() * candidates.length)
    const chosen = candidates[index]
    if (chosen !== undefined) {
      result.push(chosen)
      const remainingIndex = remaining.indexOf(chosen)
      remaining.splice(remainingIndex, 1)
    }
  }
  return result
}

export function buildSession(input: BuildSessionInput): Session {
  const pool = buildPool(input.chapters, {
    categories: input.categories,
    flags: input.flags,
    includeDrafts: input.includeDrafts,
  })
  const requested = input.count === 'all' ? pool.length : input.count
  const target = Math.min(Math.max(0, requested), pool.length)
  const remaining = [...pool]
  const selected: PoolItem[] = []
  const chapterCounts = new Map<string, number>()
  const categoryCounts = new Map<Category, number>()
  const chapterList = [...new Set(input.chapters.map((chapter) => chapter.id))]
  const categoryLimit = Math.floor(target * 0.4)
  const hasOtherCategories = new Set(pool.map((item) => item.category)).size > 1

  while (selected.length < target && remaining.length > 0) {
    let candidates = remaining
    const selectedConcepts = selected.flatMap((item) => item.concepts)
    const conceptFree = candidates.filter(
      (item) => !hasSharedConcept(selectedConcepts, item.concepts),
    )
    if (conceptFree.length > 0) candidates = conceptFree

    const chapterDeficit = candidates.filter((item) => {
      if (chapterList.length < 2) return true
      const expected = Math.floor(target / chapterList.length)
      const used = chapterCounts.get(item.chapterId) ?? 0
      const otherDeficits = chapterList.some((chapterId) => {
        const available = remaining.some((entry) => entry.chapterId === chapterId)
        return available &&
          (chapterCounts.get(chapterId) ?? 0) < expected &&
          chapterId !== item.chapterId
      })
      return used < expected || !otherDeficits
    })
    if (chapterDeficit.length > 0) candidates = chapterDeficit

    if (hasOtherCategories && categoryLimit > 0) {
      const categoryFree = remaining.filter((item) => {
        const count = categoryCounts.get(item.category) ?? 0
        return count < categoryLimit
      })
      if (categoryFree.length > 0) candidates = categoryFree
    }

    const chosen = weightedSampleWithoutReplacement(
      input.rng,
      candidates,
      (item) => weightFor(input.progress?.[item.globalId], input.now),
      1,
    )[0]
    if (chosen === undefined) break
    selected.push(chosen)
    chapterCounts.set(chosen.chapterId, (chapterCounts.get(chosen.chapterId) ?? 0) + 1)
    categoryCounts.set(chosen.category, (categoryCounts.get(chosen.category) ?? 0) + 1)
    remaining.splice(remaining.indexOf(chosen), 1)
  }

  const ordered = reorderSessionItems(selected, input.rng)
  const items: SessionItem[] = ordered.map((item) => materialise(item, input.rng))
  const subjectId =
    input.subjectId ??
    input.chapters[0]?.subject ??
    (items[0]?.category === 'trueFalse' ? '' : '')
  const chapterSlugs = input.chapters.map((chapter) => {
    const slug = chapter.id.split('/')[1]
    return slug ?? chapter.id
  })
  const seed = input.seed ?? 0
  const contentHash =
    input.contentHash ??
    items.map((item) => item.globalId).join('|')
  return {
    id: `session-${seed}-${input.now}`,
    mode: input.mode,
    subjectId,
    chapterSlugs,
    items,
    index: 0,
    answers: [],
    startedAt: input.now,
    contentHash,
    seed,
  }
}

export function buildLearnSession(
  input: Omit<BuildSessionInput, 'categories' | 'mode'>,
): Session {
  const deck = buildDeck({
    chapters: input.chapters,
    count: input.count,
    progress: input.progress,
    rng: input.rng,
    now: input.now,
    includeDrafts: input.includeDrafts,
  })
  const seed = input.seed ?? 0
  const chapterSlugs = input.chapters.map((chapter) =>
    chapter.id.split('/')[1] ?? chapter.id,
  )
  return {
    id: `session-${seed}-${input.now}`,
    mode: 'learn',
    subjectId:
      input.subjectId ??
      input.chapters[0]?.subject ??
      '',
    chapterSlugs,
    items: deck.items,
    learnDeck: deck,
    index: 0,
    answers: [],
    startedAt: input.now,
    contentHash:
      input.contentHash ??
      deck.items.map((item) => item.globalId).join('|'),
    seed,
  }
}

export interface MistakesResult {
  answers?: readonly Answer[]
  items?: readonly Answer[]
  mistakes?: readonly string[]
}

export function buildMistakesSession(
  lastResult: MistakesResult | readonly Answer[],
  input: Omit<BuildSessionInput, 'count' | 'categories'> & {
    count?: number | 'all'
    categories?: CategorySelection
  },
): Session | undefined {
  const answers: readonly Answer[] = Array.isArray(lastResult)
    ? (lastResult as readonly Answer[])
    : ((lastResult as MistakesResult).answers ??
      (lastResult as MistakesResult).items ??
      [])
  const mistakeIds = new Set(
    answers
      .filter((answer) => !answer.skipped && !answer.firstTry)
      .map((answer) => answer.globalId),
  )
  if (mistakeIds.size === 0) return undefined
  const mistakes = input.chapters.flatMap((chapter) =>
    buildPool(chapter ? [chapter] : [], {
      categories: 'mix',
      flags: input.flags,
      includeDrafts: input.includeDrafts,
    }).filter((item) => mistakeIds.has(item.globalId)),
  )
  if (mistakes.length === 0) return undefined
  const mistakeSession = buildSession({
    ...input,
    categories: 'mix',
    count: input.count ?? 'all',
  })
  const filteredItems = mistakeSession.items.filter((item) => mistakeIds.has(item.globalId))
  if (filteredItems.length === 0) return undefined
  return { ...mistakeSession, items: filteredItems }
}

export function availableCount(
  availableOrPool: readonly PoolItem[] | number | readonly Chapter[],
  maybeOptions?: { categories?: CategorySelection; flags?: Readonly<Record<string, unknown>>; includeDrafts?: boolean },
): number {
  if (typeof availableOrPool === 'number') return availableOrPool
  if (Array.isArray(availableOrPool) && availableOrPool.length > 0 && 'subject' in (availableOrPool[0] as object)) {
    const chapters = availableOrPool as readonly Chapter[]
    return buildPool(chapters, {
      categories: maybeOptions?.categories ?? 'mix',
      flags: maybeOptions?.flags,
      includeDrafts: maybeOptions?.includeDrafts,
    }).length
  }
  return availableOrPool.length
}

export function allowedCounts(available: number): Array<5 | 10 | 15 | 'all'> {
  if (available <= 0) return []
  if (available < 5) return ['all']
  const counts: Array<5 | 10 | 15> = [5, 10, 15]
  return counts.filter((count) => count <= available)
}

export function countLearnCards(
  chapters: readonly Chapter[],
  includeDrafts = false,
): number {
  return countFlashcards(
    includeDrafts
      ? chapters
      : chapters.map((chapter) => ({
          ...chapter,
          flashcards: chapter.flashcards.filter(
            (card) => (card.status ?? chapter.status) === 'approved',
          ),
        })),
  )
}

export function getGeneratedFlashcards(chapter: Chapter): Flashcard[] {
  return generateFromWordBank(chapter).flashcards
}

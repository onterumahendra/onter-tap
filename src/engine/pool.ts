import { generateFromWordBank } from './wordbank'
import type { Category, Chapter, Flashcard, Question } from '../content/schema'
import type { PoolItem } from './types'

export interface PoolOptions {
  categories: Category[] | 'mix'
  flags?: Readonly<Record<string, unknown>>
  includeDrafts?: boolean
}

export function buildPool(
  chapters: readonly Chapter[],
  options: PoolOptions,
): PoolItem[] {
  const pool: PoolItem[] = []
  for (const chapter of chapters) {
    const chapterSlug = chapter.id.includes('/')
      ? (chapter.id.split('/')[1] ?? chapter.id)
      : chapter.id
    const append = (item: Question | Flashcard): void => {
      const status = item.status ?? chapter.status
      if (
        (!options.includeDrafts && status === 'draft') ||
        options.categories !== 'mix' &&
          'category' in item &&
          !options.categories.includes(item.category)
      ) {
        return
      }
      const globalId = `${chapter.id}#${item.id}`
      if (options.flags?.[globalId] !== undefined) return
      pool.push({
        globalId,
        id: item.id,
        chapterId: chapter.id,
        chapterSlug,
        subjectId: chapter.subject,
        category: 'category' in item ? item.category : 'trueFalse',
        status,
        concepts:
          'concepts' in item && item.concepts ? [...item.concepts] : [],
        explain: 'explain' in item ? item.explain : undefined,
        source: chapter,
        item,
      })
    }
    for (const question of chapter.questions) append(question)
    for (const question of generateFromWordBank(chapter).questions)
      append(question)
  }
  return pool
}

export function countByCategory(pool: readonly PoolItem[]): Record<Category, number> {
  const result = {} as Record<Category, number>
  for (const item of pool) {
    result[item.category] = (result[item.category] ?? 0) + 1
  }
  return result
}

export function countFlashcards(chapters: readonly Chapter[]): number {
  return chapters.reduce(
    (count, chapter) =>
      count +
      chapter.flashcards.length +
      generateFromWordBank(chapter).flashcards.length,
    0,
  )
}

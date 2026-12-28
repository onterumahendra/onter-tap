import type { Chapter } from '../content/schema'

export function fnv1a(value: string): string {
  let hash = 0x811c9dc5
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export function playableContentHash(
  chapters: readonly Chapter[],
  includeDrafts: boolean,
): string {
  const playable = chapters.map((chapter) => ({
    id: chapter.id,
    status: chapter.status,
    flashcards: chapter.flashcards.filter(
      (card) => includeDrafts || (card.status ?? chapter.status) === 'approved',
    ),
    questions: chapter.questions.filter(
      (question) => includeDrafts || (question.status ?? chapter.status) === 'approved',
    ),
  }))
  return fnv1a(JSON.stringify(playable))
}

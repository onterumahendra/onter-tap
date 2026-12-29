import type { Category, Chapter, Flashcard, Question } from '../content/schema'

export type SessionMode = 'practice' | 'learn'

export interface PoolItemBase {
  globalId: string
  id: string
  chapterId: string
  chapterSlug: string
  subjectId: string
  category: Category
  status?: 'draft' | 'approved'
  concepts: string[]
  explain?: string
  source: Chapter
  item: Question | Flashcard
}

export type PoolItem = PoolItemBase

interface SessionItemBase {
  globalId: string
  category: Category
  concepts: string[]
  explain?: string
  status?: 'draft' | 'approved'
  chapterId: string
}

export type SessionItem =
  | (SessionItemBase & { type: 'flashcard'; front: string; back: string; image?: string })
  | (SessionItemBase & { type: 'trueFalse'; prompt: string; answer: boolean; options: ['True', 'False']; answerIndex: number })
  | (SessionItemBase & { type: 'mcq'; prompt: string; options: string[]; answerIndex: number })
  | (SessionItemBase & { type: 'picturePick'; prompt: string; options: { label: string; image: string }[]; answerIndex: number })
  | (SessionItemBase & { type: 'fillGap'; sentence: string; options: string[]; answerIndex: number })
  | (SessionItemBase & { type: 'matchPairs'; prompt: string; left: string[]; right: string[]; pairs: [string, string][] })
  | (SessionItemBase & { type: 'sortBaskets'; prompt: string; baskets: { id: string; label: string; emoji: string }[]; items: { text: string; basket: string }[] })
  | (SessionItemBase & { type: 'whoSaid'; quote: string; speakers: { name: string; image: string }[]; answerIndex: number; listenerIndex?: number })
  | (SessionItemBase & { type: 'changeWord'; sentence: string; target: string; instruction: string; options: string[]; answerIndex: number })

export interface Answer {
  globalId: string
  firstTry: boolean
  attempts: number
  skipped?: boolean
}

export interface Session {
  id: string
  mode: SessionMode
  subjectId: string
  chapterSlugs: string[]
  items: SessionItem[]
  index: number
  answers: Answer[]
  startedAt: number
  contentHash: string
  seed: number
  learnDeck?: LearnDeckSnapshot
}

export interface LearnDeckSnapshot {
  items: SessionItem[]
  index: number
  flipped: boolean
  requeued: string[]
  knew: number
  stillLearning: number
  total: number
  finished: boolean
}

export interface ProgressItem {
  seen: number
  correct: number
  wrong: number
  box: number
  lastSeenAt: number
}

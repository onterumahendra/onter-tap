import { afterEach, describe, expect, it } from 'vitest'
import { useSessionStore } from './session'
import type { Session } from '../engine/types'

const initialSession: Session = {
  id: 'test-session',
  mode: 'practice',
  subjectId: 'computers',
  chapterSlugs: ['data-and-storage'],
  items: [
    {
      globalId: 'computers/data-and-storage#first',
      category: 'trueFalse',
      concepts: [],
      chapterId: 'computers/data-and-storage',
      type: 'trueFalse',
      prompt: 'First?',
      answer: true,
      options: ['True', 'False'],
      answerIndex: 0,
    },
    {
      globalId: 'computers/data-and-storage#second',
      category: 'trueFalse',
      concepts: [],
      chapterId: 'computers/data-and-storage',
      type: 'trueFalse',
      prompt: 'Second?',
      answer: true,
      options: ['True', 'False'],
      answerIndex: 0,
    },
  ],
  index: 0,
  answers: [],
  startedAt: 1,
  contentHash: 'hash',
  seed: 1,
}

describe('session skip', () => {
  afterEach(() => useSessionStore.setState({ session: undefined }))

  it('removes a flagged question from the count without scoring it (EC-F02)', () => {
    useSessionStore.getState().start(initialSession)
    useSessionStore.getState().skip({
      globalId: initialSession.items[0]?.globalId ?? '',
      firstTry: false,
      attempts: 0,
      skipped: true,
    })
    const session = useSessionStore.getState().session
    expect(session?.items).toHaveLength(1)
    expect(session?.items[0]?.globalId).toBe('computers/data-and-storage#second')
    expect(session?.answers[0]?.skipped).toBe(true)
  })
})

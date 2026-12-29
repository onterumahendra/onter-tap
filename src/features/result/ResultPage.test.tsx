import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ResultPage } from './ResultPage'
import { getChapters } from '../../content/loader'
import { buildPool } from '../../engine/pool'
import { useProgressStore } from '../../store/progress'
import { useSessionStore } from '../../store/session'
import type { Session, SessionItem } from '../../engine/types'

function makeSession(count: number): Session {
  const pool = buildPool(getChapters('computers'), {
    categories: 'mix',
    includeDrafts: true,
  })
  const items: SessionItem[] = Array.from({ length: count }, (_, index) => ({
    globalId: pool[index]?.globalId ?? `computers/data-and-storage#question-${index}`,
    category: 'trueFalse',
    concepts: [],
    chapterId: 'computers/data-and-storage',
    type: 'trueFalse',
    prompt: `Question ${index + 1}?`,
    answer: true,
    options: ['True', 'False'],
    answerIndex: 0,
  }))
  return {
    id: 'result-test',
    mode: 'practice',
    subjectId: 'computers',
    chapterSlugs: ['data-and-storage'],
    items,
    index: count - 1,
    answers: [],
    startedAt: 1,
    contentHash: 'hash',
    seed: 1,
  }
}

function renderResult(count: number, correctCount: number) {
  const session = makeSession(count)
  useSessionStore.setState({ session })
  useProgressStore.setState({
    days: {},
    lastResult: {
      completedAt: 2,
      answers: session.items.map((item, index) => ({
        globalId: item.globalId,
        firstTry: index < correctCount,
        attempts: index < correctCount ? 1 : 2,
      })),
    },
  })
  return render(<MemoryRouter><ResultPage /></MemoryRouter>)
}

describe('ResultPage', () => {
  afterEach(() => {
    cleanup()
    useSessionStore.setState({ session: undefined })
    useProgressStore.setState({ lastResult: undefined, days: {} })
  })

  it.each([
    [10, 9, '3 stars'],
    [10, 6, '2 stars'],
    [10, 5, '1 stars'],
  ])('shows the correct stars threshold for %i answers with %i first-try correct (EC-E11)', (count, correct, label) => {
    renderResult(count, correct)
    expect(screen.getByLabelText(label)).toBeTruthy()
  })

  it('hides the mistakes action when there were no mistakes (EC-E11)', () => {
    renderResult(2, 2)
    expect(screen.queryByRole('button', { name: /Practise my mistakes/ })).toBeNull()
  })

  it('shows five compact mistakes and a remaining count', () => {
    renderResult(7, 0)
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    expect(screen.getByText('+2 more')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Practise my mistakes/ })).toBeTruthy()
  })

  it('starts a new Practice session with only last-session mistakes', async () => {
    renderResult(2, 1)
    const mistakeId = useSessionStore.getState().session?.items[1]?.globalId
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: /Practise my mistakes/ }))
    const nextSession = useSessionStore.getState().session
    expect(nextSession?.mode).toBe('practice')
    expect(nextSession?.items).toHaveLength(1)
    expect(nextSession?.items[0]?.globalId).toBe(mistakeId)
  })
})

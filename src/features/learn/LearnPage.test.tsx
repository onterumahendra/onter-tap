import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { LearnPage } from './LearnPage'
import { useProgressStore } from '../../store/progress'
import { useSessionStore } from '../../store/session'
import type { Session } from '../../engine/types'

const session: Session = {
  id: 'learn-test',
  mode: 'learn',
  subjectId: 'computers',
  chapterSlugs: ['data-and-storage'],
  items: [{
    globalId: 'computers/data-and-storage#flashcard',
    category: 'trueFalse',
    concepts: [],
    chapterId: 'computers/data-and-storage',
    type: 'flashcard',
    front: 'What stores a file?',
    back: 'A hard disk',
  }],
  index: 0,
  answers: [],
  startedAt: Date.now(),
  contentHash: 'hash',
  seed: 1,
}

describe('LearnPage', () => {
  afterEach(() => {
    cleanup()
    useSessionStore.setState({ session: undefined })
    useProgressStore.setState({
      items: {},
      totalStars: 0,
      days: {},
      flags: {},
    })
  })

  it('flips a card, records it without stars, and shows the deck summary', async () => {
    useSessionStore.getState().start(session)
    const router = createMemoryRouter(
      [{ path: '/learn', element: <LearnPage /> }],
      { initialEntries: ['/learn'] },
    )
    const user = userEvent.setup()
    render(<RouterProvider router={router} />)

    await user.click(screen.getByRole('button', { name: 'Tap to flip' }))
    expect(screen.getByText('A hard disk')).toBeTruthy()
    expect(useSessionStore.getState().session?.learnDeck?.flipped).toBe(true)
    await user.click(screen.getByRole('button', { name: /I knew it/ }))

    expect(screen.getByRole('heading', { name: 'You knew 1 of 1 🎉' })).toBeTruthy()
    expect(useSessionStore.getState().session?.learnDeck?.finished).toBe(true)
    expect(useProgressStore.getState().items[session.items[0]?.globalId ?? '']?.correct).toBe(1)
    expect(useProgressStore.getState().totalStars).toBe(0)
    expect(Object.values(useProgressStore.getState().days)[0]?.sessions).toBe(1)
  })
})

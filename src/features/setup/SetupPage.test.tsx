import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { SetupPage } from './SetupPage'
import { useSettingsStore } from '../../store/settings'
import { useProgressStore } from '../../store/progress'
import { useSessionStore } from '../../store/session'

let poolSize = 12
let cardCount = 2

vi.mock('../../engine/pool', () => ({
  buildPool: () => Array.from({ length: poolSize }, (_, index) => ({ globalId: `a#${index}`, category: 'chooseAnswer' })),
  countByCategory: () => ({ chooseAnswer: poolSize, opposites: 2 }),
  countFlashcards: () => cardCount,
}))

vi.mock('../../engine/session', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../engine/session')>()
  return {
    ...actual,
    availableCount: () => poolSize,
    buildSession: () => ({
      id: 'test',
      mode: 'practice',
      subjectId: 'computers',
      chapterSlugs: ['data-and-storage'],
      items: [],
      index: 0,
      answers: [],
      startedAt: 1,
      contentHash: 'test',
      seed: 1,
    }),
  }
})

function renderSetup(subjectId = 'computers', slugs = 'data-and-storage') {
  window.localStorage.clear()
  useSettingsStore.setState({ lastSetup: undefined })
  useProgressStore.setState({ items: {}, flags: {} })
  useSessionStore.setState({ session: undefined, discardMessage: undefined })
  return render(
    <MemoryRouter initialEntries={[`/s/${subjectId}/setup?c=${slugs}`]}>
      <Routes>
        <Route path="/s/:subjectId/setup" element={<SetupPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('SetupPage', () => {
  beforeEach(() => {
    poolSize = 12
    cardCount = 2
  })
  afterEach(() => cleanup())

  it('changes category counts and disables Start with no category selected', async () => {
    const user = userEvent.setup()
    renderSetup()
    await user.click(screen.getByRole('button', { name: /Let me choose/ }))
    expect(screen.getByRole('button', { name: /Choose the answer/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Start/ }).hasAttribute('disabled')).toBe(true)
  })

  it('disables counts larger than the pool', () => {
    poolSize = 7
    renderSetup()
    expect(screen.getByRole('button', { name: '10' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: '15' }).hasAttribute('disabled')).toBe(true)
  })

  it('shows All(n) when fewer than five items are available', () => {
    poolSize = 3
    cardCount = 3
    renderSetup()
    expect(screen.getByRole('button', { name: 'All (3)' })).toBeTruthy()
  })

  it('disables Learn when there are no flashcards', () => {
    cardCount = 0
    renderSetup()
    expect(screen.getByRole('button', { name: /Learn/ }).hasAttribute('disabled')).toBe(true)
  })
})

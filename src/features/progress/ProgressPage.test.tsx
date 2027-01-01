import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ProgressPage } from './ProgressPage'
import { getAllChapters } from '../../content/loader'
import { buildPool } from '../../engine/pool'
import { useProgressStore } from '../../store/progress'
import { useSettingsStore } from '../../store/settings'
import { localDayKey } from '../../lib/date'

describe('ProgressPage', () => {
  afterEach(() => {
    cleanup()
    useProgressStore.setState({
      items: {},
      totalStars: 0,
      days: {},
      flags: {},
      lastResult: undefined,
    })
    useSettingsStore.setState({ lastSetup: undefined })
  })

  it('shows the current streak and resets progress while keeping settings (EC-P07)', async () => {
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const lastSetup = {
      subjectId: 'computers',
      chapterSlugs: ['data-and-storage'],
      mode: 'practice' as const,
      categoryMode: 'mix' as const,
      categories: [],
      count: 5,
    }
    useProgressStore.setState({
      items: { unknown: { seen: 1, correct: 1, wrong: 0, box: 1, lastSeenAt: 1 } },
      totalStars: 8,
      days: {
        [localDayKey(today)]: { sessions: 1, answered: 1, firstTry: 1, ms: 1 },
        [localDayKey(yesterday)]: { sessions: 1, answered: 1, firstTry: 1, ms: 1 },
      },
      flags: { unknown: { at: 1, reason: 'Other', reported: false } },
    })
    useSettingsStore.setState({ lastSetup })
    const user = userEvent.setup()
    render(<MemoryRouter><ProgressPage /></MemoryRouter>)

    expect(screen.getByRole('link', { name: 'Home' })).toBeTruthy()
    expect(screen.getByText('2 days')).toBeTruthy()
    expect(screen.queryByText('unknown')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Reset progress' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByText('This clears stars and history on this device.')).toBeTruthy()
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset progress' }))

    expect(useProgressStore.getState().totalStars).toBe(0)
    expect(useProgressStore.getState().items).toEqual({})
    expect(useProgressStore.getState().days).toEqual({})
    expect(useProgressStore.getState().flags).toEqual({})
    expect(useSettingsStore.getState().lastSetup).toEqual(lastSetup)
  })

  it('lists known flags and unflags a question (EC-F04)', async () => {
    const first = getAllChapters()[0]
    const question = first ? buildPool([first], { categories: 'mix', includeDrafts: true })[0] : undefined
    expect(question).toBeDefined()
    if (!question) return
    useProgressStore.setState({
      flags: {
        [question.globalId]: { at: 1, reason: 'Confusing', reported: false },
      },
    })
    const user = userEvent.setup()
    render(<MemoryRouter><ProgressPage /></MemoryRouter>)

    expect(screen.getByText(/Confusing/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Also report on GitHub' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Unflag' }))
    expect(useProgressStore.getState().flags).toEqual({})
  })
})

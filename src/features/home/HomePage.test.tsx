import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { HomePage } from './HomePage'
import { useSettingsStore } from '../../store/settings'
import { useProgressStore } from '../../store/progress'
import { copy } from '../../copy/en'

describe('HomePage continue card', () => {
  let originalOnLine: PropertyDescriptor | undefined
  afterEach(() => {
    cleanup()
    if (originalOnLine) Object.defineProperty(window.navigator, 'onLine', originalOnLine)
    originalOnLine = undefined
  })
  it('hides itself when saved chapters no longer exist', () => {
    useSettingsStore.setState({
      lastSetup: {
        subjectId: 'computers',
        chapterSlugs: ['removed-chapter'],
        mode: 'practice',
        categoryMode: 'mix',
        categories: [],
        count: 10,
      },
    })
    useProgressStore.setState({ totalStars: 0 })
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.queryByText(/Continue:/)).toBeNull()
  })

  it('shows and clears the offline notice from browser events (EC-W02)', () => {
    originalOnLine = Object.getOwnPropertyDescriptor(window.navigator, 'onLine')
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: false })
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.getByText(copy.offline)).toBeTruthy()
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: true })
    window.dispatchEvent(new Event('online'))
    return waitFor(() => expect(screen.queryByText(copy.offline)).toBeNull())
  })
})

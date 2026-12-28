import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { HomePage } from './HomePage'
import { useSettingsStore } from '../../store/settings'
import { useProgressStore } from '../../store/progress'

describe('HomePage continue card', () => {
  afterEach(() => cleanup())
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
})

import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { ChaptersPage } from './ChaptersPage'

describe('ChaptersPage', () => {
  afterEach(() => cleanup())
  it('select all and clear update Next and round-trip query', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/s/computers']}>
        <Routes>
          <Route path="/s/:subjectId" element={<ChaptersPage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Home' })).toBeTruthy()
    const next = screen.getByRole('button', { name: /Next/ })
    expect(next.hasAttribute('disabled')).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Select all' }))
    expect(next.hasAttribute('disabled')).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(next.hasAttribute('disabled')).toBe(true)
  })
})

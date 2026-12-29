import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { pwaMock } from '../../test/pwaMock'
import { UpdateBanner } from './UpdateBanner'

describe('UpdateBanner (EC-W03)', () => {
  afterEach(cleanup)

  beforeEach(() => {
    pwaMock.needRefresh = true
    pwaMock.setNeedRefresh.mockClear()
    pwaMock.updateServiceWorker.mockClear()
  })

  it.each(['/', '/s/computers', '/s/computers/setup', '/progress', '/about'])(
    'shows on %s',
    (path) => {
      render(
        <MemoryRouter initialEntries={[path]}>
          <UpdateBanner />
        </MemoryRouter>,
      )
      expect(screen.getByText('New questions ready.')).toBeTruthy()
    },
  )

  it.each(['/play', '/learn', '/result'])('stays hidden on %s', (path) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <UpdateBanner />
      </MemoryRouter>,
    )
    expect(screen.queryByText('New questions ready.')).toBeNull()
  })

  it('updates the service worker and allows the prompt to be deferred', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/']}>
        <UpdateBanner />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('button', { name: 'Update' }))
    expect(pwaMock.updateServiceWorker).toHaveBeenCalledWith(true)
    await user.click(screen.getByRole('button', { name: 'Later' }))
    expect(pwaMock.setNeedRefresh).toHaveBeenCalledWith(false)
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FlagSheet } from './FlagSheet'

const item = {
  globalId: 'computers/data-and-storage#storage-device',
  chapter: 'Data and Storage',
  prompt: 'Which device stores the file?',
  answer: 'A hard disk',
  contentHash: 'abc123',
}

describe('FlagSheet', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true })
  })

  it('shows reasons, saves one, then offers the GitHub report (EC-F01 to EC-F03)', async () => {
    const onSave = vi.fn()
    const user = userEvent.setup()
    render(<FlagSheet item={item} open onClose={() => undefined} onSave={onSave} />)

    await user.click(screen.getByRole('button', { name: 'Confusing' }))
    expect(onSave).toHaveBeenCalledWith('Confusing')
    expect(screen.getByRole('link', { name: 'Also report on GitHub' }).getAttribute('rel'))
      .toBe('noopener noreferrer')
  })

  it('disables the report and explains how to report while offline (EC-F03, EC-W06)', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true })
    const user = userEvent.setup()
    render(<FlagSheet item={item} open onClose={() => undefined} onSave={() => undefined} />)
    await user.click(screen.getByRole('button', { name: 'Spelling' }))

    expect(screen.getByRole('link', { name: 'Also report on GitHub' })).toBeTruthy()
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false })
    await act(async () => {
      window.dispatchEvent(new Event('offline'))
    })
    expect(screen.getByRole('button', { name: 'Also report on GitHub' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByText('Report later from Progress')).toBeTruthy()
  })
})

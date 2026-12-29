import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Emoji } from './Emoji'

describe('Emoji accessible text (EC-A01)', () => {
  it('uses an empty alt when the emoji is decorative', () => {
    render(<Emoji emoji="⭐" label="Star" decorative />)
    expect(screen.getByRole('presentation').getAttribute('alt')).toBe('')
  })

  it('keeps a label when the emoji carries meaning', () => {
    render(<Emoji emoji="⭐" label="Star" />)
    expect(screen.getByRole('img', { name: 'Star' })).toBeTruthy()
  })
})

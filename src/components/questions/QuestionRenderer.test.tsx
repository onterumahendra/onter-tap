import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TrueFalse } from './TrueFalse'
import { Mcq } from './Mcq'
import type { SessionItem } from '../../engine/types'

describe('question feedback', () => {
  afterEach(() => cleanup())
  it('True/False reveals after one wrong tap and announces', async () => {
    const item: Extract<SessionItem, { type: 'trueFalse' }> = {
      globalId: 'tf', category: 'trueFalse', concepts: [], chapterId: 'a',
      type: 'trueFalse', prompt: 'This is true.', answer: true, options: ['True', 'False'], answerIndex: 0,
    }
    const feedback = vi.fn()
    render(<TrueFalse item={item} locked={false} onFeedback={feedback} />)
    await userEvent.click(screen.getByRole('button', { name: /False/ }))
    expect(feedback).toHaveBeenCalledWith('reveal', false, 1)
  })

  it('MCQ gets correct first, wrong then correct and ignores repeat taps', async () => {
    const item: Extract<SessionItem, { type: 'mcq' }> = {
      globalId: 'mcq', category: 'chooseAnswer', concepts: [], chapterId: 'a',
      type: 'mcq', prompt: 'Choose.', options: ['right', 'wrong-a', 'wrong-b'], answerIndex: 0,
    }
    const feedback = vi.fn()
    const { rerender } = render(<Mcq item={item} locked={false} onFeedback={feedback} />)
    const correctOption = screen.getByRole('button', { name: 'right' })
    expect(correctOption.classList.contains('bg-white')).toBe(true)
    await userEvent.click(correctOption)
    expect(feedback).toHaveBeenCalledWith('correct', true, 1)
    const correctAnswer = screen.getByRole('button', { name: 'right' })
    expect(correctAnswer.classList.contains('bg-success-100')).toBe(true)
    expect(correctAnswer.classList.contains('border-success-700')).toBe(true)
    expect(screen.getByRole('button', { name: 'wrong-a' }).classList.contains('bg-white')).toBe(true)
    rerender(<Mcq key="mcq-2" item={{ ...item, globalId: 'mcq-2' }} locked={false} onFeedback={feedback} />)
    await userEvent.click(screen.getByRole('button', { name: 'wrong-a' }))
    await userEvent.click(screen.getByRole('button', { name: 'right' }))
    expect(feedback).toHaveBeenCalledWith('correct', false, 2)
  })
})

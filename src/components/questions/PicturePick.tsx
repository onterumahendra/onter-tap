import { useState } from 'react'
import type { SessionItem } from '../../engine/types'
import { startAttempt, tapAttempt, type AttemptState } from '../../engine/scoring'
import { Emoji } from '../ui/Emoji'
import { AnswerOption } from './AnswerOption'

interface Props {
  item: Extract<SessionItem, { type: 'picturePick' }>
  locked: boolean
  onFeedback: (status: 'correct' | 'wrong' | 'reveal', firstTry: boolean, attempts: number) => void
}

export function PicturePick({ item, locked, onFeedback }: Props) {
  const [state, setState] = useState<AttemptState>(() => startAttempt(item))
  const tap = (option: string) => {
    if (locked || state.status === 'correct') return
    if (state.status === 'reveal' && option !== state.answer) return
    const next = tapAttempt(state, option)
    setState(next)
    if (next.status === 'wrong') onFeedback('wrong', false, next.wrongCount)
    if (next.status === 'reveal') onFeedback('reveal', false, next.wrongCount)
    if (next.status === 'correct') onFeedback('correct', state.wrongCount === 0, state.wrongCount + 1)
  }
  return (
    <div>
      <h2 tabIndex={-1} className="mb-5 text-[clamp(24px,4vw,40px)] text-center font-bold text-wrap-balance">{item.prompt}</h2>
      <div className="grid grid-cols-2 gap-3">
        {item.options.map((option) => (
          <AnswerOption key={option.label} disabled={locked || state.wrongOptions.includes(option.label) || state.status === 'correct' || (state.status === 'reveal' && option.label !== state.answer)}
            onClick={() => tap(option.label)}
            status={state.status === 'correct' && option.label === state.answer
              ? 'correct'
              : state.status === 'reveal' && option.label === state.answer
                ? 'reveal'
                : 'idle'}
            className="min-h-28 px-3 text-xl">
            <Emoji emoji={option.image} label={option.label} decorative className="mx-auto h-12 w-12" />
            <span>{option.label}</span>
          </AnswerOption>
        ))}
      </div>
    </div>
  )
}

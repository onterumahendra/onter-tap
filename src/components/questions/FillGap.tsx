import { useState } from 'react'
import type { SessionItem } from '../../engine/types'
import { startAttempt, tapAttempt, type AttemptState } from '../../engine/scoring'
import { AnswerOption } from './AnswerOption'
import { Emoji } from '../ui/Emoji'

interface Props {
  item: Extract<SessionItem, { type: 'fillGap' }>
  locked: boolean
  onFeedback: (status: 'correct' | 'wrong' | 'reveal', firstTry: boolean, attempts: number) => void
}

export function FillGap({ item, locked, onFeedback }: Props) {
  const [state, setState] = useState<AttemptState>(() => startAttempt(item))
  const [selected, setSelected] = useState<string>()
  const tap = (option: string) => {
    if (locked || state.status === 'correct') return
    if (state.status === 'reveal' && option !== state.answer) return
    setSelected(option)
    const next = tapAttempt(state, option)
    setState(next)
    if (next.status === 'wrong') onFeedback('wrong', false, next.wrongCount)
    if (next.status === 'reveal') onFeedback('reveal', false, next.wrongCount)
    if (next.status === 'correct') onFeedback('correct', state.wrongCount === 0, state.wrongCount + 1)
  }
  const gap = state.status === 'correct' ? state.answer : selected && state.status !== 'wrong' ? selected : '___'
  return (
    <div>
      <h2 tabIndex={-1} className="mb-5 text-[clamp(24px,4vw,40px)] text-center font-bold text-wrap-balance">
        {item.sentence.split('___').map((part, index) => (
          <span key={index}>{part}{index === 0 && <span className={`mx-1 inline-block min-w-24 rounded-xl border-b-4 ${state.status === 'correct' ? 'border-success-700 bg-success-100 text-success-800' : 'border-brand-600 text-brand-700'}`}>{gap}</span>}</span>
        ))}
      </h2>
      <div className="flex flex-wrap justify-center gap-3">
        {item.options.map((option) => (
          <AnswerOption key={option} disabled={locked || state.wrongOptions.includes(option) || state.status === 'correct' || (state.status === 'reveal' && option !== state.answer)}
            onClick={() => tap(option)}
            status={state.status === 'correct' && option === state.answer
              ? 'correct'
              : state.status === 'reveal' && option === state.answer
                ? 'reveal'
                : 'idle'}
            className="text-xl">
            {option}
            {state.status === 'reveal' && option === state.answer ? (
              <> <Emoji emoji="👉" label="" decorative className="inline-block h-[1em] w-[1em]" /></>
            ) : ''}
          </AnswerOption>
        ))}
      </div>
    </div>
  )
}

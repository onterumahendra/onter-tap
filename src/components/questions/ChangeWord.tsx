import { useState } from 'react'
import type { SessionItem } from '../../engine/types'
import { startAttempt, tapAttempt, type AttemptState } from '../../engine/scoring'
import { Emoji } from '../ui/Emoji'

interface Props {
  item: Extract<SessionItem, { type: 'changeWord' }>
  locked: boolean
  onFeedback: (status: 'correct' | 'wrong' | 'reveal', firstTry: boolean, attempts: number) => void
}

export function ChangeWord({ item, locked, onFeedback }: Props) {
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
  const replaced = state.status === 'correct'
  return (
    <div>
      <h2 tabIndex={-1} className="mb-3 text-[clamp(24px,4vw,40px)] text-center font-bold text-wrap-balance">
        {item.sentence.split(item.target).map((part, index) => (
          <span key={index}>{part}{index === 0 && <strong className="mx-1 underline decoration-brand-600">{replaced ? state.answer : item.target}</strong>}</span>
        ))}
      </h2>
      <p className="mb-4 text-center text-lg">{item.instruction}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {item.options.map((option) => (
          <button key={option} type="button" disabled={locked || state.wrongOptions.includes(option) || state.status === 'correct' || (state.status === 'reveal' && option !== state.answer)}
            onClick={() => tap(option)} className="min-h-14 min-w-14 rounded-2xl border-2 border-neutral-300 bg-white px-4 text-xl font-bold">
            {option}
            {state.status === 'reveal' && option === state.answer ? (
              <> <Emoji emoji="👉" label="" decorative className="inline-block h-[1em] w-[1em]" /></>
            ) : ''}
          </button>
        ))}
      </div>
    </div>
  )
}

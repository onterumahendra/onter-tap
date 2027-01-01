import { useState } from 'react'
import type { SessionItem } from '../../engine/types'
import { startAttempt, tapAttempt, type AttemptState } from '../../engine/scoring'
import { Markup } from './Markup'
import { AnswerOption } from './AnswerOption'
import { Emoji } from '../ui/Emoji'
import { copy } from '../../copy/en'

interface Props {
  item: Extract<SessionItem, { type: 'mcq' }>
  locked: boolean
  onFeedback: (status: 'correct' | 'wrong' | 'reveal', firstTry: boolean, attempts: number) => void
}

export function Mcq({ item, locked, onFeedback }: Props) {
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
      <h2 tabIndex={-1} className="mb-5 text-[clamp(24px,4vw,40px)] text-center font-bold text-wrap-balance"><Markup text={item.prompt} /></h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {item.options.map((option) => {
          const disabled = locked || state.wrongOptions.includes(option) || state.status === 'correct' || (state.status === 'reveal' && option !== state.answer)
          const status = state.status === 'correct' && option === state.answer
            ? 'correct'
            : state.status === 'reveal' && option === state.answer
              ? 'reveal'
              : 'idle'
          return (
            <AnswerOption key={option} disabled={disabled} onClick={() => tap(option)} status={status}
              data-correct={import.meta.env.VITE_E2E === '1'
                ? option === item.options[item.answerIndex]
                : undefined}
              data-testid={import.meta.env.VITE_E2E === '1' ? `option-${item.globalId}` : undefined}
              className="text-xl overflow-wrap-anywhere">
              {option}
              {status === 'reveal' && (
                <> <Emoji emoji="👉" label="" decorative className="inline-block h-[1em] w-[1em]" /> {copy.hereItIs}</>
              )}
            </AnswerOption>
          )
        })}
      </div>
    </div>
  )
}

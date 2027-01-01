import { useState } from 'react'
import type { SessionItem } from '../../engine/types'
import { sortAttemptReducer, startSortAttempt, type SortAttemptState } from '../../engine/scoring'
import { AnswerOption } from './AnswerOption'

interface Props {
  item: Extract<SessionItem, { type: 'sortBaskets' }>
  locked: boolean
  onFeedback: (status: 'correct' | 'wrong' | 'reveal', firstTry: boolean, attempts: number) => void
}

export function SortBaskets({ item, locked, onFeedback }: Props) {
  const [state, setState] = useState<SortAttemptState>(() => startSortAttempt(item))
  const tap = (basket: string) => {
    if (locked || state.status === 'correct') return
    const before = state
    const next = sortAttemptReducer(state, { type: 'tap', basket }, item)
    setState(next)
    if (next.status === 'reveal' && before.status !== 'reveal') onFeedback('reveal', false, next.mistakes)
    if (next.status === 'correct') onFeedback('correct', next.firstTry, next.mistakes)
  }
  const current = item.items[state.index]
  const finalBasket = item.items[state.index - 1]?.basket
  return (
    <div>
      <h2 tabIndex={-1} className="mb-2 text-[clamp(24px,4vw,40px)] text-center font-bold text-wrap-balance">{item.prompt}</h2>
      {current && <p className="mb-3 text-center text-sm">Item {Math.min(state.index + 1, item.items.length)} of {item.items.length}</p>}
      {current && (
        <div className="mb-4 rounded-3xl border-2 border-brand-300 bg-brand-50 p-5 text-center text-2xl font-bold">{current.text}</div>
      )}
      <div className="grid grid-cols-2 gap-3">
        {item.baskets.map((basket) => (
          <AnswerOption key={basket.id} disabled={locked || state.status === 'correct'}
            onClick={() => tap(basket.id)}
            status={state.status === 'reveal' && basket.id === state.revealedBasket
              ? 'reveal'
              : state.status === 'correct' && basket.id === finalBasket
                ? 'correct'
                : 'idle'}
            className="min-h-20 rounded-3xl px-3 text-xl">
            {basket.emoji} {basket.label}
          </AnswerOption>
        ))}
      </div>
    </div>
  )
}

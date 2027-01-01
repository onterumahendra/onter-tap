import { useState } from 'react'
import type { SessionItem } from '../../engine/types'
import { matchAttemptReducer, startMatchAttempt, type MatchAttemptState } from '../../engine/scoring'

interface Props {
  item: Extract<SessionItem, { type: 'matchPairs' }>
  locked: boolean
  onFeedback: (status: 'correct' | 'wrong' | 'reveal', firstTry: boolean, attempts: number) => void
}

const colours = ['bg-info-100', 'bg-warning-100', 'bg-success-100', 'bg-match-violet-100']

export function MatchPairs({ item, locked, onFeedback }: Props) {
  const [state, setState] = useState<MatchAttemptState>(() => startMatchAttempt(item))
  const act = (action: Parameters<typeof matchAttemptReducer>[1]) => {
    if (locked) return
    const before = state
    const next = matchAttemptReducer(state, action, item)
    setState(next)
    if (next.wrongPair && next.wrongPair !== before.wrongPair)
      onFeedback('wrong', false, next.mistakes)
    if (next.status === 'correct')
      onFeedback('correct', next.mistakes === 0, next.mistakes)
  }
  const leftIndex = (value: string) => state.matched.findIndex(([left]) => left === value)
  const rightIndex = (value: string) => state.matched.findIndex(([, right]) => right === value)
  return (
    <div>
      <h2 tabIndex={-1} className="mb-4 text-[clamp(24px,4vw,40px)] text-center font-bold text-wrap-balance">{item.prompt}</h2>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          {item.left.map((value) => {
            const matchIndex = leftIndex(value)
            return (
              <button key={value} type="button" disabled={locked || matchIndex >= 0}
                onClick={() => act({ type: 'selectLeft', item: value })}
                className={`min-h-14 rounded-2xl border-2 px-3 text-lg font-bold ${matchIndex >= 0 ? `${colours[matchIndex % colours.length]} border-brand-500` : state.selectedLeft === value ? 'border-brand-600 bg-brand-50' : 'border-neutral-300 bg-white'}`}>
                {value}{matchIndex >= 0 ? ' ✓' : ''}
              </button>
            )
          })}
        </div>
        <div className="grid gap-2">
          {item.right.map((value) => {
            const matchIndex = rightIndex(value)
            return (
              <button key={value} type="button" disabled={locked || matchIndex >= 0}
                onClick={() => act({ type: 'selectRight', item: value })}
                className={`min-h-14 rounded-2xl border-2 px-3 text-lg font-bold ${matchIndex >= 0 ? `${colours[matchIndex % colours.length]} border-brand-500` : state.selectedRight === value ? 'border-brand-600 bg-brand-50' : 'border-neutral-300 bg-white'}`}>
                {value}{matchIndex >= 0 ? ' ✓' : ''}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

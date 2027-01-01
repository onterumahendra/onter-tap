import { useState } from 'react'
import type { SessionItem } from '../../engine/types'
import { startWhoSaidAttempt, whoSaidAttemptReducer, type WhoSaidAttemptState } from '../../engine/scoring'
import { Emoji } from '../ui/Emoji'
import { copy } from '../../copy/en'

interface Props {
  item: Extract<SessionItem, { type: 'whoSaid' }>
  locked: boolean
  onFeedback: (status: 'correct' | 'wrong' | 'reveal', firstTry: boolean, attempts: number) => void
}

export function WhoSaid({ item, locked, onFeedback }: Props) {
  const [state, setState] = useState<WhoSaidAttemptState>(() => startWhoSaidAttempt(item))
  const tap = (name: string) => {
    if (locked || state.status === 'correct') return
    const next = whoSaidAttemptReducer(state, { type: 'tap', name }, item)
    setState(next)
    if (next.status === 'wrong') onFeedback('wrong', false, next.mistakes)
    if (next.status === 'reveal') onFeedback('reveal', false, next.mistakes)
    if (next.status === 'correct') onFeedback('correct', next.mistakes === 0, next.mistakes)
  }
  const listeners = state.step === 'listener'
  const available = listeners
    ? item.speakers.filter((speaker) => speaker.name !== item.speakers[item.answerIndex]?.name)
    : item.speakers
  return (
    <div>
      <h2 tabIndex={-1} className="mb-3 text-[clamp(24px,4vw,40px)] text-center font-bold text-wrap-balance">
        {listeners ? copy.saidToWhom : item.quote}
      </h2>
      {!listeners && <div className="mb-4 rounded-3xl bg-warning-50 p-4 text-center text-2xl">“{item.quote}”</div>}
      <div className="grid grid-cols-2 gap-3">
        {available.map((speaker) => (
          <button key={speaker.name} type="button" disabled={locked || state.status === 'correct'}
            onClick={() => tap(speaker.name)} className="min-h-28 rounded-2xl border-2 border-neutral-300 bg-white px-3 text-xl font-bold">
            <Emoji emoji={speaker.image} label={speaker.name} decorative className="mx-auto h-12 w-12" />
            {speaker.name}
          </button>
        ))}
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useBlocker, useNavigate } from 'react-router'
import { QuestionRenderer } from '../../components/questions/QuestionRenderer'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useSessionStore } from '../../store/session'
import { useProgressStore } from '../../store/progress'
import { useSettingsStore } from '../../store/settings'
import { playCorrect, playTryAgain, playFinish } from '../../lib/sound'
import { useSpeech } from '../../hooks/useSpeech'

export function PracticePage() {
  const session = useSessionStore((state) => state.session)
  const sessionAnswer = useSessionStore((state) => state.answer)
  const sessionNext = useSessionStore((state) => state.next)
  const recordAnswer = useProgressStore((state) => state.recordAnswer)
  const completeSession = useProgressStore((state) => state.completeSession)
  const soundOn = useSettingsStore((state) => state.soundOn)
  const navigate = useNavigate()
  const [locked, setLocked] = useState(false)
  const [feedback, setFeedback] = useState<'idle' | 'wrong' | 'reveal' | 'correct'>('idle')
  const [liveText, setLiveText] = useState('')
  const [answer, setAnswer] = useState<{ firstTry: boolean; attempts: number }>()
  const [stopOpen, setStopOpen] = useState(false)
  const [flagOpen, setFlagOpen] = useState(false)
  const nextReadyAt = useRef(0)
  const mainRef = useRef<HTMLElement>(null)
  const lockedTimer = useRef<number | undefined>(undefined)
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    nextLocation.pathname !== currentLocation.pathname,
  )
  const item = session?.items[session.index]
  const speech = useSpeech(item)
  useEffect(() => {
    const heading = mainRef.current?.querySelector<HTMLElement>('h2')
    heading?.focus()
  }, [item?.globalId])
  useEffect(() => () => {
    if (lockedTimer.current !== undefined) window.clearTimeout(lockedTimer.current)
  }, [])
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key >= '1' && event.key <= '4') {
        const options = Array.from(document.querySelectorAll<HTMLButtonElement>('main button'))
        options[Number(event.key) - 1]?.click()
      } else if (event.key.toLowerCase() === 't') {
        const button = Array.from(document.querySelectorAll<HTMLButtonElement>('main button'))
          .find((entry) => entry.textContent?.includes('True'))
        button?.click()
      } else if (event.key.toLowerCase() === 'f') {
        const button = Array.from(document.querySelectorAll<HTMLButtonElement>('main button'))
          .find((entry) => entry.textContent?.includes('False'))
        button?.click()
      } else if (event.key === 'Escape') {
        setStopOpen(true)
      } else if (event.key === 'Enter' || event.key.toLowerCase() === 'n') {
        const nextButton = Array.from(document.querySelectorAll<HTMLButtonElement>('footer button'))[0]
        nextButton?.click()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [item?.globalId])

  if (!session || !item) return null

  const lock = () => {
    setLocked(true)
    if (lockedTimer.current !== undefined) window.clearTimeout(lockedTimer.current)
    lockedTimer.current = window.setTimeout(() => setLocked(false), 600)
  }

  const handleFeedback = (
    status: 'correct' | 'wrong' | 'reveal',
    firstTry: boolean,
    attempts: number,
  ) => {
    lock()
    if (status === 'wrong') {
      setFeedback('wrong')
      setLiveText('Try again')
      void playTryAgain(soundOn)
      return
    }
    if (status === 'reveal') {
      setFeedback('reveal')
      setLiveText('The answer is ready')
      return
    }
    setFeedback('correct')
    setAnswer({ firstTry, attempts })
    nextReadyAt.current = Date.now() + 400
    setLiveText('Correct!')
    void playCorrect(soundOn)
  }

  const next = () => {
    if (!answer || Date.now() < nextReadyAt.current) return
    const now = Date.now()
    const recorded = { globalId: item.globalId, firstTry: answer.firstTry, attempts: answer.attempts }
    recordAnswer(recorded, now)
    sessionAnswer(recorded)
    if (session.index + 1 >= session.items.length) {
      const answers = [...session.answers.filter((entry) => entry.globalId !== item.globalId), recorded]
      completeSession(answers, Math.max(0, now - session.startedAt), now)
      void playFinish(soundOn)
      navigate('/result')
      return
    }
    setFeedback('idle')
    setAnswer(undefined)
    setLiveText('')
    sessionNext()
  }

  const keepGoing = () => {
    setStopOpen(false)
    if (blocker.state === 'blocked') blocker.reset()
  }
  const stop = () => {
    setStopOpen(false)
    if (blocker.state === 'blocked') blocker.proceed()
    navigate(`/s/${session.subjectId}/setup?c=${session.chapterSlugs.join(',')}`)
  }

  const dots = session.items.map((entry, index) => (
    <span
      key={entry.globalId}
      aria-label={`Question ${index + 1}${index === session.index ? ', current' : ''}`}
      className={`h-3 w-3 rounded-full ${index === session.index ? 'bg-indigo-600' : index < session.index ? 'bg-emerald-500' : 'bg-slate-300'}`}
    />
  ))

  return (
    <div
      className="fixed inset-0 z-10 grid h-dvh overflow-hidden bg-slate-50 px-4 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]"
      style={{ gridTemplateRows: 'auto 1fr auto' }}
    >
      <header className="flex min-h-14 items-center justify-between gap-2">
        <Button variant="ghost" aria-label="Stop practice" onClick={() => setStopOpen(true)}>✖</Button>
        <div className="flex max-w-48 flex-wrap items-center justify-center gap-2" aria-label={`${session.index + 1} of ${session.items.length}`}>
          {dots}
        </div>
        {speech.supported && <Button variant="ghost" aria-label="Read aloud" onClick={speech.speak}>🔊</Button>}
        <Button variant="ghost" aria-label="Flag question" onClick={() => setFlagOpen(true)}>🚩</Button>
      </header>

      <main ref={mainRef} className="mx-auto flex min-h-0 w-full max-w-3xl items-center justify-center overflow-hidden py-2">
        <div className="w-full">
          <QuestionRenderer item={item} locked={locked} onFeedback={handleFeedback} />
        </div>
      </main>

      <footer className="mx-auto flex min-h-20 w-full max-w-3xl items-center justify-between gap-3">
        <div className="min-h-8 text-lg font-bold text-amber-800" aria-live="polite">
          {feedback === 'wrong' ? 'Try again 💛' : feedback === 'reveal' ? 'Here it is 👉' : feedback === 'correct' ? 'Correct!' : ''}
        </div>
        {answer && (
          <Button onClick={next} className="min-w-32">
            {session.index + 1 === session.items.length ? 'See my stars ⭐' : 'Next →'}
          </Button>
        )}
      </footer>
      <div className="sr-only" aria-live="polite">{liveText}</div>

      <Sheet title="Stop practice?" open={stopOpen || blocker.state === 'blocked'} onClose={keepGoing}>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={keepGoing}>Keep going</Button>
          <Button onClick={stop}>Stop</Button>
        </div>
      </Sheet>
      <Sheet title="Problem with this question?" open={flagOpen} onClose={() => setFlagOpen(false)}>
        <p>Flagging is coming soon.</p>
      </Sheet>
    </div>
  )
}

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
import { copy } from '../../copy/en'
import { FlagSheet } from '../../components/ui/FlagSheet'
import { getChapter } from '../../content/loader'
import { questionDetails } from '../../lib/question'
import type { FlagIssueItem } from '../../lib/flag'
import { Emoji } from '../../components/ui/Emoji'

export function PracticePage() {
  const session = useSessionStore((state) => state.session)
  const sessionAnswer = useSessionStore((state) => state.answer)
  const sessionNext = useSessionStore((state) => state.next)
  const sessionSkip = useSessionStore((state) => state.skip)
  const recordAnswer = useProgressStore((state) => state.recordAnswer)
  const completeSession = useProgressStore((state) => state.completeSession)
  const flag = useProgressStore((state) => state.flag)
  const soundOn = useSettingsStore((state) => state.soundOn)
  const navigate = useNavigate()
  const [locked, setLocked] = useState(false)
  const [feedback, setFeedback] = useState<'idle' | 'wrong' | 'reveal' | 'correct'>('idle')
  const [liveText, setLiveText] = useState('')
  const [answer, setAnswer] = useState<{ firstTry: boolean; attempts: number }>()
  const [stopOpen, setStopOpen] = useState(false)
  const [flagOpen, setFlagOpen] = useState(false)
  const [flagTarget, setFlagTarget] = useState<FlagIssueItem>()
  const [finishAfterFlag, setFinishAfterFlag] = useState(false)
  const nextReadyAt = useRef(0)
  const mainRef = useRef<HTMLElement>(null)
  const lockedTimer = useRef<number | undefined>(undefined)
  // EC-I09: block browser Back while allowing the app's completion navigation.
  const blocker = useBlocker(({ currentLocation, nextLocation, historyAction }) =>
    historyAction === 'POP' && nextLocation.pathname !== currentLocation.pathname,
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
          .find((entry) => entry.textContent?.includes(copy.trueValue))
        button?.click()
      } else if (event.key.toLowerCase() === 'f') {
        const button = Array.from(document.querySelectorAll<HTMLButtonElement>('main button'))
          .find((entry) => entry.textContent?.includes(copy.falseValue))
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

  if (!session) return null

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
      setLiveText(copy.tryAgainFeedback)
      void playTryAgain(soundOn)
      return
    }
    if (status === 'reveal') {
      setFeedback('reveal')
      setLiveText(copy.answerReady)
      return
    }
    setFeedback('correct')
    setAnswer({ firstTry, attempts })
    nextReadyAt.current = Date.now() + 400
    setLiveText(copy.correctFeedback)
    void playCorrect(soundOn)
  }

  const next = () => {
    if (!item || !answer || Date.now() < nextReadyAt.current) return
    const now = Date.now()
    const recorded = { globalId: item.globalId, firstTry: answer.firstTry, attempts: answer.attempts }
    recordAnswer(recorded, now)
    sessionAnswer(recorded)
    if (session.index + 1 >= session.items.length) {
      const answers = [...session.answers.filter((entry) => entry.globalId !== item.globalId), recorded]
      completeSession(answers, Math.max(0, now - session.startedAt), now)
      void playFinish(soundOn)
      // EC-N06: replace the finished session so Back returns to Setup.
      navigate('/result', { replace: true })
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
  const saveFlag = (reason: string) => {
    if (!item) return
    const now = Date.now()
    const details = questionDetails(item)
    const chapter = getChapter(item.chapterId)
    flag(item.globalId, reason, now)
    sessionSkip({
      globalId: item.globalId,
      firstTry: false,
      attempts: 0,
      skipped: true,
    })
    setFlagTarget({
      globalId: item.globalId,
      chapter: chapter?.title ?? item.chapterId,
      prompt: details.prompt,
      answer: details.answer,
      contentHash: session.contentHash,
    })
    setFeedback('idle')
    setAnswer(undefined)
    setLiveText('')
    const updatedSession = useSessionStore.getState().session
    if (updatedSession?.items.length === 0) {
      completeSession(
        updatedSession.answers,
        Math.max(0, now - updatedSession.startedAt),
        now,
      )
      setFinishAfterFlag(true)
    }
  }

  const dots = session.items.map((entry, index) => (
    <span
      key={entry.globalId}
      aria-hidden="true"
      className={`h-3 w-3 rounded-full ${index === session.index ? 'bg-brand-600' : index < session.index ? 'bg-success-500' : 'bg-neutral-300'}`}
    />
  ))
  const progressMaximum = Math.max(1, session.items.length)

  return (
    <div
      className="fixed inset-0 z-10 grid h-dvh overflow-hidden bg-surface-50 px-4 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]"
      style={{ gridTemplateRows: 'auto 1fr auto' }}
    >
      <header className="flex min-h-14 items-center justify-between gap-2">
        <Button variant="ghost" aria-label={copy.stopPracticeLabel} onClick={() => setStopOpen(true)}>
          <Emoji emoji="✖" label="" decorative className="h-6 w-6" />
        </Button>
        <div
          role="progressbar"
          aria-label={copy.questionProgress}
          aria-valuemin={1}
          aria-valuemax={progressMaximum}
          aria-valuenow={Math.min(session.index + 1, progressMaximum)}
          className="flex max-w-48 flex-wrap items-center justify-center gap-2"
        >
          {dots}
        </div>
        {speech.supported && <Button variant="ghost" aria-label={copy.readAloud} onClick={speech.speak}>
          <Emoji emoji="🔊" label="" decorative className="h-6 w-6" />
        </Button>}
        <Button variant="ghost" aria-label={copy.flagQuestion} onClick={() => setFlagOpen(true)}>
          <Emoji emoji="🚩" label="" decorative className="h-6 w-6" />
        </Button>
      </header>

      <main ref={mainRef} className="mx-auto flex min-h-0 w-full max-w-3xl items-center justify-center overflow-hidden py-2">
        {item && (
          <div className="w-full">
            <QuestionRenderer item={item} locked={locked} onFeedback={handleFeedback} />
          </div>
        )}
      </main>

      <footer className="mx-auto flex min-h-20 w-full max-w-3xl items-center justify-between gap-3">
        <div className={`min-h-8 text-lg font-bold ${feedback === 'correct' ? 'text-feedback-correct' : 'text-warning-800'}`} aria-live="polite">
          {feedback === 'wrong' ? (
            <><Emoji emoji="💛" label="" decorative className="mr-1 inline-block h-[1em] w-[1em]" />{copy.tryAgainFeedback}</>
          ) : feedback === 'reveal' ? (
            <>{copy.hereItIs} <Emoji emoji="👉" label="" decorative className="ml-1 inline-block h-[1em] w-[1em]" /></>
          ) : feedback === 'correct' ? copy.correctFeedback : ''}
        </div>
        {item && answer && (
          <Button onClick={next} className="min-w-32">
            {session.index + 1 === session.items.length ? (
              <>{copy.seeMyStars} <Emoji emoji="⭐" label="" decorative className="ml-1 inline-block h-[1em] w-[1em]" /></>
            ) : copy.nextWithArrow}
          </Button>
        )}
      </footer>
      <div className="sr-only" aria-live="polite">{liveText}</div>

      <Sheet title={copy.stopPracticeTitle} open={stopOpen || blocker.state === 'blocked'} onClose={keepGoing}>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={keepGoing}>{copy.keepGoing}</Button>
          <Button onClick={stop}>{copy.stop}</Button>
        </div>
      </Sheet>
      {(flagTarget || item) && (
        <FlagSheet
          key={flagTarget?.globalId ?? item?.globalId}
          item={flagTarget ?? {
            globalId: item?.globalId ?? '',
            chapter: item ? getChapter(item.chapterId)?.title ?? item.chapterId : '',
            ...(item ? questionDetails(item) : { prompt: '', answer: '' }),
            contentHash: session.contentHash,
          }}
          open={flagOpen}
          onClose={() => {
            setFlagOpen(false)
            setFlagTarget(undefined)
            if (finishAfterFlag) {
              setFinishAfterFlag(false)
              navigate('/result', { replace: true })
            }
          }}
          onSave={saveFlag}
        />
      )}
    </div>
  )
}

import { useReducer, useState } from 'react'
import { useBlocker, useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Emoji } from '../../components/ui/Emoji'
import { Sheet } from '../../components/ui/Sheet'
import { copy } from '../../copy/en'
import { getAllChapters, getChapters } from '../../content/loader'
import { deckReducer, deckSummary, createDeckState } from '../../engine/learn'
import { buildSession } from '../../engine/session'
import { mulberry32 } from '../../engine/rng'
import { nowMilliseconds } from '../../lib/date'
import { randomSeed } from '../../lib/randomSeed'
import { playableContentHash } from '../../lib/hash'
import { useSpeech } from '../../hooks/useSpeech'
import { useProgressStore } from '../../store/progress'
import { useSessionStore } from '../../store/session'
import { useSettingsStore } from '../../store/settings'
export function LearnPage() {
  const session = useSessionStore((state) => state.session)
  const start = useSessionStore((state) => state.start)
  const updateLearnDeck = useSessionStore((state) => state.updateLearnDeck)
  const recordCard = useProgressStore((state) => state.recordCard)
  const completeLearnSession = useProgressStore((state) => state.completeLearnSession)
  const progress = useProgressStore((state) => state.items)
  const flags = useProgressStore((state) => state.flags)
  const setLastSetup = useSettingsStore((state) => state.setLastSetup)
  const navigate = useNavigate()
  const [stopOpen, setStopOpen] = useState(false)
  // EC-I09: browser Back is confirmed, but in-app end-screen actions proceed.
  const blocker = useBlocker(({ currentLocation, nextLocation, historyAction }) =>
    historyAction === 'POP' && nextLocation.pathname !== currentLocation.pathname,
  )
  const [deck, dispatch] = useReducer(
    deckReducer,
    session,
    (initialSession) =>
      initialSession?.learnDeck ?? createDeckState(initialSession?.items ?? []),
  )
  const current = deck.items[deck.index]
  const speechItem = current?.type === 'flashcard'
    ? { ...current, front: deck.flipped ? current.back : current.front }
    : undefined
  const speech = useSpeech(speechItem)

  if (!session || session.mode !== 'learn') return null

  const stop = () => {
    setStopOpen(false)
    if (blocker.state === 'blocked') blocker.proceed()
    navigate(`/s/${session.subjectId}/setup?c=${session.chapterSlugs.join(',')}`)
  }
  const keepGoing = () => {
    setStopOpen(false)
    if (blocker.state === 'blocked') blocker.reset()
  }
  const mark = (knew: boolean) => {
    if (!current) return
    const now = nowMilliseconds()
    recordCard(current.globalId, knew, now)
    const action = { type: knew ? 'knew' as const : 'stillLearning' as const }
    const nextDeck = deckReducer(deck, action)
    updateLearnDeck(nextDeck)
    if (nextDeck.finished) {
      completeLearnSession(Math.max(0, now - session.startedAt), now)
    }
    dispatch(action)
  }
  const flip = () => {
    const nextDeck = deckReducer(deck, { type: 'flip' })
    updateLearnDeck(nextDeck)
    dispatch({ type: 'flip' })
  }
  const practiseThese = () => {
    const chapters = getChapters(session.subjectId).filter((chapter) =>
      session.chapterSlugs.includes(chapter.id.split('/')[1] ?? chapter.id),
    )
    const seed = randomSeed()
    const practice = buildSession({
      chapters,
      categories: 'mix',
      count: 10,
      mode: 'practice',
      progress,
      flags,
      rng: mulberry32(seed),
      now: nowMilliseconds(),
      seed,
      includeDrafts: import.meta.env.DEV,
      subjectId: session.subjectId,
      contentHash: playableContentHash(getAllChapters(), import.meta.env.DEV),
    })
    setLastSetup({
      subjectId: session.subjectId,
      chapterSlugs: session.chapterSlugs,
      mode: 'practice',
      categoryMode: 'mix',
      categories: [],
      count: practice.items.length,
    })
    start(practice)
    navigate('/play')
  }

  const summary = deckSummary(deck)
  return (
    <div
      className="fixed inset-0 z-10 grid h-dvh overflow-hidden bg-surface-50 px-3 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]"
      style={{ gridTemplateRows: 'auto minmax(0, 1fr) auto' }}
    >
      <header className="mx-auto flex min-h-14 w-full max-w-3xl items-center justify-between gap-3">
        <Button variant="ghost" aria-label={copy.stopLearnLabel} onClick={() => setStopOpen(true)}>
          <Emoji emoji="✖" label="" decorative className="h-6 w-6" />
        </Button>
        <p className="font-bold" aria-label={deck.finished ? copy.learnSummary(summary.knew, summary.total) : copy.learnCardCount(deck.total)}>
          {deck.finished
            ? (
                <>
                  {copy.learnSummary(summary.knew, summary.total)}
                  <Emoji emoji="🎉" label="" decorative className="ml-1 inline-block h-[1em] w-[1em]" />
                </>
              )
            : copy.learnProgress(deck.total - deck.items.length + deck.index + 1, deck.total)}
        </p>
        {speech.supported && (
          <Button variant="ghost" aria-label={copy.readAloud} onClick={speech.speak}>
            <Emoji emoji="🔊" label="" decorative className="h-6 w-6" />
          </Button>
        )}
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-3xl items-center justify-center overflow-hidden py-1">
        {deck.finished ? (
          <section className="flex w-full flex-col items-center gap-4 text-center" aria-live="polite">
            <h1 className="text-2xl font-bold text-brand-800 sm:text-4xl">
              {copy.learnSummary(summary.knew, summary.total)}
              <Emoji emoji="🎉" label="" decorative className="ml-1 inline-block h-[1em] w-[1em]" />
            </h1>
            <Button className="w-full max-w-md" onClick={practiseThese}>
              <Emoji emoji="🎯" label="" decorative className="mr-1 inline-block h-[1em] w-[1em]" />
              {copy.practiseTheseNow}
            </Button>
            <Button variant="secondary" className="w-full max-w-md" onClick={() => navigate('/')}>
              <Emoji emoji="🏠" label="" decorative className="mr-1 inline-block h-[1em] w-[1em]" />
              {copy.home}
            </Button>
          </section>
        ) : current?.type === 'flashcard' ? (
          <div className="flex h-full max-h-[min(64dvh,30rem)] min-h-48 w-full items-center justify-center perspective-distant">
            <button
              type="button"
              aria-label={copy.tapToFlip}
              onClick={flip}
              className="relative h-full w-full overflow-hidden rounded-3xl border-4 border-brand-200 bg-white p-4 text-center shadow-lg touch-manipulation select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
            >
              <span className={`absolute inset-0 transform-3d transition-transform duration-500 ${deck.flipped ? 'rotate-y-180' : ''} motion-reduce:transform-none motion-reduce:transition-none`}>
                <span className={`absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 transition-opacity duration-300 motion-reduce:duration-150 motion-reduce:rotate-y-0 ${deck.flipped ? 'opacity-0 motion-reduce:opacity-0' : 'opacity-100 motion-reduce:opacity-100'} backface-hidden`}>
                  {current.image && (
                    <Emoji emoji={current.image} label={current.front} decorative className="max-h-24 max-w-full object-contain" />
                  )}
                  <span className="break-words text-2xl font-bold sm:text-4xl">{current.front}</span>
                  <span className="text-sm font-bold text-brand-700">{copy.tapToFlip}</span>
                </span>
                <span className={`absolute inset-0 flex items-center justify-center break-words p-4 text-2xl font-bold text-wrap-balance transition-opacity duration-300 motion-reduce:duration-150 sm:text-4xl motion-reduce:rotate-y-0 ${deck.flipped ? 'rotate-y-180 opacity-100 motion-reduce:opacity-100' : 'rotate-y-180 opacity-0 motion-reduce:opacity-0'} backface-hidden`}>
                  <span className="flex flex-col items-center gap-3">
                    <span>{current.back}</span>
                    <span className="text-sm font-bold text-brand-700">{copy.tapToFlip}</span>
                  </span>
                </span>
              </span>
            </button>
          </div>
        ) : (
          <p role="status">{copy.emptyLearnDeck}</p>
        )}
      </main>

      <footer className="mx-auto flex min-h-16 w-full max-w-3xl items-center justify-center gap-3">
        {!deck.finished && deck.flipped && (
          <div className="grid w-full grid-cols-2 gap-3">
            <Button className="min-w-0 px-2" onClick={() => mark(true)}>
              <Emoji emoji="😊" label="" decorative className="mr-1 inline-block h-[1em] w-[1em]" />
              {copy.knewIt}
            </Button>
            <Button variant="secondary" className="min-w-0 px-2" onClick={() => mark(false)}>
              <Emoji emoji="🤔" label="" decorative className="mr-1 inline-block h-[1em] w-[1em]" />
              {copy.stillLearning}
            </Button>
          </div>
        )}
      </footer>

      <Sheet title={copy.stopLearnTitle} open={stopOpen || blocker.state === 'blocked'} onClose={keepGoing}>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={keepGoing}>{copy.keepGoing}</Button>
          <Button onClick={stop}>{copy.stop}</Button>
        </div>
      </Sheet>
    </div>
  )
}

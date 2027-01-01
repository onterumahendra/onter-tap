import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { copy } from '../../copy/en'
import { getAllChapters, getChapters } from '../../content/loader'
import { buildMistakesSession, buildSession } from '../../engine/session'
import { firstTryCount, sessionStars } from '../../engine/scoring'
import { mulberry32 } from '../../engine/rng'
import { nowMilliseconds, localDayKey } from '../../lib/date'
import { playableContentHash } from '../../lib/hash'
import { randomSeed } from '../../lib/randomSeed'
import { questionDetails } from '../../lib/question'
import { useSpeech } from '../../hooks/useSpeech'
import { useProgressStore } from '../../store/progress'
import { useSessionStore } from '../../store/session'
import { useSettingsStore } from '../../store/settings'
import type { SessionItem } from '../../engine/types'
import { Emoji } from '../../components/ui/Emoji'

function MistakeRow({ item }: { item: SessionItem }) {
  const details = questionDetails(item)
  const speech = useSpeech(item, copy.correctAnswerSpeech(details.prompt, details.answer))
  return (
    <li className="flex min-w-0 items-center gap-2 border-b border-neutral-200 py-1 text-xs sm:text-sm">
      <span className="min-w-0 flex-1 truncate">{details.prompt}</span>
      <span className="min-w-0 max-w-[42%] truncate font-bold text-success-800">
        {copy.answerLabel(details.answer)}
      </span>
      {speech.supported && (
        <button
          type="button"
          className="min-h-14 min-w-14 shrink-0 rounded-xl font-bold touch-manipulation select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
          aria-label={copy.readAloud}
          onClick={speech.speak}
        >
          <Emoji emoji="🔊" label="" decorative className="h-6 w-6" />
        </button>
      )}
    </li>
  )
}

export function ResultPage() {
  const lastResult = useProgressStore((state) => state.lastResult)
  const days = useProgressStore((state) => state.days)
  const progress = useProgressStore((state) => state.items)
  const flags = useProgressStore((state) => state.flags)
  const session = useSessionStore((state) => state.session)
  const start = useSessionStore((state) => state.start)
  const lastSetup = useSettingsStore((state) => state.lastSetup)
  const setLastSetup = useSettingsStore((state) => state.setLastSetup)
  const navigate = useNavigate()
  const answers = lastResult?.answers ?? []
  const scored = answers.filter((answer) => !answer.skipped)
  const correct = firstTryCount(answers)
  const stars = sessionStars(answers)
  const itemMap = useMemo(
    () => new Map(session?.items.map((item) => [item.globalId, item]) ?? []),
    [session?.items],
  )
  const mistakes = answers
    .filter((answer) => !answer.skipped && !answer.firstTry)
    .map((answer) => itemMap.get(answer.globalId))
    .filter((item): item is SessionItem => item !== undefined)
  const day = days[localDayKey(new Date())]
  const summaryText = `${copy.resultMessage(correct, scored.length)} ${copy.stars(stars)}`
  const summarySpeech = useSpeech(
    mistakes[0],
    mistakes.length > 0
      ? `${summaryText} ${mistakes.slice(0, 5).map((item) => {
          const details = questionDetails(item)
          return copy.correctAnswerSpeech(details.prompt, details.answer)
        }).join(' ')}`
      : summaryText,
  )

  if (!lastResult || !session || session.mode !== 'practice') return null

  const selectedSetup = lastSetup?.subjectId === session.subjectId
    ? lastSetup
    : {
        subjectId: session.subjectId,
        chapterSlugs: session.chapterSlugs,
        mode: 'practice' as const,
        categoryMode: 'mix' as const,
        categories: [],
        count: session.items.length,
      }
  const chapters = getChapters(selectedSetup.subjectId).filter((chapter) =>
    selectedSetup.chapterSlugs.includes(chapter.id.split('/')[1] ?? chapter.id),
  )
  const newSession = (mistakesOnly: boolean) => {
    const seed = randomSeed()
    const common = {
      chapters,
      mode: 'practice' as const,
      progress,
      flags,
      rng: mulberry32(seed),
      now: nowMilliseconds(),
      seed,
      includeDrafts: import.meta.env.DEV,
      subjectId: selectedSetup.subjectId,
      contentHash: playableContentHash(getAllChapters(), import.meta.env.DEV),
    }
    const nextSession = mistakesOnly
      ? buildMistakesSession(answers, { ...common, count: 'all', categories: 'mix' })
      : buildSession({
          ...common,
          categories: selectedSetup.categoryMode === 'mix' ? 'mix' : selectedSetup.categories,
          count: selectedSetup.count === 'all'
            ? 'all'
            : Math.min(selectedSetup.count, session.items.length),
        })
    if (!nextSession) return
    start(nextSession)
    setLastSetup({
      ...selectedSetup,
      mode: 'practice',
      count: nextSession.items.length,
    })
    navigate('/play', { replace: true })
  }
  const moreCount = Math.max(0, mistakes.length - 5)

  return (
    <div
      className="fixed inset-0 z-10 grid h-dvh overflow-hidden bg-surface-50 px-3 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]"
      style={{ gridTemplateRows: 'auto auto minmax(0, 1fr) auto' }}
    >
      <header className="mx-auto flex min-h-12 w-full max-w-3xl items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-brand-800 sm:text-2xl">{copy.resultTitle}</h1>
        {summarySpeech.supported && (
          <Button variant="ghost" aria-label={copy.readAloud} onClick={summarySpeech.speak}>
            <Emoji emoji="🔊" label="" decorative className="h-6 w-6" />
          </Button>
        )}
      </header>

      <section className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <p className="text-3xl leading-none sm:text-4xl" role="img" aria-label={copy.starsLabel(stars)}>
          {Array.from({ length: stars }, (_, index) => (
            <Emoji key={index} emoji="⭐" label="" decorative className="inline-block h-[1em] w-[1em]" />
          ))}
        </p>
        <p className="text-sm font-bold sm:text-base">{copy.resultMessage(correct, scored.length)}</p>
        <p className="font-bold text-warning-800">
          {copy.stars(stars)}
          <Emoji emoji="⭐" label="" decorative className="ml-1 inline-block h-[1em] w-[1em]" />
        </p>
        {(day?.ms ?? 0) >= 20 * 60 * 1000 && (
          <p className="w-full text-xs font-bold text-success-800">
            {copy.breakNote}
            <Emoji emoji="🌳" label="" decorative className="ml-1 inline-block h-[1em] w-[1em]" />
          </p>
        )}
      </section>

      <main className="mx-auto flex min-h-0 w-full max-w-3xl flex-col overflow-hidden">
        {mistakes.length > 0 ? (
          <>
            <h2 className="sr-only">{copy.mistakesToPractise}</h2>
            <ul className="result-mistakes min-h-0 flex-1 overflow-hidden">
              {mistakes.slice(0, 5).map((item) => (
                <MistakeRow key={item.globalId} item={item} />
              ))}
            </ul>
            {moreCount > 0 && <p className="result-full-more shrink-0 text-center text-xs">{copy.moreMistakes(moreCount)}</p>}
            {mistakes.length > 2 && (
              <p className="result-short-more hidden shrink-0 text-center text-xs">
                {copy.moreMistakes(mistakes.length - 2)}
              </p>
            )}
          </>
        ) : (
          <p className="m-auto text-center text-sm">{copy.noMistakes}</p>
        )}
      </main>

      <footer className="mx-auto grid w-full max-w-3xl grid-cols-3 gap-2 py-1">
        <Button className="min-w-0 px-1 text-xs sm:text-sm" onClick={() => newSession(false)}>
          <Emoji emoji="🔁" label="" decorative className="mr-1 inline-block h-[1em] w-[1em]" />
          {copy.practiseAgain}
        </Button>
        {mistakes.length > 0 && (
          <Button variant="secondary" className="min-w-0 px-1 text-xs sm:text-sm" onClick={() => newSession(true)}>
            <Emoji emoji="🎯" label="" decorative className="mr-1 inline-block h-[1em] w-[1em]" />
            {copy.practiseMistakes}
          </Button>
        )}
        <Button variant="ghost" className="min-w-0 px-1 text-xs sm:text-sm" onClick={() => navigate('/')}>
          <Emoji emoji="🏠" label="" decorative className="mr-1 inline-block h-[1em] w-[1em]" />
          {copy.home}
        </Button>
      </footer>
    </div>
  )
}

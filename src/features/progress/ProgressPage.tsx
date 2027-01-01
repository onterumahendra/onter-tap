import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '../../components/ui/Button'
import { InlineNotice } from '../../components/ui/InlineNotice'
import { Sheet } from '../../components/ui/Sheet'
import { copy } from '../../copy/en'
import { getAllChapters } from '../../content/loader'
import { generateFromWordBank } from '../../engine/wordbank'
import type { SessionItem } from '../../engine/types'
import { buildPool } from '../../engine/pool'
import { materialise } from '../../engine/materialise'
import { mulberry32 } from '../../engine/rng'
import { streak, weekRange } from '../../lib/date'
import { buildIssueUrl, type FlagIssueItem } from '../../lib/flag'
import { playableContentHash } from '../../lib/hash'
import { questionDetails } from '../../lib/question'
import { useSpeech } from '../../hooks/useSpeech'
import { useProgressStore } from '../../store/progress'
import { safeStorageStatus } from '../../store/safeStorage'
import { Emoji } from '../../components/ui/Emoji'
import { HomeLink } from '../../components/ui/HomeLink'

interface ProgressEntry {
  globalId: string
  chapterId: string
  chapterName: string
  item: SessionItem
  seen: number
  correct: number
  wrong: number
  lastSeenAt: number
}

function isOnline(): boolean {
  return navigator.onLine
}

export function ProgressPage() {
  const items = useProgressStore((state) => state.items)
  const days = useProgressStore((state) => state.days)
  const flags = useProgressStore((state) => state.flags)
  const totalStars = useProgressStore((state) => state.totalStars)
  const unflag = useProgressStore((state) => state.unflag)
  const markReported = useProgressStore((state) => state.markReported)
  const reset = useProgressStore((state) => state.reset)
  const [resetStep, setResetStep] = useState<0 | 1>()
  const [online, setOnline] = useState(isOnline)
  const chapters = useMemo(() => getAllChapters(), [])
  const contentHash = playableContentHash(chapters, import.meta.env.DEV)

  const knownEntries = useMemo(() => {
    const known = new Map<string, { chapterId: string; chapterName: string; item: SessionItem }>()
    for (const chapter of chapters) {
      for (const entry of buildPool([chapter], {
        categories: 'mix',
        includeDrafts: import.meta.env.DEV,
      })) {
        known.set(entry.globalId, {
          chapterId: chapter.id,
          chapterName: chapter.title,
          item: materialise(entry, mulberry32(0)),
        })
      }
      const generatedCards = generateFromWordBank(chapter).flashcards
      for (const card of [...chapter.flashcards, ...generatedCards]) {
        if (!import.meta.env.DEV && (card.status ?? chapter.status) === 'draft') continue
        const globalId = `${chapter.id}#${card.id}`
        known.set(globalId, {
          chapterId: chapter.id,
          chapterName: chapter.title,
          item: {
            globalId,
            category: 'trueFalse',
            concepts: [],
            chapterId: chapter.id,
            type: 'flashcard',
            front: card.front,
            back: card.back,
            image: card.image,
          },
        })
      }
    }
    return known
  }, [chapters])

  const entries: ProgressEntry[] = Object.entries(items).flatMap(([globalId, progress]) => {
    const known = knownEntries.get(globalId)
    if (!known) return []
    return [{
      globalId,
      ...known,
      seen: progress.seen,
      correct: progress.correct,
      wrong: progress.wrong,
      lastSeenAt: progress.lastSeenAt,
    }]
  })
  const chaptersStats = chapters.map((chapter) => {
    const chapterEntries = entries.filter((entry) => entry.chapterId === chapter.id)
    const seen = chapterEntries.reduce((sum, entry) => sum + entry.seen, 0)
    const correct = chapterEntries.reduce((sum, entry) => sum + entry.correct, 0)
    return {
      id: chapter.id,
      title: chapter.title,
      seen,
      percent: seen === 0 ? 0 : Math.round((correct / seen) * 100),
    }
  })
  const needy = entries
    .filter((entry) => entry.wrong > entry.correct)
    .sort((left, right) =>
      (right.wrong - right.correct) - (left.wrong - left.correct) ||
      right.lastSeenAt - left.lastSeenAt,
    )
    .slice(0, 10)
  const seen = entries.reduce((sum, entry) => sum + entry.seen, 0)
  const correct = entries.reduce((sum, entry) => sum + entry.correct, 0)
  const accuracy = seen === 0 ? 0 : Math.round((correct / seen) * 100)
  const today = new Date()
  const { start, end } = weekRange(today)
  const sessionsThisWeek = Object.entries(days).reduce(
    (sum, [key, value]) => sum + (key >= start && key <= end ? value.sessions : 0),
    0,
  )
  const progressSpeech = useSpeech(
    undefined,
    `${copy.progressStars}: ${totalStars}. ${copy.currentStreak}: ${streak(days, today)}. ${copy.sessionsThisWeek}: ${sessionsThisWeek}. ${copy.firstTryAccuracy}: ${accuracy}%.`,
  )
  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine)
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    return () => {
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
    }
  }, [])

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-4">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-brand-700">{copy.progress}</h1>
        <HomeLink />
        {progressSpeech.supported && (
          <Button variant="ghost" aria-label={copy.readAloud} onClick={progressSpeech.speak}>
            <Emoji emoji="🔊" label="" decorative className="h-6 w-6" />
          </Button>
        )}
      </header>
      {!safeStorageStatus.isPersistent && (
        <div className="mb-4"><InlineNotice>{copy.storageWarning}</InlineNotice></div>
      )}

      <section aria-label={copy.progressSummary} className="mb-6 grid grid-cols-2 gap-3">
        <SummaryCard
          label={copy.progressStars}
          value={<><Emoji emoji="⭐" label="" decorative className="mr-1 inline-block h-[1em] w-[1em]" />{totalStars}</>}
        />
        <SummaryCard label={copy.currentStreak} value={copy.streakDays(streak(days, today))} />
        <SummaryCard label={copy.sessionsThisWeek} value={String(sessionsThisWeek)} />
        <SummaryCard label={copy.firstTryAccuracy} value={`${accuracy}%`} />
      </section>

      <section className="mb-6">
        <h2 className="mb-3 text-xl font-bold">{copy.chapterAccuracy}</h2>
        <div className="space-y-3">
          {chaptersStats.map((chapter) => (
            <div key={chapter.id} className="rounded-2xl border border-neutral-200 bg-white p-3">
              <div className="mb-1 flex justify-between gap-2 text-sm font-bold">
                <span>{chapter.title}</span>
                <span>{copy.accuracy(chapter.percent)}</span>
              </div>
              <div
                role="progressbar"
                aria-label={copy.chapterAccuracyAria(chapter.title)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={chapter.percent}
                className="h-3 overflow-hidden rounded-full bg-neutral-200"
              >
                <div className="h-full bg-success-600" style={{ width: `${chapter.percent}%` }} />
              </div>
              <p className="mt-1 text-xs text-neutral-700">{copy.questionsSeen(chapter.seen)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-xl font-bold">{copy.needsPractice}</h2>
        {needy.length === 0 ? (
          <p>{copy.noNeedsPractice}</p>
        ) : (
          <ol className="space-y-2">
            {needy.map((entry) => (
              <li key={entry.globalId} className="rounded-2xl border border-neutral-200 bg-white p-3">
                <p className="font-bold">{questionDetails(entry.item).prompt}</p>
                <p className="text-sm text-neutral-700">{entry.chapterName}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-xl font-bold">{copy.flaggedQuestions}</h2>
        {Object.keys(flags).filter((globalId) => knownEntries.has(globalId)).length === 0 ? (
          <p>{copy.noFlaggedQuestions}</p>
        ) : (
          <ul className="space-y-2">
            {Object.entries(flags).flatMap(([globalId, flag]) => {
              const known = knownEntries.get(globalId)
              if (!known) return []
              const details = questionDetails(known.item)
              const issue: FlagIssueItem = {
                globalId,
                chapter: known.chapterName,
                prompt: details.prompt,
                answer: details.answer,
                contentHash,
              }
              return (
                <li key={globalId} className="rounded-2xl border border-neutral-200 bg-white p-3">
                  <p className="font-bold">{details.prompt}</p>
                  <p className="text-sm text-neutral-700">{known.chapterName} · {flag.reason}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => unflag(globalId)}>{copy.unflag}</Button>
                    {online ? (
                      <a
                        className="inline-flex min-h-14 items-center rounded-2xl border-2 border-brand-700 bg-brand-600 px-4 py-3 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
                        href={buildIssueUrl(issue, flag.reason)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => markReported(globalId)}
                      >
                        {copy.reportGitHub}
                      </a>
                    ) : (
                      <div>
                        <Button disabled>{copy.reportGitHub}</Button>
                        <p className="text-sm">{copy.reportLater}</p>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <Button variant="secondary" onClick={() => setResetStep(0)}>{copy.resetProgress}</Button>
      <Sheet
        title={copy.resetProgress}
        open={resetStep !== undefined}
        onClose={() => setResetStep(undefined)}
      >
        {resetStep === 0 ? (
          <div className="space-y-3">
            <p>{copy.resetQuestion}</p>
            <Button onClick={() => setResetStep(1)}>{copy.resetContinue}</Button>
          </div>
        ) : resetStep === 1 ? (
          <div className="space-y-3">
            <p>{copy.resetWarning}</p>
            <Button
              onClick={() => {
                // EC-P07: progress reset intentionally leaves settings in their own store.
                reset()
                setResetStep(undefined)
              }}
            >
              {copy.resetConfirm}
            </Button>
          </div>
        ) : null}
      </Sheet>
    </div>
  )
}

function SummaryCard({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-3">
      <p className="text-sm text-neutral-700">{label}</p>
      <p className="text-xl font-bold">{value}</p>
    </div>
  )
}

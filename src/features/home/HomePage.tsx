import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { copy } from '../../copy/en'
import onterTapLogo from '../../../scripts/assets/onter-tap-logo.png'
import { getAllChapters, getChapters, getSubjects } from '../../content/loader'
import { randomSeed } from '../../lib/randomSeed'
import { nowMilliseconds } from '../../lib/date'
import { playableContentHash } from '../../lib/hash'
import { buildPool } from '../../engine/pool'
import { buildLearnSession, buildSession, countLearnCards } from '../../engine/session'
import { mulberry32 } from '../../engine/rng'
import { useSettingsStore } from '../../store/settings'
import { useProgressStore } from '../../store/progress'
import { safeStorageStatus } from '../../store/safeStorage'
import { useSessionStore } from '../../store/session'
import { Button } from '../../components/ui/Button'
import { Emoji } from '../../components/ui/Emoji'
import { InlineNotice } from '../../components/ui/InlineNotice'
import { StarCount } from '../../components/ui/StarCount'

export function HomePage() {
  const [online, setOnline] = useState(() => navigator.onLine)
  const navigate = useNavigate()
  const totalStars = useProgressStore((state) => state.totalStars)
  const flags = useProgressStore((state) => state.flags)
  const soundOn = useSettingsStore((state) => state.soundOn)
  const setSound = useSettingsStore((state) => state.setSound)
  const lastSetup = useSettingsStore((state) => state.lastSetup)
  const setLastSetup = useSettingsStore((state) => state.setLastSetup)
  const discardMessage = useSessionStore((state) => state.discardMessage)
  const clearDiscardMessage = useSessionStore((state) => state.clearDiscardMessage)
  const start = useSessionStore((state) => state.start)
  const subjects = getSubjects()

  // EC-W02: keep the Home notice in sync with browser connectivity events.
  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine)
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    return () => {
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
    }
  }, [])

  const validContinue = lastSetup
    ? (() => {
        const chapters = getChapters(lastSetup.subjectId).filter((chapter) =>
          lastSetup.chapterSlugs.includes(chapter.id.split('/')[1] ?? chapter.id),
        )
        if (chapters.length === 0) return undefined
        const pool = buildPool(chapters, {
          categories: lastSetup.categoryMode === 'mix' ? 'mix' : lastSetup.categories,
          flags,
          includeDrafts: import.meta.env.DEV,
        })
        return {
          chapters,
          pool,
          flashcardCount: countLearnCards(chapters, import.meta.env.DEV),
        }
      })()
    : undefined

  const continueSession = () => {
    if (!lastSetup || !validContinue) return
    const seed = randomSeed()
    const available = lastSetup.mode === 'learn'
      ? validContinue.flashcardCount
      : validContinue.pool.length
    const count: number | 'all' = lastSetup.count === 'all'
      ? 'all'
      : Math.min(lastSetup.count, available)
    const sessionInput = {
      chapters: validContinue.chapters,
      count,
      rng: mulberry32(seed),
      now: nowMilliseconds(),
      seed,
      includeDrafts: import.meta.env.DEV,
      subjectId: lastSetup.subjectId,
      contentHash: playableContentHash(getAllChapters(), import.meta.env.DEV),
      progress: useProgressStore.getState().items,
    }
    const session = lastSetup.mode === 'learn'
      ? buildLearnSession(sessionInput)
      : buildSession({
          ...sessionInput,
          categories: lastSetup.categoryMode === 'mix' ? 'mix' : lastSetup.categories,
          mode: 'practice',
          flags,
        })
    setLastSetup({ ...lastSetup, count })
    start(session)
    navigate(lastSetup.mode === 'learn' ? '/learn' : '/play')
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-4">
      <header className="mb-6 flex items-center justify-between gap-2">
        <div>
          <h1>
            <img className="h-12 w-12" src={onterTapLogo} alt={copy.appName} />
          </h1>
          <p className="text-sm">{copy.tagline}</p>
        </div>
        <div className="flex items-center">
          <StarCount count={totalStars} />
          <Button
            variant="ghost"
            aria-pressed={soundOn}
            aria-label={soundOn ? copy.soundOn : copy.soundOff}
            onClick={() => setSound(!soundOn)}
          >
            <Emoji emoji="🔊" label={copy.readAloud} decorative className="h-6 w-6" />
          </Button>
          <Link className="min-h-14 min-w-14 rounded-2xl px-3 py-4 text-center font-bold" to="/progress" aria-label={copy.progress}>
            <Emoji emoji="📊" label={copy.progress} decorative className="h-6 w-6" />
          </Link>
        </div>
      </header>

      {!safeStorageStatus.isPersistent && <InlineNotice>{copy.storageWarning}</InlineNotice>}
      {!online && (
        <InlineNotice>
          {copy.offline}
          <Emoji emoji="✨" label="" decorative className="ml-1 inline-block h-[1em] w-[1em]" />
        </InlineNotice>
      )}
      {discardMessage && (
        <div className="mb-4">
          <InlineNotice>
            {discardMessage}
            <button type="button" className="ml-2 min-h-14 underline" onClick={clearDiscardMessage}>{copy.dismiss}</button>
          </InlineNotice>
        </div>
      )}

      {validContinue && lastSetup && (
        <button
          type="button"
          onClick={continueSession}
          className="mb-6 min-h-14 w-full rounded-3xl border-2 border-brand-300 bg-brand-50 px-4 py-3 text-left font-bold touch-manipulation select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
        >
          <Emoji emoji="▶" label="" decorative className="mr-1 inline-block h-[1em] w-[1em] align-[-0.12em]" />
          {copy.continueLabel}: {validContinue.chapters.map((chapter) => chapter.title).join(', ')} · {lastSetup.mode === 'learn' ? copy.learn : lastSetup.categoryMode === 'mix' ? copy.mix : copy.choose} · {lastSetup.count === 'all' ? copy.all : lastSetup.count}
        </button>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {subjects.map((subject) => (
          <Link
            key={subject.id}
            to={`/s/${subject.id}`}
            className="min-h-32 rounded-3xl border-2 border-neutral-200 bg-white p-5 text-center font-bold shadow-sm touch-manipulation select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
          >
            <Emoji emoji={subject.emoji} label={subject.title} decorative className="mx-auto mb-2 h-12 w-12" />
            <span className="block text-xl">{subject.title}</span>
            <span className="mt-1 block text-sm font-normal text-neutral-600">
              {copy.chaptersCount(getChapters(subject.id).length)}
            </span>
          </Link>
        ))}
      </div>
      <footer className="mt-8 text-center">
        <Link className="inline-flex min-h-14 items-center rounded-2xl px-4 font-bold" to="/about">{copy.about}</Link>
      </footer>
    </div>
  )
}

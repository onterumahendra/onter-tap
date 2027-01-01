import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { CATEGORIES, type Category } from '../../content/schema'
import { getAllChapters, getChapters, getSubjects } from '../../content/loader'
import { buildPool, countByCategory } from '../../engine/pool'
import { allowedCounts, availableCount, buildLearnSession, buildSession, countLearnCards } from '../../engine/session'
import { mulberry32 } from '../../engine/rng'
import { randomSeed } from '../../lib/randomSeed'
import { nowMilliseconds } from '../../lib/date'
import { playableContentHash } from '../../lib/hash'
import { useSettingsStore } from '../../store/settings'
import { useProgressStore } from '../../store/progress'
import { useSessionStore } from '../../store/session'
import { copy } from '../../copy/en'
import { Button } from '../../components/ui/Button'
import { InlineNotice } from '../../components/ui/InlineNotice'
import { StickyActionBar } from '../../components/ui/StickyActionBar'
import { ToggleChip } from '../../components/ui/ToggleChip'
import { Emoji } from '../../components/ui/Emoji'
import { HomeLink } from '../../components/ui/HomeLink'

const categoryLabels: Record<Category, string> = {
  trueFalse: copy.categoryLabels.trueFalse,
  fillBlanks: copy.categoryLabels.fillBlanks,
  chooseAnswer: copy.categoryLabels.chooseAnswer,
  pickPicture: copy.categoryLabels.pickPicture,
  oneWord: copy.categoryLabels.oneWord,
  opposites: copy.categoryLabels.opposites,
  meanings: copy.categoryLabels.meanings,
  match: copy.categoryLabels.match,
  goodOrBad: copy.categoryLabels.goodOrBad,
  sortIt: copy.categoryLabels.sortIt,
  whoSaid: copy.categoryLabels.whoSaid,
  changeWord: copy.categoryLabels.changeWord,
}

export function SetupPage() {
  const { subjectId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const subject = getSubjects().find((entry) => entry.id === subjectId)
  const subjectChapters = getChapters(subjectId)
  const slugs = (searchParams.get('c') ?? '').split(',').filter(Boolean)
  const chapters = subjectChapters.filter((chapter) =>
    slugs.includes(chapter.id.split('/')[1] ?? chapter.id),
  )
  const lastSetup = useSettingsStore((state) => state.lastSetup)
  const setLastSetup = useSettingsStore((state) => state.setLastSetup)
  const progress = useProgressStore((state) => state.items)
  const flags = useProgressStore((state) => state.flags)
  const start = useSessionStore((state) => state.start)
  const flashcardCount = countLearnCards(chapters, import.meta.env.DEV)
  const [mode, setMode] = useState<'practice' | 'learn'>(
    lastSetup?.subjectId === subjectId &&
    (lastSetup.mode !== 'learn' || flashcardCount > 0)
      ? lastSetup.mode
      : 'practice',
  )
  const [categoryMode, setCategoryMode] = useState<'mix' | 'choose'>(
    lastSetup?.subjectId === subjectId ? lastSetup.categoryMode : 'mix',
  )
  const [selectedCategories, setSelectedCategories] = useState<Category[]>(
    lastSetup?.subjectId === subjectId ? lastSetup.categories : [],
  )
  const pool = buildPool(chapters, {
    categories: categoryMode === 'mix'
      ? 'mix'
      : selectedCategories,
    flags,
    includeDrafts: import.meta.env.DEV,
  })
  const categoryCounts = countByCategory(buildPool(chapters, {
    categories: 'mix',
    flags,
    includeDrafts: import.meta.env.DEV,
  }))
  const visibleCategories = CATEGORIES.filter(
    (category) => (categoryCounts[category] ?? 0) > 0,
  )
  const available = mode === 'learn'
    ? flashcardCount
    : availableCount(pool)
  const allowed = allowedCounts(available)
  const [count, setCount] = useState<number | 'all'>(() => {
    if (available === 0) return 'all'
    const requested =
      lastSetup?.subjectId === subjectId
        ? lastSetup.count
        : 10
    if (requested === 'all') return available < 5 ? 'all' : 'all'
    return Math.min(requested, available)
  })

  useEffect(() => {
    if (subject && chapters.length === 0) {
      navigate(`/s/${subjectId}`, { replace: true, state: { invalidSetup: copy.invalidSetup } })
    }
  }, [subject, chapters.length, navigate, subjectId])

  const effectiveCount = typeof count === 'number' && count > available
    ? available
    : count

  if (!subject) return null
  if (chapters.length === 0) return null

  const disabledStart =
    mode === 'practice' && (
      available === 0 ||
      (categoryMode === 'choose' && selectedCategories.length === 0)
    )
  const toggleCategory = (category: Category) =>
    setSelectedCategories((current) =>
      current.includes(category)
        ? current.filter((entry) => entry !== category)
        : [...current, category],
    )
  const handleStart = () => {
    if (disabledStart) return
    const seed = randomSeed()
    const finalCount = mode === 'learn'
      ? (effectiveCount === 'all' ? 'all' : Math.min(effectiveCount, flashcardCount))
      : effectiveCount
    const sessionInput = {
      chapters,
      count: finalCount,
      progress,
      rng: mulberry32(seed),
      now: nowMilliseconds(),
      seed,
      includeDrafts: import.meta.env.DEV,
      subjectId,
      contentHash: playableContentHash(getAllChapters(), import.meta.env.DEV),
    }
    const session = mode === 'learn'
      ? buildLearnSession(sessionInput)
      : buildSession({
          ...sessionInput,
          categories: categoryMode === 'mix' ? 'mix' : selectedCategories,
          mode,
          flags,
        })
    setLastSetup({
      subjectId,
      chapterSlugs: slugs,
      mode,
      categoryMode,
      categories: selectedCategories,
      count: finalCount,
    })
    start(session)
    navigate(mode === 'learn' ? '/learn' : '/play')
  }

  return (
    <div className="pb-32">
      <header className="mb-4 flex flex-nowrap items-center justify-between gap-3">
        <h1 className="min-w-0 flex-1 text-2xl font-bold leading-tight text-brand-700 sm:text-3xl">
          {subject.title}
        </h1>
        <HomeLink compactOnMobile />
      </header>
      <div className="mb-6 flex flex-wrap gap-2">
        {chapters.map((chapter) => (
          <span key={chapter.id} className="min-h-14 rounded-2xl border border-neutral-300 bg-white px-3 py-4">
            {chapter.title}
          </span>
        ))}
        <Link className="min-h-14 rounded-2xl px-3 py-4 font-bold text-brand-700 underline decoration-2 underline-offset-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300" to={`/s/${subjectId}?c=${slugs.join(',')}`}>
          {copy.change}
        </Link>
      </div>

      <section className="mb-6">
        <h2 className="mb-2 text-xl font-bold">{copy.mode}</h2>
        <div className="flex flex-wrap gap-2">
          <ToggleChip pressed={mode === 'practice'} onClick={() => setMode('practice')}>
            <Emoji emoji="🎯" label="" decorative className="mr-1 inline-block h-[1em] w-[1em] align-[-0.12em]" />
            {copy.practice}
          </ToggleChip>
          <ToggleChip pressed={mode === 'learn'} disabled={flashcardCount === 0} onClick={() => setMode('learn')}>
            <Emoji emoji="📇" label="" decorative className="mr-1 inline-block h-[1em] w-[1em] align-[-0.12em]" />
            {copy.learn}
          </ToggleChip>
        </div>
        {flashcardCount === 0 && <p className="mt-2 text-sm">{copy.noCards}</p>}
      </section>

      {mode === 'practice' && (
        <>
          <section className="mb-6">
            <h2 className="mb-2 text-xl font-bold">{copy.questionTypes}</h2>
            <div className="flex flex-wrap gap-2">
              <ToggleChip pressed={categoryMode === 'mix'} onClick={() => setCategoryMode('mix')}>
                <Emoji emoji="🎲" label="" decorative className="mr-1 inline-block h-[1em] w-[1em] align-[-0.12em]" />
                {copy.mix}
              </ToggleChip>
              <ToggleChip pressed={categoryMode === 'choose'} onClick={() => setCategoryMode('choose')}>
                <Emoji emoji="✋" label="" decorative className="mr-1 inline-block h-[1em] w-[1em] align-[-0.12em]" />
                {copy.choose}
              </ToggleChip>
            </div>
            {categoryMode === 'choose' && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {visibleCategories.map((category) => (
                  <ToggleChip
                    key={category}
                    pressed={selectedCategories.includes(category)}
                    onClick={() => toggleCategory(category)}
                  >
                    {categoryLabels[category]} {categoryCounts[category] ?? 0}
                  </ToggleChip>
                ))}
              </div>
            )}
          </section>
          {categoryMode === 'choose' && selectedCategories.length === 0 && (
            <div className="mb-4"><InlineNotice>{copy.noCategories}</InlineNotice></div>
          )}
        </>
      )}

      <section className="mb-6">
        <h2 className="mb-2 text-xl font-bold">{copy.howMany}</h2>
        <div className="flex flex-wrap gap-2">
          {available > 0 && available < 5 ? (
            <ToggleChip pressed={count === 'all'} onClick={() => setCount('all')}>
              {copy.all} ({available})
            </ToggleChip>
          ) : (
            ([5, 10, 15] as const).map((option) => (
              <ToggleChip
                key={option}
                pressed={typeof effectiveCount === 'number' && effectiveCount === option}
                disabled={!allowed.includes(option)}
                onClick={() => typeof option === 'number' && setCount(option)}
              >
                {option}
              </ToggleChip>
            ))
          )}
        </div>
      </section>

      {available === 0 && <InlineNotice>{mode === 'learn' ? copy.noCards : copy.noQuestions}</InlineNotice>}
      {typeof count === 'number' && count < (lastSetup?.count === 'all' ? available : (lastSetup?.count ?? count)) && available > 0 && (
        <InlineNotice>{copy.onlyQuestions(count)}</InlineNotice>
      )}

      <StickyActionBar>
        <Button className="w-full" onClick={handleStart} disabled={disabledStart}>
          <Emoji emoji="▶" label="" decorative className="mr-1 inline-block h-[1em] w-[1em] align-[-0.12em]" />
          {copy.start}
        </Button>
      </StickyActionBar>
    </div>
  )
}

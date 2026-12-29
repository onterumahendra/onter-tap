import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import { cleanup, render, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { axe } from 'vitest-axe'
import { HomePage } from '../features/home/HomePage'
import { ChaptersPage } from '../features/chapters/ChaptersPage'
import { SetupPage } from '../features/setup/SetupPage'
import { PracticePage } from '../features/practice/PracticePage'
import { LearnPage } from '../features/learn/LearnPage'
import { ResultPage } from '../features/result/ResultPage'
import { ProgressPage } from '../features/progress/ProgressPage'
import { AboutPage } from '../features/about/AboutPage'
import { NotFoundPage } from '../features/notfound/NotFoundPage'
import { DevGallery } from '../features/practice/DevGallery'
import { getChapters } from '../content/loader'
import { buildPool } from '../engine/pool'
import { buildLearnSession, buildSession, countLearnCards } from '../engine/session'
import { mulberry32 } from '../engine/rng'
import type { Session } from '../engine/types'
import { useProgressStore } from '../store/progress'
import { useSessionStore } from '../store/session'
import { useSettingsStore } from '../store/settings'

const chapters = getChapters('computers')
const chapterWithQuestions = chapters.find(
  (chapter) => buildPool([chapter], { categories: 'mix', includeDrafts: true }).length > 0,
)
const chapterWithCards = chapters.find(
  (chapter) => countLearnCards([chapter], true) > 0,
)
const chapterSlug = chapterWithQuestions?.id.split('/')[1] ?? ''

function makeSession(mode: 'practice' | 'learn'): Session {
  const chapter = mode === 'learn' ? chapterWithCards : chapterWithQuestions
  if (!chapter) throw new Error(`No computers chapter available for ${mode} accessibility test.`)
  const common = {
    chapters: [chapter],
    count: 1,
    rng: mulberry32(1),
    now: 1,
    seed: 1,
    includeDrafts: true,
    subjectId: 'computers',
    contentHash: 'accessibility-test',
    progress: {},
  }
  return mode === 'learn'
    ? buildLearnSession(common)
    : buildSession({ ...common, categories: 'mix', mode, flags: {} })
}

function resetStores() {
  useSessionStore.setState({ session: undefined })
  useProgressStore.setState({
    items: {},
    totalStars: 0,
    days: {},
    flags: {},
    lastResult: undefined,
  })
  useSettingsStore.setState({ lastSetup: undefined })
}

async function checkRoute(path: string, routePath: string, element: ReactNode) {
  const router = createMemoryRouter(
    [{ path: routePath, element }, { path: '*', element: <NotFoundPage /> }],
    { initialEntries: [path] },
  )
  const { container } = render(<RouterProvider router={router} />)
  try {
    await waitFor(() => expect(container.firstElementChild).not.toBeNull())
    const results = await axe(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(results.violations).toEqual([])
  } finally {
    router.dispose()
  }
}

describe('screen accessibility (EC-A01, EC-A02)', () => {
  beforeEach(resetStores)
  afterEach(cleanup)

  it.each([
    ['Home', '/', '/', <HomePage />],
    ['Chapters', '/s/computers', '/s/:subjectId', <ChaptersPage />],
    ['Setup', `/s/computers/setup?c=${chapterSlug}`, '/s/:subjectId/setup', <SetupPage />],
    ['Practice', '/play', '/play', <PracticePage />],
    ['Learn', '/learn', '/learn', <LearnPage />],
    ['Result', '/result', '/result', <ResultPage />],
    ['Progress', '/progress', '/progress', <ProgressPage />],
    ['About', '/about', '/about', <AboutPage />],
    ['Not found', '/missing', '*', <NotFoundPage />],
  ] as const)('has no axe violations on %s', async (_label, path, routePath, element) => {
    if (routePath === '/play') useSessionStore.setState({ session: makeSession('practice') })
    if (routePath === '/learn') useSessionStore.setState({ session: makeSession('learn') })
    if (routePath === '/result') {
      const session = makeSession('practice')
      useSessionStore.setState({ session })
      const item = session.items[0]
      if (!item) throw new Error('Result accessibility fixture has no question.')
      useProgressStore.setState({
        lastResult: {
          answers: [{ globalId: item.globalId, firstTry: false, attempts: 2 }],
          completedAt: 1,
        },
      })
    }
    await checkRoute(path, routePath, element)
  })

  it('has no axe violations in the question gallery', async () => {
    const { container } = render(<DevGallery />)
    const results = await axe(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(results.violations).toEqual([])
  })
})

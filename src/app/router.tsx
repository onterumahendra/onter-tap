import { createHashRouter, Navigate, Outlet } from 'react-router'
import { HomePage } from '../features/home/HomePage'
import { ChaptersPage } from '../features/chapters/ChaptersPage'
import { SetupPage } from '../features/setup/SetupPage'
import { PracticePage } from '../features/practice/PracticePage'
import { LearnPage } from '../features/learn/LearnPage'
import { ResultPage } from '../features/result/ResultPage'
import { ProgressPage } from '../features/progress/ProgressPage'
import { AboutPage } from '../features/about/AboutPage'
import { NotFoundPage } from '../features/notfound/NotFoundPage'
import { useSessionStore } from '../store/session'
import { useProgressStore } from '../store/progress'
import { DevGallery } from '../features/practice/DevGallery'

function AppLayout() {
  return (
    <div className="safe-area-padded min-h-dvh bg-slate-50 text-slate-900">
      <main className="mx-auto min-h-dvh w-full max-w-3xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}

function PracticeGuard() {
  const session = useSessionStore((state) => state.session)
  return session?.mode === 'practice' ? <PracticePage /> : <Navigate to="/" replace />
}

function LearnGuard() {
  const session = useSessionStore((state) => state.session)
  return session?.mode === 'learn' ? <LearnPage /> : <Navigate to="/" replace />
}

function ResultGuard() {
  const lastResult = useProgressStore((state) => state.lastResult)
  return lastResult ? <ResultPage /> : <Navigate to="/" replace />
}

export function createAppRouter() {
  return createHashRouter([
    {
      element: <AppLayout />,
      children: [
        { path: '/', element: <HomePage /> },
        {
          path: '/s/:subjectId',
          element: <ChaptersPage />,
        },
        {
          path: '/s/:subjectId/setup',
          element: <SetupPage />,
        },
        { path: '/play', element: <PracticeGuard /> },
        { path: '/learn', element: <LearnGuard /> },
        { path: '/result', element: <ResultGuard /> },
        { path: '/progress', element: <ProgressPage /> },
        { path: '/about', element: <AboutPage /> },
        ...(import.meta.env.DEV
          ? [{ path: '/dev/gallery', element: <DevGallery /> }]
          : []),
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ])
}

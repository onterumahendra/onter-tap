import { lazy, Suspense, type ReactNode } from 'react'
import { createHashRouter, Navigate, Outlet } from 'react-router'
import { HomePage } from '../features/home/HomePage'
import { NotFoundPage } from '../features/notfound/NotFoundPage'
import { useSessionStore } from '../store/session'
import { useProgressStore } from '../store/progress'
import { DevGallery } from '../features/practice/DevGallery'
import { UpdateBanner } from '../components/ui/UpdateBanner'
import { copy } from '../copy/en'

const ChaptersPage = lazy(() =>
  import('../features/chapters/ChaptersPage').then((module) => ({
    default: module.ChaptersPage,
  })),
)
const SetupPage = lazy(() =>
  import('../features/setup/SetupPage').then((module) => ({
    default: module.SetupPage,
  })),
)
const PracticePage = lazy(() =>
  import('../features/practice/PracticePage').then((module) => ({
    default: module.PracticePage,
  })),
)
const LearnPage = lazy(() =>
  import('../features/learn/LearnPage').then((module) => ({
    default: module.LearnPage,
  })),
)
const ResultPage = lazy(() =>
  import('../features/result/ResultPage').then((module) => ({
    default: module.ResultPage,
  })),
)
const ProgressPage = lazy(() =>
  import('../features/progress/ProgressPage').then((module) => ({
    default: module.ProgressPage,
  })),
)
const AboutPage = lazy(() =>
  import('../features/about/AboutPage').then((module) => ({
    default: module.AboutPage,
  })),
)

function DeferredRoute({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p role="status">{copy.loading}</p>}>
      {children}
    </Suspense>
  )
}

function AppLayout() {
  return (
    <div className="safe-area-padded min-h-dvh bg-slate-50 text-slate-900">
      <main className="mx-auto min-h-dvh w-full max-w-3xl px-4 py-8">
        <UpdateBanner />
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
          element: <DeferredRoute><ChaptersPage /></DeferredRoute>,
        },
        {
          path: '/s/:subjectId/setup',
          element: <DeferredRoute><SetupPage /></DeferredRoute>,
        },
        { path: '/play', element: <DeferredRoute><PracticeGuard /></DeferredRoute> },
        { path: '/learn', element: <DeferredRoute><LearnGuard /></DeferredRoute> },
        { path: '/result', element: <DeferredRoute><ResultGuard /></DeferredRoute> },
        { path: '/progress', element: <DeferredRoute><ProgressPage /></DeferredRoute> },
        { path: '/about', element: <DeferredRoute><AboutPage /></DeferredRoute> },
        ...(import.meta.env.DEV || import.meta.env.VITE_E2E === '1'
          ? [{ path: '/dev/gallery', element: <DevGallery /> }]
          : []),
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ])
}

import { createHashRouter, Outlet } from 'react-router'

function AppLayout() {
  return (
    <div className="safe-area-padded min-h-dvh bg-slate-50 text-slate-900">
      <main className="mx-auto min-h-dvh w-full max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}

function PlaceholderPage({ heading }: { heading: string }) {
  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold text-indigo-700">{heading}</h1>
    </section>
  )
}

export function createAppRouter() {
  return createHashRouter([
    {
      element: <AppLayout />,
      children: [
        { path: '/', element: <PlaceholderPage heading="Onter Tap" /> },
        {
          path: '/s/:subjectId',
          element: <PlaceholderPage heading="Chapters" />,
        },
        {
          path: '/s/:subjectId/setup',
          element: <PlaceholderPage heading="Setup" />,
        },
        { path: '/play', element: <PlaceholderPage heading="Practice" /> },
        { path: '/learn', element: <PlaceholderPage heading="Learn" /> },
        { path: '/result', element: <PlaceholderPage heading="Result" /> },
        { path: '/progress', element: <PlaceholderPage heading="Progress" /> },
        { path: '/about', element: <PlaceholderPage heading="About" /> },
        { path: '*', element: <PlaceholderPage heading="Page not found" /> },
      ],
    },
  ])
}

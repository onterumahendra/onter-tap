import { useSessionStore } from '../../store/session'
import { copy } from '../../copy/en'

export function PracticePage() {
  const session = useSessionStore((state) => state.session)
  return (
    <section className="px-4 py-6">
      <h1 className="text-3xl font-bold text-indigo-700">{copy.practicePlaceholder}</h1>
      {session && <p className="mt-3">{session.items.length} questions</p>}
    </section>
  )
}

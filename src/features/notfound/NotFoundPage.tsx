import { copy } from '../../copy/en'
import { HomeLink } from '../../components/ui/HomeLink'

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10 text-center">
      <h1 className="text-3xl font-bold text-brand-700">{copy.notFound}</h1>
      <p className="mt-3">{copy.notFoundBody}</p>
      <div className="mt-6">
        <HomeLink />
      </div>
    </section>
  )
}

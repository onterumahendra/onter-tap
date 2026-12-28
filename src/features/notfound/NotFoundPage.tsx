import { Link } from 'react-router'
import { copy } from '../../copy/en'
import { Button } from '../../components/ui/Button'

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10 text-center">
      <h1 className="text-3xl font-bold text-indigo-700">{copy.notFound}</h1>
      <p className="mt-3">{copy.notFoundBody}</p>
      <Link className="mt-6 inline-block" to="/">
        <Button>{copy.home}</Button>
      </Link>
    </section>
  )
}

import { Link } from 'react-router'
import { copy } from '../../copy/en'
import { REPO_URL } from '../../config'

export function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="text-3xl font-bold text-brand-700">{copy.about}</h1>
      <p className="mt-4 text-lg">{copy.appPurpose}</p>
      <p className="mt-2">{copy.affiliation}</p>
      <p className="mt-2">Questions are original practice written for Onter Tap.</p>
      <h2 className="mt-6 text-xl font-bold">{copy.creditsTitle}</h2>
      <p className="mt-2">{copy.credits}</p>
      <p className="mt-4">
        <a className="min-h-14 rounded-2xl px-3 py-4 font-bold text-brand-700" href={REPO_URL}>
          GitHub
        </a>
      </p>
      <p className="mt-4 text-sm text-neutral-600">
        App version 0.1.0
      </p>
      <Link className="mt-6 inline-flex min-h-14 items-center rounded-2xl px-3 font-bold" to="/">
        {copy.home}
      </Link>
    </article>
  )
}

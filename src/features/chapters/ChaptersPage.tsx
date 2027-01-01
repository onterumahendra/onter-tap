import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { getChapters, getSubjects } from '../../content/loader'
import { buildPool } from '../../engine/pool'
import { copy } from '../../copy/en'
import { Button } from '../../components/ui/Button'
import { Emoji } from '../../components/ui/Emoji'
import { StickyActionBar } from '../../components/ui/StickyActionBar'
import { ToggleChip } from '../../components/ui/ToggleChip'
import { NotFoundPage } from '../notfound/NotFoundPage'
import { HomeLink } from '../../components/ui/HomeLink'

export function ChaptersPage() {
  const { subjectId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const subject = getSubjects().find((entry) => entry.id === subjectId)
  const chapters = getChapters(subjectId)
  const initialSlugs = searchParams.get('c')?.split(',').filter(Boolean) ?? []
  const [selected, setSelected] = useState<string[]>(() =>
    initialSlugs.filter((slug) =>
      chapters.some((chapter) => (chapter.id.split('/')[1] ?? chapter.id) === slug),
    ),
  )


  if (!subject) return <NotFoundPage />

  const slugFor = (chapterId: string): string =>
    chapterId.split('/')[1] ?? chapterId
  const toggle = (slug: string) =>
    setSelected((current) =>
      current.includes(slug)
        ? current.filter((entry) => entry !== slug)
        : [...current, slug],
    )
  const next = () => {
    navigate(`/s/${subjectId}/setup?c=${selected.join(',')}`)
  }

  return (
    <div className="pb-28">
      <header className="mb-4 flex flex-nowrap items-center justify-between gap-3">
        <h1 className="min-w-0 flex-1 text-2xl font-bold leading-tight text-brand-700 sm:text-3xl">
          {subject.title}
        </h1>
        <HomeLink compactOnMobile />
      </header>
      <div className="mb-4 flex gap-2">
        <Button variant="secondary" onClick={() => setSelected(chapters.filter((chapter) => buildPool([chapter], { categories: 'mix', includeDrafts: import.meta.env.DEV }).length > 0).map((chapter) => slugFor(chapter.id)))}>
          {copy.selectAll}
        </Button>
        <Button variant="ghost" onClick={() => setSelected([])}>{copy.clear}</Button>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {chapters.map((chapter) => {
          const slug = slugFor(chapter.id)
          const poolCount = buildPool([chapter], { categories: 'mix', includeDrafts: import.meta.env.DEV }).length
          const playable = poolCount > 0
          const pressed = selected.includes(slug)
          return (
            <ToggleChip
              key={chapter.id}
              pressed={pressed}
              disabled={!playable}
              onClick={() => toggle(slug)}
              className="min-h-32 text-left"
            >
              <span className="flex items-start gap-3">
                <Emoji emoji={chapter.emoji} label={chapter.title} decorative className="h-10 w-10" />
                <span>
                  <span className="block text-lg">{chapter.title}</span>
                  <span className="block text-sm font-normal">
                    {playable ? `${poolCount} questions` : copy.comingSoon}
                  </span>
                  {import.meta.env.DEV && chapter.status === 'draft' && (
                    <span className="mt-1 inline-block rounded-full bg-warning-200 px-2 py-1 text-xs">{copy.draft}</span>
                  )}
                </span>
              </span>
            </ToggleChip>
          )
        })}
      </div>
      <StickyActionBar>
        <Button className="w-full" onClick={next} disabled={selected.length === 0}>
          {copy.next} ({selected.length} chapters) →
        </Button>
      </StickyActionBar>
    </div>
  )
}

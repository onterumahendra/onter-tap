import subjectsData from './subjects.json'
import e2eChapterData from '../../tests/fixtures/content/e2e.json'
import {
  ChapterSchema,
  SubjectSchema,
  type Chapter,
  type Subject,
} from './schema'

const subjects: Subject[] = SubjectSchema.array().parse(subjectsData)
const subjectIds = new Set(subjects.map((subject) => subject.id))
const chapterModules = import.meta.glob('./chapters/*/*.json', { eager: true })

export function validateChapterLocation(
  chapterId: string,
  chapterSubject: string,
  modulePath: string,
  knownSubjects: ReadonlySet<string> = subjectIds,
): string[] {
  const match = modulePath.match(/^\.\/chapters\/([^/]+)\/([^/]+)\.json$/u)
  const issues: string[] = []
  if (!match) {
    issues.push(`Invalid chapter path "${modulePath}" (EC-C02)`)
    return issues
  }
  const [, subjectFolder, slug] = match
  const expectedId = `${subjectFolder}/${slug}`
  if (chapterId !== expectedId || chapterSubject !== subjectFolder) {
    issues.push(
      `Chapter id/subject must match path "${modulePath}" (expected id "${expectedId}", subject "${subjectFolder}") (EC-C02)`,
    )
  }
  if (!knownSubjects.has(chapterSubject)) {
    issues.push(`Unknown subject "${chapterSubject}" (EC-C12)`)
  }
  return issues
}

function readChapters(): Chapter[] {
  const chapters: Chapter[] = []
  if (import.meta.env.VITE_E2E === '1') {
    const parsed = ChapterSchema.safeParse(e2eChapterData)
    if (parsed.success) {
      chapters.push(parsed.data)
    } else {
      throw new Error(
        `Invalid E2E chapter:\n${parsed.error.issues
          .map((issue) => `- ${issue.path.join('.') || 'chapter'}: ${issue.message}`)
          .join('\n')}`,
      )
    }
  }
  for (const [modulePath, moduleValue] of Object.entries(chapterModules)) {
    const raw =
      typeof moduleValue === 'object' &&
      moduleValue !== null &&
      'default' in moduleValue
        ? moduleValue.default
        : moduleValue
    const parsed = ChapterSchema.safeParse(raw)
    const locationIssues = parsed.success
      ? validateChapterLocation(parsed.data.id, parsed.data.subject, modulePath)
      : []
    const issues = [
      ...(parsed.success
        ? []
        : parsed.error.issues.map(
            (issue) => `${issue.path.join('.') || 'chapter'}: ${issue.message}`,
          )),
      ...locationIssues,
    ]
    if (issues.length > 0) {
      const message = `Invalid chapter ${modulePath}:\n${issues.map((issue) => `- ${issue}`).join('\n')}`
      if (import.meta.env.DEV) throw new Error(message)
      console.error(message)
      continue
    }
    if (parsed.success) chapters.push(parsed.data)
  }
  return chapters.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
}

const chapters = readChapters()

export function getSubjects(): Subject[] {
  return [...subjects]
}

export function getChapters(subjectId: string): Chapter[] {
  return chapters.filter((chapter) => chapter.subject === subjectId)
}

export function getAllChapters(): Chapter[] {
  return [...chapters]
}

export function getChapter(id: string): Chapter | undefined {
  return chapters.find((chapter) => chapter.id === id)
}

export function isPlayable(
  item: { status?: 'draft' | 'approved' },
  chapter: Pick<Chapter, 'status'>,
): boolean {
  return isStatusPlayable(item.status ?? chapter.status, import.meta.env.DEV)
}

export function isStatusPlayable(
  status: 'draft' | 'approved',
  isDevelopment: boolean,
): boolean {
  return status === 'approved' || isDevelopment
}

import { readFileSync, readdirSync } from 'node:fs'
import { basename, join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  generateFromWordBank,
  type GeneratedQuestion,
} from '../src/engine/wordbank'
import {
  ChapterSchema,
  FlashcardSchema,
  GeneratedMcqQuestionSchema,
  GeneratedMatchPairsSchema,
  QuestionSchema,
  SubjectSchema,
  type Chapter,
  type Question,
} from '../src/content/schema'
import {
  checkText,
  hasAllCaps,
  hasBalancedEmphasis,
  isCleanString,
  normalise,
  type LimitKey,
} from '../src/content/rules'
import { emojiToOpenMojiCandidates } from '../src/lib/emoji'
import { UI_EMOJI } from '../src/lib/uiEmoji'
import { resolveOpenMojiFile } from './openmoji-utils'

const root = process.cwd()
const contentRoot = join(root, 'src', 'content')
const chapterRoot = join(contentRoot, 'chapters')
const svgSource = join(root, 'node_modules', 'openmoji', 'color', 'svg')

export interface ContentDiagnostic {
  severity: 'error' | 'warning'
  message: string
}

export interface ChapterSummary {
  chapter: string
  status: string
  manualItems: number
  generatedItems: number
  drafts: number
  categories: string
}

export interface ChapterCheck {
  diagnostics: ContentDiagnostic[]
  summary?: ChapterSummary
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown
}

function objectValue(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

function indexedValue(value: unknown, key: string, index: number): unknown {
  const record = objectValue(value)
  const collection = record?.[key]
  return Array.isArray(collection) ? collection[index] : undefined
}

function itemIdAtPath(raw: unknown, path: (string | number)[]): string {
  const collection = path.find(
    (part): part is string =>
      part === 'questions' ||
      part === 'flashcards' ||
      part === 'opposites' ||
      part === 'meanings',
  )
  const indexAt = collection ? path.indexOf(collection) + 1 : -1
  const index = indexAt >= 0 ? path[indexAt] : undefined
  if (collection && typeof index === 'number') {
    const item = objectValue(indexedValue(raw, collection, index))
    if (typeof item?.id === 'string') return item.id
    if (typeof item?.word === 'string') return `word:${item.word}`
  }
  const record = objectValue(raw)
  return typeof record?.id === 'string' ? record.id : 'chapter'
}

function limitForPath(
  raw: unknown,
  path: (string | number)[],
): LimitKey | undefined {
  const field = [...path]
    .reverse()
    .find((part): part is string => typeof part === 'string')
  if (!field) return undefined
  const segments = path.filter(
    (part): part is string => typeof part === 'string',
  )
  const inWordBank = segments.includes('wordBank')
  const inFlashcards = segments.includes('flashcards')

  if (field === 'title') return 'chapterTitle'
  if (
    field === 'prompt' ||
    field === 'sentence' ||
    field === 'quote' ||
    field === 'explain'
  ) {
    return field
  }
  if (field === 'instruction') return 'instruction'
  if (field === 'front' && inFlashcards) return 'flashcardFront'
  if (field === 'back' && inFlashcards) return 'flashcardBack'
  if (field === 'word' && inWordBank) return 'wordBankWord'
  if (field === 'opposite' && inWordBank) return 'wordBankOpposite'
  if (field === 'meaning' && inWordBank) return 'wordBankMeaning'
  if (field === 'alsoAccept') return 'alsoAccept'
  if (field === 'options') {
    const rootQuestion = objectValue(raw)
    const rawQuestionIndex = path[path.indexOf('questions') + 1]
    const questionIndex =
      path.includes('questions') && typeof rawQuestionIndex === 'number'
        ? rawQuestionIndex
        : undefined
    const indexedQuestion =
      questionIndex === undefined
        ? undefined
        : objectValue(indexedValue(raw, 'questions', questionIndex))
    return (indexedQuestion ?? rootQuestion)?.type === 'picturePick'
      ? 'pictureLabel'
      : 'optionText'
  }
  if (field === 'candidateDistractors') return 'optionText'
  if (field === 'label') {
    return segments.includes('baskets') ? 'basketLabel' : 'pictureLabel'
  }
  if (field === 'left' || field === 'right') return 'pairSide'
  if (field === 'name') return 'speakerName'
  if (field === 'text' && segments.includes('items')) return 'sortItemText'
  return undefined
}

function displayField(path: (string | number)[]): string {
  return (
    [...path]
      .reverse()
      .find((part): part is string => typeof part === 'string') ?? 'chapter'
  )
}

function addStringDiagnostics(
  raw: unknown,
  value: unknown,
  path: (string | number)[],
  chapterFile: string,
  diagnostics: ContentDiagnostic[],
  severity: 'error' | 'warning' = 'error',
): void {
  if (typeof value === 'string') {
    const id = itemIdAtPath(raw, path)
    const field = displayField(path)
    const prefix = `${chapterFile}#${id} › ${field}: `
    if (!isCleanString(value)) {
      diagnostics.push({
        severity,
        message: `${prefix}must be NFC-normalised, trimmed and contain no repeated whitespace (EC-C21)`,
      })
    }
    if (hasAllCaps(value)) {
      diagnostics.push({
        severity,
        message: `${prefix}contains an ALL-CAPS word outside the allowlist (EC-C09)`,
      })
    }
    if (!hasBalancedEmphasis(value)) {
      diagnostics.push({
        severity,
        message: `${prefix}has an unpaired * marker (EC-C10)`,
      })
    }
    const limitKey = limitForPath(raw, path)
    if (limitKey) {
      for (const issue of checkText(value, limitKey)) {
        diagnostics.push({
          severity,
          message:
            issue.kind === 'words'
              ? `${prefix}${issue.actual} words (max ${issue.limit}) (EC-C08)`
              : `${prefix}${issue.actual} characters (max ${issue.limit}) (EC-C08)`,
        })
      }
    }
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      addStringDiagnostics(
        raw,
        item,
        [...path, index],
        chapterFile,
        diagnostics,
        severity,
      ),
    )
    return
  }
  const record = objectValue(value)
  if (record) {
    for (const [key, child] of Object.entries(record)) {
      addStringDiagnostics(
        raw,
        child,
        [...path, key],
        chapterFile,
        diagnostics,
        severity,
      )
    }
  }
}

function addEmojiDiagnostics(
  raw: unknown,
  value: unknown,
  path: (string | number)[],
  chapterFile: string,
  diagnostics: ContentDiagnostic[],
  sourceDirectory: string,
): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      addEmojiDiagnostics(
        raw,
        item,
        [...path, index],
        chapterFile,
        diagnostics,
        sourceDirectory,
      ),
    )
    return
  }
  const record = objectValue(value)
  if (!record) return
  for (const [key, child] of Object.entries(record)) {
    const childPath = [...path, key]
    if ((key === 'emoji' || key === 'image') && typeof child === 'string') {
      if (!resolveOpenMojiFile(child, sourceDirectory)) {
        const attempted = emojiToOpenMojiCandidates(child)
          .map((file) => `${file}.svg`)
          .join(', ')
        diagnostics.push({
          severity: 'error',
          message: `${chapterFile}#${itemIdAtPath(raw, childPath)} › ${key}: missing OpenMoji SVG (tried ${attempted}; EC-C11)`,
        })
      }
    } else {
      addEmojiDiagnostics(
        raw,
        child,
        childPath,
        chapterFile,
        diagnostics,
        sourceDirectory,
      )
    }
  }
}

function locationDiagnostics(
  chapter: Record<string, unknown>,
  chapterFile: string,
  knownSubjects: ReadonlySet<string>,
): ContentDiagnostic[] {
  const diagnostics: ContentDiagnostic[] = []
  const displayFile = chapterFile.replace(/\.json$/u, '')
  const id = typeof chapter.id === 'string' ? chapter.id : 'chapter'
  const subject = typeof chapter.subject === 'string' ? chapter.subject : ''
  const relativePath = chapterFile.replace(/\\/gu, '/')
  const match = relativePath.match(/^([^/]+)\/([^/]+)\.json$/u)
  if (!match || id !== `${match[1]}/${match[2]}` || subject !== match[1]) {
    diagnostics.push({
      severity: 'error',
      message: `${displayFile}#${id} › id: chapter id and subject must match its file path (EC-C02)`,
    })
  }
  if (!knownSubjects.has(subject)) {
    diagnostics.push({
      severity: 'error',
      message: `${displayFile}#${id} › subject: "${subject}" is not in subjects.json (EC-C12)`,
    })
  }
  return diagnostics
}

function checkQuestionDuplicates(
  chapter: Chapter,
  chapterFile: string,
  diagnostics: ContentDiagnostic[],
  generatedQuestions: GeneratedQuestion[] = [],
): void {
  const seen = new Map<string, string>()
  for (const question of [...chapter.questions, ...generatedQuestions]) {
    if (!('answer' in question)) continue
    const prompt =
      'prompt' in question
        ? question.prompt
        : 'sentence' in question
          ? question.sentence
          : 'quote' in question
            ? question.quote
            : ''
    if (!prompt) continue
    const key = `${normalise(prompt)}\u0000${normalise(String(question.answer))}`
    const previousId = seen.get(key)
    if (previousId) {
      diagnostics.push({
        severity: 'warning',
        message: `${chapterFile}#${question.id} › prompt: duplicate of item "${previousId}" (EC-C18)`,
      })
    } else {
      seen.set(key, question.id)
    }
  }
}

function checkTrueFalseBalance(
  chapter: Chapter,
  chapterFile: string,
  diagnostics: ContentDiagnostic[],
): void {
  const answers = chapter.questions
    .filter(
      (question): question is Extract<Question, { type: 'trueFalse' }> =>
        question.type === 'trueFalse',
    )
    .map((question) => question.answer)
  if (answers.length === 0) return
  const trueCount = answers.filter(Boolean).length
  const falseCount = answers.length - trueCount
  if (Math.max(trueCount, falseCount) / answers.length > 0.75) {
    diagnostics.push({
      severity: 'warning',
      message: `${chapterFile}#${chapter.id} › questions: more than 75% of True/False answers are the same (EC-C20)`,
    })
  }
}

function generatedTextDiagnostics(
  question: GeneratedQuestion,
  chapterFile: string,
): ContentDiagnostic[] {
  const diagnostics: ContentDiagnostic[] = []
  addStringDiagnostics(
    question,
    question,
    [],
    chapterFile,
    diagnostics,
    'error',
  )
  return diagnostics
}

function checkGenerated(
  chapter: Chapter,
  chapterFile: string,
  diagnostics: ContentDiagnostic[],
): {
  questions: GeneratedQuestion[]
  flashcards: Chapter['flashcards']
} {
  const generated = generateFromWordBank(chapter)
  const validQuestions: GeneratedQuestion[] = []
  for (const question of generated.questions) {
    const parsed =
      question.type === 'matchPairs'
        ? GeneratedMatchPairsSchema.safeParse(question)
        : question.type === 'mcq' && 'candidateDistractors' in question
          ? GeneratedMcqQuestionSchema.safeParse(question)
          : QuestionSchema.safeParse(question)
    if (!parsed.success) {
      diagnostics.push({
        severity: 'error',
        message: `${chapterFile}#${question.id} › question: invalid generated item: ${parsed.error.issues[0]?.message ?? 'schema failure'} (EC-C17)`,
      })
      continue
    }
    if (question.type === 'matchPairs') {
      const left = question.pairs.map((pair) => normalise(pair.left))
      const right = question.pairs.map((pair) => normalise(pair.right))
      if (
        question.pairs.length < 3 ||
        new Set(left).size !== left.length ||
        new Set(right).size !== right.length
      ) {
        diagnostics.push({
          severity: 'error',
          message: `${chapterFile}#${question.id} › pairs: generated pairs must have at least 3 unique sides (EC-C17)`,
        })
        continue
      }
    }
    diagnostics.push(...generatedTextDiagnostics(question, chapterFile))
    if (question.type === 'matchPairs') {
      diagnostics.push({
        severity: 'warning',
        message: `${chapterFile}#${question.id} › pairs: human review: each left side must have exactly one plausible right side (EC-C06)`,
      })
    }
    validQuestions.push(question)
  }
  const validFlashcards: Chapter['flashcards'] = []
  for (const card of generated.flashcards) {
    const parsed = FlashcardSchema.safeParse(card)
    if (!parsed.success) {
      diagnostics.push({
        severity: 'error',
        message: `${chapterFile}#${card.id} › flashcard: invalid generated item: ${parsed.error.issues[0]?.message ?? 'schema failure'} (EC-C17)`,
      })
      continue
    }
    addStringDiagnostics(card, card, [], chapterFile, diagnostics)
    validFlashcards.push(parsed.data)
  }
  for (const skipped of generated.skipped) {
    diagnostics.push({
      severity: skipped.reason.includes('(EC-C01)') ? 'error' : 'warning',
      message: `${chapterFile}#${skipped.id} › generated: skipped: ${skipped.reason}`,
    })
  }
  return {
    questions: validQuestions,
    flashcards: validFlashcards,
  }
}

export function validateContentChapter(
  raw: unknown,
  chapterFile: string,
  knownSubjects: ReadonlySet<string>,
  sourceDirectory = svgSource,
): ChapterCheck {
  const diagnostics: ContentDiagnostic[] = []
  const displayFile = chapterFile.replace(/\.json$/u, '')
  const record = objectValue(raw)
  if (record) {
    diagnostics.push(...locationDiagnostics(record, chapterFile, knownSubjects))
  }
  const parsed = ChapterSchema.safeParse(raw)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const issuePath = issue.path.filter(
        (part): part is string | number =>
          typeof part === 'string' || typeof part === 'number',
      )
      const id = itemIdAtPath(raw, issuePath)
      const field = displayField(issuePath)
      diagnostics.push({
        severity: 'error',
        message: `${displayFile}#${id} › ${field}: ${issue.message}`,
      })
    }
    if (record) {
      addStringDiagnostics(raw, raw, [], displayFile, diagnostics)
      addEmojiDiagnostics(
        raw,
        raw,
        [],
        displayFile,
        diagnostics,
        sourceDirectory,
      )
    }
    return { diagnostics }
  }

  const chapter = parsed.data
  addStringDiagnostics(raw, chapter, [], displayFile, diagnostics)
  addEmojiDiagnostics(
    raw,
    chapter,
    [],
    displayFile,
    diagnostics,
    sourceDirectory,
  )

  for (const question of chapter.questions) {
    if (question.type === 'matchPairs') {
      diagnostics.push({
        severity: 'warning',
        message: `${displayFile}#${question.id} › pairs: human review: each left side must have exactly one plausible right side (EC-C06)`,
      })
    }
  }
  const generated = checkGenerated(chapter, displayFile, diagnostics)
  checkQuestionDuplicates(
    chapter,
    displayFile,
    diagnostics,
    generated.questions,
  )
  checkTrueFalseBalance(chapter, displayFile, diagnostics)

  const practiceItems = [...chapter.questions, ...generated.questions]
  const playable = practiceItems.filter(
    (item) => (item.status ?? chapter.status) === 'approved',
  )
  if (playable.length === 0) {
    diagnostics.push({
      severity: 'warning',
      message: `${displayFile}#${chapter.id} › questions: chapter has 0 production-playable items (EC-C13)`,
    })
  }

  const drafts =
    [...chapter.questions, ...chapter.flashcards].filter(
      (item) => (item.status ?? chapter.status) === 'draft',
    ).length +
    generated.questions.filter(
      (item) => (item.status ?? chapter.status) === 'draft',
    ).length +
    generated.flashcards.filter(
      (item) => (item.status ?? chapter.status) === 'draft',
    ).length

  if (drafts > 0) {
    diagnostics.push({
      severity: 'warning',
      message: `${displayFile}#${chapter.id} › status: ${drafts} draft items (EC-C14)`,
    })
  }

  const categoryCounts = new Map<string, number>()
  for (const question of [...chapter.questions, ...generated.questions]) {
    categoryCounts.set(
      question.category,
      (categoryCounts.get(question.category) ?? 0) + 1,
    )
  }
  const summary: ChapterSummary = {
    chapter: chapter.id,
    status: chapter.status,
    manualItems: chapter.questions.length,
    generatedItems: generated.questions.length,
    drafts,
    categories:
      [...categoryCounts.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([category, count]) => `${category}=${count}`)
        .join(', ') || '-',
  }
  return { diagnostics, summary }
}

function listChapterFiles(): string[] {
  return readdirSync(chapterRoot, { withFileTypes: true }).flatMap(
    (subject) => {
      if (!subject.isDirectory()) return []
      return readdirSync(join(chapterRoot, subject.name), {
        withFileTypes: true,
      })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
        .map((entry) => join(chapterRoot, subject.name, entry.name))
    },
  )
}

function summaryTable(rows: ChapterSummary[]): string {
  const headers = [
    'chapter',
    'status',
    'manual items',
    'generated items',
    'drafts',
    'per-category counts',
  ]
  const values = rows.map((row) => [
    row.chapter,
    row.status,
    String(row.manualItems),
    String(row.generatedItems),
    String(row.drafts),
    row.categories,
  ])
  const widths = headers.map((header, index) =>
    Math.max(header.length, ...values.map((row) => row[index]?.length ?? 0)),
  )
  const formatRow = (row: string[]) =>
    `| ${row.map((cell, index) => cell.padEnd(widths[index] ?? 0)).join(' | ')} |`
  return [
    formatRow(headers),
    `|-${widths.map((width) => '-'.repeat(width)).join('-|-')}-|`,
    ...values.map(formatRow),
  ].join('\n')
}

export function checkContent(): {
  diagnostics: ContentDiagnostic[]
  summaries: ChapterSummary[]
} {
  const subjectsParsed = SubjectSchema.array().safeParse(
    readJson(join(contentRoot, 'subjects.json')),
  )
  if (!subjectsParsed.success) {
    return {
      diagnostics: [
        {
          severity: 'error',
          message: `subjects.json: ${subjectsParsed.error.issues[0]?.message ?? 'invalid subject list'}`,
        },
      ],
      summaries: [],
    }
  }
  const knownSubjects = new Set(
    subjectsParsed.data.map((subject) => subject.id),
  )
  const diagnostics: ContentDiagnostic[] = []
  for (const subject of subjectsParsed.data) {
    if (!isCleanString(subject.title)) {
      diagnostics.push({
        severity: 'error',
        message: `subjects.json#${subject.id} › title: must be NFC-normalised, trimmed and contain no repeated whitespace (EC-C21)`,
      })
    }
    if (!resolveOpenMojiFile(subject.emoji, svgSource)) {
      diagnostics.push({
        severity: 'error',
        message: `subjects.json#${subject.id} › emoji: missing OpenMoji SVG (${emojiToOpenMojiCandidates(subject.emoji).join(', ')}; EC-C11)`,
      })
    }
  }
  const summaries: ChapterSummary[] = []
  for (const file of listChapterFiles()) {
    const chapterFile = relative(chapterRoot, file).split(sep).join('/')
    try {
      const result = validateContentChapter(
        readJson(file),
        chapterFile,
        knownSubjects,
      )
      diagnostics.push(...result.diagnostics)
      if (result.summary) summaries.push(result.summary)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      diagnostics.push({
        severity: 'error',
        message: `${chapterFile.replace(/\.json$/u, '')}#${basename(file, '.json')} › chapter: ${message}`,
      })
    }
  }
  for (const emoji of UI_EMOJI) {
    if (!resolveOpenMojiFile(emoji, svgSource)) {
      diagnostics.push({
        severity: 'error',
        message: `UI emoji "${emoji}" › image: missing OpenMoji SVG (${emojiToOpenMojiCandidates(emoji).join(', ')}; EC-C11)`,
      })
    }
  }
  return { diagnostics, summaries }
}

function run(): void {
  const result = checkContent()
  for (const diagnostic of result.diagnostics) {
    const output = `${diagnostic.severity.toUpperCase()}: ${diagnostic.message}\n`
    if (diagnostic.severity === 'error') process.stderr.write(output)
    else process.stdout.write(output)
  }
  process.stdout.write(`${summaryTable(result.summaries)}\n`)
  const errors = result.diagnostics.filter(
    (diagnostic) => diagnostic.severity === 'error',
  ).length
  process.stdout.write(
    `\n${result.summaries.length} chapters checked; ${errors} errors, ${result.diagnostics.length - errors} warnings.\n`,
  )
  if (errors > 0) process.exitCode = 1
}

const invokedPath = process.argv[1]
if (invokedPath && import.meta.url === pathToFileURL(invokedPath).href) run()

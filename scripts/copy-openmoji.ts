import { copyFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { emojiToOpenMojiCandidates } from '../src/lib/emoji'
import { UI_EMOJI } from '../src/lib/uiEmoji'
import { resolveOpenMojiFile } from './openmoji-utils'

const root = fileURLToPath(new URL('../', import.meta.url))
const contentRoot = join(root, 'src', 'content')
const chapterRoot = join(contentRoot, 'chapters')
const sourceDirectory = join(root, 'node_modules', 'openmoji', 'color', 'svg')
const destinationDirectory = join(root, 'public', 'openmoji')

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown
}

function collectEmojis(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap((item) => collectEmojis(item))
  if (typeof value !== 'object' || value === null) return []

  return Object.entries(value).flatMap(([childKey, childValue]) => {
    if (
      (childKey === 'emoji' || childKey === 'image') &&
      typeof childValue === 'string'
    ) {
      return [childValue]
    }
    return collectEmojis(childValue)
  })
}

function chapterFiles(): string[] {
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

export function copyOpenMoji(): void {
  const allContent = [
    readJson(join(contentRoot, 'subjects.json')),
    ...chapterFiles().map(readJson),
  ]
  const emojis = new Set([
    ...allContent.flatMap((content) => collectEmojis(content)),
    ...UI_EMOJI,
  ])
  mkdirSync(destinationDirectory, { recursive: true })

  const missing: string[] = []
  for (const emoji of emojis) {
    const resolved = resolveOpenMojiFile(emoji, sourceDirectory)
    if (!resolved) {
      const attempts = emojiToOpenMojiCandidates(emoji).map(
        (file) => `${file}.svg`,
      )
      missing.push(
        `Missing OpenMoji SVG for "${emoji}" (tried ${attempts.join(', ')}; EC-C11)`,
      )
      continue
    }
    copyFileSync(
      resolved.source,
      join(destinationDirectory, resolved.destinationName),
    )
  }
  if (missing.length > 0) {
    console.error(missing.join('\n'))
    process.exitCode = 1
  }
}

const invokedPath = process.argv[1]
if (invokedPath && import.meta.url === pathToFileURL(invokedPath).href) {
  copyOpenMoji()
}

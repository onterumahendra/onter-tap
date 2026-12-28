import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  emojiToOpenMojiCandidates,
  emojiToOpenMojiFile,
} from '../src/lib/emoji'

export function resolveOpenMojiFile(
  emoji: string,
  sourceDirectory: string,
  exists: (path: string) => boolean = existsSync,
): { source: string; destinationName: string } | undefined {
  for (const candidate of emojiToOpenMojiCandidates(emoji)) {
    const source = join(sourceDirectory, `${candidate}.svg`)
    if (exists(source)) {
      return {
        source,
        destinationName: `${emojiToOpenMojiFile(emoji)}.svg`,
      }
    }
  }
  return undefined
}

import type { ProgressItem } from './types'

export function weightFor(progressItem: ProgressItem | undefined, now: number): number {
  if (progressItem === undefined) return 3
  const boxWeights: Readonly<Record<number, number>> = {
    1: 4,
    2: 2,
    3: 1.5,
    4: 1,
    5: 0.5,
  }
  let weight = boxWeights[progressItem.box] ?? 0.5
  if (progressItem.lastSeenAt > 0 && now - progressItem.lastSeenAt <= 10 * 60 * 1000)
    weight *= 0.5
  return Math.max(0.2, weight)
}

export function applyResult(
  progressItem: ProgressItem | undefined,
  firstTry: boolean,
  now: number,
): ProgressItem {
  const previous = progressItem ?? {
    seen: 0,
    correct: 0,
    wrong: 0,
    box: 0,
    lastSeenAt: 0,
  }
  return {
    seen: previous.seen + 1,
    correct: previous.correct + (firstTry ? 1 : 0),
    wrong: previous.wrong + (firstTry ? 0 : 1),
    box: firstTry ? Math.min(5, previous.box + 1) : 1,
    lastSeenAt: now,
  }
}

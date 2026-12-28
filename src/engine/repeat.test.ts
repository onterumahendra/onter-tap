import { describe, expect, it } from 'vitest'
import { applyResult, weightFor } from './repeat'

describe('Leitner repeat', () => {
  it('uses never-seen, box, recency and minimum weights (EC-E10)', () => {
    expect(weightFor(undefined, 1000)).toBe(3)
    expect(weightFor({ seen: 1, correct: 1, wrong: 0, box: 1, lastSeenAt: 500 }, 10000)).toBe(2)
    expect(weightFor({ seen: 1, correct: 1, wrong: 0, box: 5, lastSeenAt: 0 }, 1000)).toBe(0.5)
    expect(weightFor({ seen: 1, correct: 0, wrong: 1, box: 5, lastSeenAt: 1000 }, 1000)).toBe(0.25)
  })

  it('updates first-try and missed items', () => {
    expect(applyResult(undefined, true, 100)).toEqual({ seen: 1, correct: 1, wrong: 0, box: 1, lastSeenAt: 100 })
    expect(applyResult({ seen: 4, correct: 4, wrong: 0, box: 5, lastSeenAt: 1 }, true, 100).box).toBe(5)
    expect(applyResult(undefined, false, 100)).toEqual({ seen: 1, correct: 0, wrong: 1, box: 1, lastSeenAt: 100 })
  })
})

import { describe, expect, it } from 'vitest'
import { mulberry32, sample, shuffle, weightedSampleWithoutReplacement } from './rng'

describe('rng', () => {
  it('is deterministic and shuffles without mutation (EC-E09)', () => {
    const first = mulberry32(42)
    const second = mulberry32(42)
    expect([first(), first(), first()]).toEqual([second(), second(), second()])
    const source = [1, 2, 3, 4]
    expect(shuffle(mulberry32(7), source)).not.toEqual(source)
    expect(source).toEqual([1, 2, 3, 4])
  })

  it('samples and weighted-samples safely', () => {
    expect(sample(mulberry32(1), ['a', 'b'], 0)).toEqual([])
    expect(sample(mulberry32(1), ['a', 'b'], 20)).toHaveLength(2)
    expect(sample(mulberry32(1), [], 2)).toEqual([])
    expect(weightedSampleWithoutReplacement(mulberry32(2), ['a', 'b'], () => 1, 1)).toHaveLength(1)
    expect(weightedSampleWithoutReplacement(mulberry32(2), [], () => 1, 2)).toEqual([])
    expect(weightedSampleWithoutReplacement(mulberry32(3), ['a', 'b'], () => 0, 1)).toHaveLength(1)
    expect(weightedSampleWithoutReplacement(mulberry32(3), ['a', 'b'], () => Number.NaN, 2)).toHaveLength(2)
  })
})

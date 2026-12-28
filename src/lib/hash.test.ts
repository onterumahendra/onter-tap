import { describe, expect, it } from 'vitest'
import { fnv1a } from './hash'

describe('fnv1a', () => {
  it('is deterministic', () => {
    expect(fnv1a('onter-tap')).toBe(fnv1a('onter-tap'))
    expect(fnv1a('one')).not.toBe(fnv1a('two'))
  })
})

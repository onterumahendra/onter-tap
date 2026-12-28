export type Rng = () => number

export function mulberry32(seed: number): Rng {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(rng: Rng, arr: readonly T[]): T[] {
  const result = [...arr]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1))
    const current = result[index]
    const swap = result[swapIndex]
    if (current !== undefined && swap !== undefined) {
      result[index] = swap
      result[swapIndex] = current
    }
  }
  return result
}

export function sample<T>(rng: Rng, arr: readonly T[], n: number): T[] {
  if (n <= 0 || arr.length === 0) return []
  return shuffle(rng, arr).slice(0, Math.min(n, arr.length))
}

export function weightedSampleWithoutReplacement<T>(
  rng: Rng,
  items: readonly T[],
  weightFn: (item: T) => number,
  n: number,
): T[] {
  if (n <= 0 || items.length === 0) return []
  const remaining = [...items]
  const chosen: T[] = []
  const limit = Math.min(n, remaining.length)
  while (chosen.length < limit) {
    const weights = remaining.map((item) => {
      const weight = weightFn(item)
      return Number.isFinite(weight) ? Math.max(0, weight) : 0
    })
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    let roll = rng() * (total > 0 ? total : remaining.length)
    let selectedIndex = remaining.length - 1
    if (total > 0) {
      for (let index = 0; index < weights.length; index += 1) {
        roll -= weights[index] ?? 0
        if (roll < 0) {
          selectedIndex = index
          break
        }
      }
    } else {
      selectedIndex = Math.floor(rng() * remaining.length)
    }
    const selected = remaining[selectedIndex]
    if (selected !== undefined) chosen.push(selected)
    remaining.splice(selectedIndex, 1)
  }
  return chosen
}

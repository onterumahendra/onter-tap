export function randomSeed(): number {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const values = new Uint32Array(1)
    globalThis.crypto.getRandomValues(values)
    return values[0] ?? 0
  }
  return Math.floor((Date.now() ^ (performance.now() * 1000)) >>> 0)
}

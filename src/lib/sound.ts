
let context: AudioContext | undefined

async function getContext(): Promise<AudioContext | undefined> {
  try {
    if (!context) {
      const Constructor =
        window.AudioContext ??
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Constructor) return undefined
      context = new Constructor()
    }
    if (context.state === 'suspended') await context.resume()
    return context
  } catch {
    return undefined
  }
}

async function tone(frequency: number, delay: number, duration: number, soundOn: boolean): Promise<void> {
  if (!soundOn) return
  const audio = await getContext()
  if (!audio) return
  try {
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    const start = audio.currentTime + delay
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.08, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    oscillator.connect(gain)
    gain.connect(audio.destination)
    oscillator.start(start)
    oscillator.stop(start + duration)
  } catch {
    // Fail silently.
  }
}

export async function playCorrect(soundOn: boolean): Promise<void> {
  await tone(523.25, 0, 0.12, soundOn)
  await tone(659.25, 0.12, 0.16, soundOn)
}

export async function playTryAgain(soundOn: boolean): Promise<void> {
  await tone(196, 0, 0.14, soundOn)
}

export async function playFinish(soundOn: boolean): Promise<void> {
  await tone(523.25, 0, 0.12, soundOn)
  await tone(659.25, 0.11, 0.12, soundOn)
  await tone(783.99, 0.22, 0.18, soundOn)
}

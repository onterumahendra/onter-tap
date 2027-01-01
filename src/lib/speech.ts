import type { SessionItem } from '../engine/types'
import { copy } from '../copy/en'

export type SpeechSupport = 'checking' | 'supported' | 'unsupported'

export function cleanSpeechText(text: string): string {
  return text
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\*/gu, '')
    .replace(/___/gu, 'blank')
    .replace(/\s+/gu, ' ')
    .trim()
}

export function chooseSpeechVoice(
  voices: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice | undefined {
  return (
    voices.find((voice) => voice.lang.toLowerCase() === 'en-in') ??
    voices.find((voice) => voice.lang.toLowerCase() === 'en-gb') ??
    voices.find((voice) => voice.lang.toLowerCase() === 'en-us') ??
    voices.find((voice) => /^en-/iu.test(voice.lang)) ??
    voices.find((voice) => voice.default)
  )
}

export function buildQuestionSpeech(item: SessionItem): string {
  if (item.type === 'trueFalse') return copy.trueOrFalseQuestion
  if (item.type === 'matchPairs') return copy.matchPairsSpeech(cleanSpeechText(item.prompt))
  if (item.type === 'sortBaskets') return copy.sortBasketsSpeech(cleanSpeechText(item.prompt))
  if (item.type === 'whoSaid') return copy.whoSaidSpeech(cleanSpeechText(item.quote), item.speakers.map((speaker) => speaker.name).join(', '))
  if (item.type === 'flashcard') return cleanSpeechText(item.front)
  if (item.type === 'picturePick') {
    return copy.speechOptions(cleanSpeechText(item.prompt), item.options.map((option) => option.label).join(', '))
  }
  if (item.type === 'fillGap') {
    return copy.speechOptions(cleanSpeechText(item.sentence.replace('___', 'blank')), item.options.join(', '))
  }
  if (item.type === 'changeWord') {
    return copy.speechOptions(`${cleanSpeechText(item.sentence)}. ${cleanSpeechText(item.instruction)}`, item.options.join(', '))
  }
  return copy.speechOptions(cleanSpeechText(item.prompt), item.options.join(', '))
}

export class SpeechController {
  private voice: SpeechSynthesisVoice | undefined
  private timeout: number | undefined

  isSupported(): Promise<boolean> {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return Promise.resolve(false)
    }
    const synthesis = window.speechSynthesis
    const resolveVoices = () => {
      const voices = synthesis.getVoices()
      this.voice = chooseSpeechVoice(voices)
      return voices.length > 0
    }
    if (resolveVoices()) return Promise.resolve(true)
    return new Promise((resolve) => {
      const finish = (supported: boolean) => {
        if (this.timeout !== undefined) window.clearTimeout(this.timeout)
        synthesis.removeEventListener?.('voiceschanged', onVoices)
        resolve(supported)
      }
      const onVoices = () => {
        const supported = resolveVoices()
        if (supported) finish(true)
      }
      synthesis.addEventListener?.('voiceschanged', onVoices)
      this.timeout = window.setTimeout(() => finish(false), 1500)
    })
  }

  cancel(): void {
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
  }

  speak(text: string, rate = 0.9): void {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    this.cancel()
    const utterance = new SpeechSynthesisUtterance(cleanSpeechText(text))
    utterance.voice = this.voice ?? null
    utterance.rate = rate
    utterance.lang = this.voice?.lang ?? 'en-IN'
    window.speechSynthesis.speak(utterance)
  }
}

export const speech = new SpeechController()

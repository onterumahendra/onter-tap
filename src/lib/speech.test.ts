import { describe, expect, it, vi } from 'vitest'
import { buildQuestionSpeech, cleanSpeechText, chooseSpeechVoice } from './speech'
import type { SessionItem } from '../engine/types'

describe('speech', () => {
  it('cleans emoji, emphasis and gaps', () => {
    expect(cleanSpeechText('The *cat* 🐈___')).toBe('The cat blank')
  })

  it('builds question speech and chooses the correct Indian voice', () => {
    const item: Extract<SessionItem, { type: 'mcq' }> = {
      globalId: 'a',
      category: 'chooseAnswer',
      concepts: [],
      chapterId: 'a',
      type: 'mcq',
      prompt: '*Pick* the answer',
      options: ['one', 'two', 'three'],
      answerIndex: 0,
    }
    expect(buildQuestionSpeech(item)).toBe('Pick the answer. Is it: one, two, three?')
    const voices = [
      { lang: 'en-US', name: 'US', voiceURI: 'us', localService: true, default: false },
      { lang: 'en-IN', name: 'IN', voiceURI: 'in', localService: true, default: false },
      { lang: 'en-GB', name: 'GB', voiceURI: 'gb', localService: true, default: true },
    ] as SpeechSynthesisVoice[]
    expect(chooseSpeechVoice(voices)?.lang).toBe('en-IN')
  })

  it('handles no voices through support check', async () => {
    const synthesis = {
      getVoices: vi.fn(() => []),
      cancel: vi.fn(),
      speak: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('speechSynthesis', synthesis)
    const controller = new (await import('./speech')).SpeechController()
    const result = await controller.isSupported()
    expect(result).toBe(false)
  })
})

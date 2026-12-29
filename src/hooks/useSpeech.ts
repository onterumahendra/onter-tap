import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { speech } from '../lib/speech'
import type { SessionItem } from '../engine/types'
import { buildQuestionSpeech } from '../lib/speech'
import { useSettingsStore } from '../store/settings'

export function useSpeech(item?: SessionItem, text?: string) {
  const location = useLocation()
  const speechRate = useSettingsStore((state) => state.speechRate)
  const [supported, setSupported] = useState<boolean | undefined>(undefined)
  const [hasTapped, setHasTapped] = useState(false)

  useEffect(() => {
    let active = true
    void speech.isSupported().then((value) => {
      if (active) setSupported(value)
    })
    return () => {
      active = false
      speech.cancel()
    }
  }, [])

  useEffect(() => {
    speech.cancel()
  }, [item?.globalId, location.pathname, text])

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) speech.cancel()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  const markTap = () => setHasTapped(true)
  const speak = () => {
    if (!supported || (!item && !text)) return
    markTap()
    speech.speak(text ?? (item ? buildQuestionSpeech(item) : ''), speechRate)
  }

  return { supported: supported === true, speak, markTap, hasTapped }
}

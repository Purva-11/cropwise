import { useState, useEffect, useRef, useCallback } from 'react'

export function useSpeech() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [voices, setVoices] = useState([])
  const [speechError, setSpeechError] = useState(null)
  const [activeVoiceName, setActiveVoiceName] = useState('')

  const utteranceRef = useRef(null)

  // Load and cache voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechError('Text-to-speech is not supported by your browser.')
      return
    }

    const updateVoices = () => {
      try {
        const available = window.speechSynthesis.getVoices()
        if (available && available.length > 0) {
          setVoices(available)
        }
      } catch (err) {
        console.warn('[Speech] Could not retrieve voices:', err)
      }
    }

    updateVoices()
    window.speechSynthesis.onvoiceschanged = updateVoices

    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        window.speechSynthesis.onvoiceschanged = null
      }
    }
  }, [])

  // Voice selection according to the requirement:
  // (en-IN, hi-IN, mr-IN), fall back to hi-IN for Marathi and then to any English voice
  const getVoiceForLanguage = useCallback(
    (langCode) => {
      const allVoices = voices.length > 0 ? voices : window.speechSynthesis?.getVoices() || []
      if (!allVoices || allVoices.length === 0) return null

      const normalized = (langCode || 'en').toLowerCase().trim()

      if (normalized.startsWith('mr')) {
        // 1. Look for Marathi voice
        const mrVoice = allVoices.find((v) => v.lang.toLowerCase().startsWith('mr'))
        if (mrVoice) return mrVoice

        // 2. Fall back to Hindi (hi-IN or hi)
        const hiVoice = allVoices.find(
          (v) => v.lang.toLowerCase().includes('hi-in') || v.lang.toLowerCase().startsWith('hi')
        )
        if (hiVoice) return hiVoice

        // 3. Fall back to Indian English or any English
        const enInVoice = allVoices.find((v) => v.lang.toLowerCase().includes('en-in'))
        if (enInVoice) return enInVoice

        return allVoices.find((v) => v.lang.toLowerCase().startsWith('en')) || allVoices[0]
      }

      if (normalized.startsWith('hi')) {
        // 1. Look for Hindi
        const hiVoice = allVoices.find(
          (v) => v.lang.toLowerCase().includes('hi-in') || v.lang.toLowerCase().startsWith('hi')
        )
        if (hiVoice) return hiVoice

        // 2. Fall back to English
        const enInVoice = allVoices.find((v) => v.lang.toLowerCase().includes('en-in'))
        if (enInVoice) return enInVoice

        return allVoices.find((v) => v.lang.toLowerCase().startsWith('en')) || allVoices[0]
      }

      // Default: English (prefer en-IN)
      const enInVoice = allVoices.find((v) => v.lang.toLowerCase().includes('en-in'))
      if (enInVoice) return enInVoice

      const enVoice = allVoices.find((v) => v.lang.toLowerCase().startsWith('en'))
      if (enVoice) return enVoice

      return allVoices[0] || null
    },
    [voices]
  )

  const speak = useCallback(
    (text, lang = 'en') => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setSpeechError('Text-to-speech is not supported on this device.')
        return
      }

      if (!text || !text.trim()) {
        setSpeechError('No text provided to read.')
        return
      }

      // Stop previous utterance
      window.speechSynthesis.cancel()
      setSpeechError(null)

      const voice = getVoiceForLanguage(lang)
      if (!voice && (!voices || voices.length === 0)) {
        setSpeechError('No speech synthesizer voices loaded yet. Please try again.')
        return
      }

      const utterance = new SpeechSynthesisUtterance(text)
      if (voice) {
        utterance.voice = voice
        utterance.lang = voice.lang
        setActiveVoiceName(`${voice.name} (${voice.lang})`)
      } else {
        utterance.lang = lang === 'mr' ? 'hi-IN' : lang === 'hi' ? 'hi-IN' : 'en-US'
        setActiveVoiceName('Default Browser Voice')
      }

      utterance.rate = 0.95 // Clear conversational cadence
      utterance.pitch = 1.0

      utterance.onstart = () => {
        setIsPlaying(true)
        setIsPaused(false)
      }

      utterance.onend = () => {
        setIsPlaying(false)
        setIsPaused(false)
      }

      utterance.onerror = (e) => {
        if (!['canceled', 'interrupted'].includes(e.error)) {
          console.warn('[Speech] Playback error:', e.error)
          setSpeechError(`Speech synthesis error: ${e.error}`)
        }
        setIsPlaying(false)
        setIsPaused(false)
      }

      utteranceRef.current = utterance
      window.speechSynthesis.speak(utterance)
    },
    [getVoiceForLanguage, voices]
  )

  const pause = useCallback(() => {
    if (window.speechSynthesis && isPlaying && !isPaused) {
      window.speechSynthesis.pause()
      setIsPaused(true)
    }
  }, [isPlaying, isPaused])

  const resume = useCallback(() => {
    if (window.speechSynthesis && isPaused) {
      window.speechSynthesis.resume()
      setIsPaused(false)
    }
  }, [isPaused])

  const stop = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel()
      setIsPlaying(false)
      setIsPaused(false)
    }
  }, [])

  return {
    speak,
    pause,
    resume,
    stop,
    isPlaying,
    isPaused,
    speechError,
    activeVoiceName,
    voicesCount: voices.length,
  }
}

import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Disclaimer from '../components/Disclaimer'
import { useLocationContext } from '../context/LocationContext'
import { useSpeech } from '../hooks/useSpeech'
import { apiUrl } from '../lib/api'

export default function Chat() {
  const { t, i18n } = useTranslation()
  const { location } = useLocationContext()
  const speech = useSpeech()
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const [geminiConfigured, setGeminiConfigured] = useState(null)
  const [configurationCheckFailed, setConfigurationCheckFailed] = useState(false)
  const [fieldContext, setFieldContext] = useState({ location, crop: 'Unknown' })
  const recognitionRef = useRef(null)
  const quickPrompts = [t('chat.prompt1'), t('chat.prompt2'), t('chat.prompt3')]
  const providerUnavailable = geminiConfigured === false || configurationCheckFailed
  const providerStatus = isSending
    ? t('chat.thinking')
    : geminiConfigured === false
      ? t('chat.notConfigured')
      : configurationCheckFailed
        ? t('chat.availabilityUnknown')
        : geminiConfigured === true
          ? t('common.online')
          : t('chat.checkingConfiguration')

  useEffect(() => {
    let active = true
    fetch(apiUrl('/api/health'))
      .then((response) => response.json())
      .then((data) => {
        if (active) setGeminiConfigured(Boolean(data.providers?.gemini))
      })
      .catch(() => {
        if (active) setConfigurationCheckFailed(true)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    async function loadContext() {
      try {
        const [soilResponse, forecastResponse] = await Promise.all([
          fetch(apiUrl(`/api/soil?lat=${location.lat}&lon=${location.lon}`)),
          fetch(apiUrl(`/api/forecast?lat=${location.lat}&lon=${location.lon}`)),
        ])
        const [soil, forecast] = await Promise.all([soilResponse.json(), forecastResponse.json()])
        const preferences = JSON.parse(localStorage.getItem('cropwise_preferences') || '{}')
        if (active) setFieldContext({
          location: { lat: location.lat, lon: location.lon, name: location.name },
          crop: preferences.crops?.[0] || 'Unknown',
          soil: soil.layers?.[0] || null,
          forecast: forecast.daily_forecast?.[0] || null,
        })
      } catch {
        if (active) setFieldContext({ location, crop: 'Unknown', soil: null, forecast: null })
      }
    }
    loadContext()
    return () => { active = false }
  }, [location.lat, location.lon])

  const handleSend = async (textToSend) => {
    const text = textToSend || inputValue
    if (!text.trim() || isSending) return

    const newFarmerMsg = {
      id: Date.now(),
      sender: 'farmer',
      text: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages((prev) => [...prev, newFarmerMsg])
    setInputValue('')
    setIsSending(true)
    setError('')
    try {
      const response = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, context: fieldContext, language: i18n.resolvedLanguage || 'en' }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not get an advisor reply.')
      const newAiMsg = {
        id: Date.now() + 1,
        sender: 'ai',
        text: data.reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      setMessages((prev) => [...prev, newAiMsg])
    } catch (err) {
      setError(err.message)
    } finally {
      setIsSending(false)
    }
  }

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop()
      setIsRecording(false)
      return
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setError(t('chat.speechUnsupported'))
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' }[i18n.resolvedLanguage] || 'hi-IN'
    recognition.interimResults = false
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript
      if (transcript) {
        setInputValue(transcript)
        handleSend(transcript)
      }
    }
    recognition.onerror = (event) => setError(t('chat.recordingError', { error: event.error }))
    recognition.onend = () => setIsRecording(false)
    recognitionRef.current = recognition
    setError('')
    setIsRecording(true)
    recognition.start()
  }

  return (
    <div className="px-4 py-4 sm:px-6 max-w-4xl mx-auto space-y-4">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-label-sm text-cw-on-surface-variant font-medium">{t('chat.advisor')}</span>
            </div>
            <h1 className="text-headline-md font-extrabold text-cw-primary mt-1">{t('chat.heading')}</h1>
            <p className="text-body-sm text-cw-on-surface-variant">
              {t('chat.contextHint')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold ${
              providerUnavailable
                ? 'bg-amber-50 text-amber-900 border border-amber-300'
                : geminiConfigured === true
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                  : 'bg-gray-50 text-gray-700 border border-gray-300'
            }`}>
              <span className={`w-2 h-2 rounded-full ${
                providerUnavailable ? 'bg-amber-500' : geminiConfigured === true ? 'bg-emerald-500 animate-pulse' : 'bg-gray-500'
              }`} />
              {providerStatus}
            </span>
          </div>
        </div>
        {geminiConfigured === false && (
          <p role="status" className="mt-3 text-body-sm text-amber-900">
            {t('chat.geminiNotConfigured')}
          </p>
        )}
        {configurationCheckFailed && geminiConfigured === null && (
          <p role="status" className="mt-3 text-body-sm text-amber-900">
            {t('chat.configurationCheckFailed')}
          </p>
        )}
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar">
        {quickPrompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(prompt)}
            className="whitespace-nowrap px-3.5 py-1.5 rounded-full text-label-md bg-white hover:bg-cw-surface-container border border-cw-outline-variant text-cw-on-surface transition-all flex items-center gap-1.5 shadow-xs"
          >
            <span className="material-symbols-outlined text-sm text-cw-secondary">psychology</span>
            <span>{prompt}</span>
          </button>
        ))}
      </div>

      {/* Chat Messages Box */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-cw-outline-variant min-h-[420px] max-h-[560px] overflow-y-auto space-y-4 flex flex-col">
        {messages.length === 0 && <p className="text-body-sm text-cw-on-surface-variant">{t('chat.empty')}</p>}
        {messages.map((msg) => {
          const isFarmer = msg.sender === 'farmer'

          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2.5 max-w-[85%] sm:max-w-[75%] ${
                isFarmer ? 'self-end flex-row-reverse' : 'self-start'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                  isFarmer
                    ? 'bg-cw-secondary-container text-cw-on-secondary-container'
                    : 'bg-cw-primary text-white'
                }`}
              >
                {isFarmer ? 'ME' : <span className="material-symbols-outlined text-sm">smart_toy</span>}
              </div>

              {/* Message Bubble */}
              <div
                className={`p-4 rounded-2xl text-body-sm shadow-xs ${
                  isFarmer
                    ? 'bg-cw-primary text-white rounded-br-xs'
                    : 'bg-cw-surface-container-low text-cw-on-surface border border-cw-outline-variant rounded-bl-xs'
                }`}
              >
                <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                {!isFarmer && <button type="button" onClick={() => speech.speak(msg.text, i18n.resolvedLanguage || 'en')} className="mt-2 text-label-sm text-cw-secondary flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">volume_up</span>{t('chat.listen')}
                </button>}
                <div
                  className={`text-[10px] mt-1.5 text-right font-medium ${
                    isFarmer ? 'text-cw-primary-fixed-dim' : 'text-cw-on-surface-variant'
                  }`}
                >
                  {msg.time}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Recording Indicator */}
      {isRecording && (
        <div className="p-3 bg-red-50 border border-red-300 rounded-xl text-red-800 text-body-sm flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-600" />
            <span className="font-bold">{t('chat.recordingStatus')}</span>
          </div>
          <span className="text-label-sm font-semibold">{t('chat.recordingHint')}</span>
        </div>
      )}
      {error && <div role="alert" className="p-3 bg-red-50 border border-red-300 rounded-xl text-red-800 text-body-sm">{error}</div>}

      {/* Input Bar */}
      <div className="bg-white rounded-2xl p-2.5 shadow-sm border border-cw-outline-variant flex items-center gap-2">
        <button
          onClick={toggleRecording}
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
            isRecording
              ? 'bg-red-600 text-white animate-bounce'
              : 'bg-cw-surface-container hover:bg-cw-surface-container-high text-cw-primary'
          }`}
          title={t('chat.pressToSpeak')}
          aria-label="Press to speak"
        >
          <span className="material-symbols-outlined text-xl">mic</span>
        </button>

        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={t('chat.placeholder')}
          className="flex-1 px-3 py-2 text-body-sm bg-transparent border-0 focus:outline-none text-cw-on-surface placeholder:text-cw-on-surface-variant/70"
        />

        <button
          onClick={() => handleSend()}
          disabled={isSending}
          className="w-11 h-11 rounded-xl bg-cw-primary hover:bg-cw-primary-container text-white flex items-center justify-center transition-all shadow-xs"
        >
          <span className="material-symbols-outlined text-xl">send</span>
        </button>
      </div>

      <Disclaimer />
    </div>
  )
}

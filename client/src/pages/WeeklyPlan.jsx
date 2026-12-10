import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import Disclaimer from '../components/Disclaimer'
import LocationDetector from '../components/LocationDetector'
import { useLocationContext } from '../context/LocationContext'
import { useSpeech } from '../hooks/useSpeech'
import { apiUrl } from '../lib/api'

export default function WeeklyPlan() {
  const { t, i18n } = useTranslation()
  const { location } = useLocationContext()
  const speech = useSpeech()

  const [forecastData, setForecastData] = useState(null)
  const [climateData, setClimateData] = useState(null)
  const [soilData, setSoilData] = useState(null)
  const [fetchError, setFetchError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [translatedAdvice, setTranslatedAdvice] = useState([])
  const [completedDays, setCompletedDays] = useState(['Mon'])

  // Fetch real 7-day forecast from backend
  useEffect(() => {
    let isCancelled = false
    setIsLoading(true)

    async function loadForecast() {
      try {
        const [forecastResponse, climateResponse, soilResponse] = await Promise.all([
          fetch(apiUrl(`/api/forecast?lat=${location.lat}&lon=${location.lon}`)),
          fetch(apiUrl(`/api/climate?lat=${location.lat}&lon=${location.lon}`)),
          fetch(apiUrl(`/api/soil?lat=${location.lat}&lon=${location.lon}`)),
        ])
        const [forecast, climate, soil] = await Promise.all([
          forecastResponse.json(), climateResponse.json(), soilResponse.json(),
        ])
        if (!forecastResponse.ok) throw new Error(forecast.error || 'Could not load forecast.')
        if (!isCancelled) {
          setForecastData(forecast)
          setClimateData(climateResponse.ok ? climate : null)
          setSoilData(soilResponse.ok ? soil : null)
          setFetchError('')
        }
      } catch (err) {
        if (!isCancelled) setFetchError(err.message)
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }

    loadForecast()
    return () => {
      isCancelled = true
    }
  }, [location.lat, location.lon])

  const isSampleData = forecastData?.sample === true ||
    climateData?.sample === true || soilData?.sample === true

  const toggleDayComplete = (day) => {
    setCompletedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  // Construct real 7-day cards using live forecast
  const planDays = useMemo(() => {
    if (forecastData?.daily_forecast?.length) {
      return forecastData.daily_forecast.map((df, index, days) => {
        const heavyRain = df.precipitation_mm >= 10 || df.precipitation_prob >= 60
        const lightRainTomorrow = days[index + 1] &&
          days[index + 1].precipitation_mm > 0 &&
          days[index + 1].precipitation_mm < 10 &&
          days[index + 1].precipitation_prob >= 30
        const irrigate = Number.isFinite(df.soil_moisture_vwc) &&
          df.soil_moisture_vwc < 25 && df.precipitation_prob < 30
        const safeSpray = df.windspeed_kmh < 15 && df.rain_free_hours >= 6
        const tags = ['Field Scouting']
        const notes = [`Forecast maximum ${df.temp_max}°C; ${df.condition}.`]

        if (heavyRain) notes.push('Heavy-rain risk: avoid fertilizer and chemical application.')
        else if (lightRainTomorrow) {
          tags.push('Fertilize')
          notes.push('Light rain is forecast tomorrow; consider fertilizing today to help move nutrients into the soil.')
        }
        if (irrigate) {
          tags.push('Irrigate')
          notes.push(`Soil moisture estimate is low (${df.soil_moisture_vwc}%). Rain chance is below 30%; irrigate if field conditions agree.`)
        }
        if (safeSpray && !heavyRain) tags.push('Safe Spray Window')
        else if (!safeSpray) notes.push('Do not spray unless wind is below 15 km/h and at least 6 rain-free hours are expected.')
        if (df.soil_moisture_vwc == null) notes.push('Soil moisture forecast is unavailable; check a ground sensor before irrigating.')

        const hasRain = df.precipitation_prob > 30 || df.precipitation_mm > 0
        const badgeColor = hasRain
          ? 'bg-blue-100 text-blue-800'
          : df.temp_max >= 35
          ? 'bg-orange-100 text-orange-800'
          : 'bg-green-100 text-green-800'

        return {
          day: df.day,
          date: df.date.split('-').slice(1).join('/'),
          weather: `${df.temp_max}°C`,
          weatherBadge: df.condition,
          badgeColor,
          tags,
          note: notes.join(' '),
        }
      })
    }
    return []
  }, [forecastData])

  // Dynamic Multi-Language Speech Text for Weekly Summary
  const weeklyBriefingText = useMemo(() => {
    const lang = i18n.language || 'en'
    const irrigationDays = planDays.filter((day) => day.tags.includes('Irrigate')).map((day) => day.day)
    const safeSprayDays = planDays.filter((day) => day.tags.includes('Safe Spray Window')).map((day) => day.day)
    const heavyRainDays = planDays.filter((day) => day.note.includes('Heavy-rain risk')).map((day) => day.day)
    const days = (items, empty) => items.length ? items.join(', ') : empty

    if (lang === 'mr') {
      return `आठवड्याचा शेती आराखडा: सिंचन तपासणीचे दिवस: ${days(irrigationDays, 'नाही')}. सुरक्षित फवारणीची शक्यता असलेले दिवस: ${days(safeSprayDays, 'नाही')}. जोरदार पावसाचा धोका: ${days(heavyRainDays, 'नाही')}. मातीची स्थिती आणि उत्पादनाच्या लेबलनुसार निर्णय घ्या.`
    }
    if (lang === 'hi') {
      return `साप्ताहिक कृषि कार्य योजना: सिंचाई जांच के दिन: ${days(irrigationDays, 'कोई नहीं')}। सुरक्षित छिड़काव की संभावना वाले दिन: ${days(safeSprayDays, 'कोई नहीं')}। भारी वर्षा का जोखिम: ${days(heavyRainDays, 'कोई नहीं')}। मिट्टी की स्थिति और उत्पाद लेबल के अनुसार निर्णय लें।`
    }
    return `Weekly agronomic work plan: Irrigation checks are indicated for ${days(irrigationDays, 'none')}. Safer spray windows are ${days(safeSprayDays, 'none')}. Heavy-rain risk is forecast for ${days(heavyRainDays, 'none')}; avoid fertilizer and chemical applications on those days. Check soil and product labels before acting.`
  }, [i18n.language, planDays])

  useEffect(() => {
    let active = true
    const texts = [weeklyBriefingText, ...planDays.map((day) => day.note)]
    if (!texts.length || i18n.resolvedLanguage === 'en') {
      setTranslatedAdvice(texts)
      return () => { active = false }
    }
    fetch(apiUrl('/api/translate'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts, language: i18n.resolvedLanguage }),
    }).then(async (response) => {
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not translate the weekly advice.')
      if (active) setTranslatedAdvice(data.translations)
    }).catch((error) => {
      if (active) setFetchError(error.message)
    })
    return () => { active = false }
  }, [weeklyBriefingText, planDays, i18n.resolvedLanguage])

  const handlePlayVoice = () => {
    speech.speak(translatedAdvice[0] || weeklyBriefingText, i18n.resolvedLanguage || 'en')
  }

  return (
    <div className="px-4 py-4 sm:px-6 max-w-4xl mx-auto space-y-6">
      {/* Location Detector */}
      <LocationDetector compact={true} />

      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              {/* Show SAMPLE DATA badge ONLY when sample: true */}
              {isSampleData && (
                <span className="text-label-sm uppercase tracking-wider font-extrabold text-cw-secondary bg-cw-secondary-container px-2 py-0.5 rounded-md">
                  {t('common.sampleData')}
                </span>
              )}
              {!isLoading && !isSampleData && forecastData?.sample === false && (
                <span className="text-label-sm uppercase tracking-wider font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Live 7-Day Forecast Synced
                </span>
              )}
              <span className="text-label-sm text-cw-on-surface-variant font-medium">
                {location.isDemo ? 'Baramati Plot 4B' : location.name}
              </span>
            </div>
            <h1 className="text-headline-md font-extrabold text-cw-primary mt-1">
              7-Day Agronomic Work Plan
            </h1>
            <p className="text-body-sm text-cw-on-surface-variant">
              Source: {forecastData?.source || 'Open-Meteo 7-Day Forecast (ECMWF/GFS Numerical Weather Prediction)'}
            </p>
            {fetchError && <p role="alert" className="text-sm text-red-700 mt-1">{fetchError}</p>}
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-cw-surface-container text-cw-on-surface font-bold text-label-md">
              {completedDays.length} / {planDays.length} Tasks Done
            </span>
          </div>
        </div>
      </div>

      {/* Audio Briefing Card with Working Speech Synthesis */}
      <div className="bg-cw-primary text-white rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-cw-secondary-container text-cw-on-secondary-container flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-2xl">headphones</span>
            </div>
            <div>
              <h2 className="text-headline-sm font-bold text-cw-primary-fixed">Weekly Audio Summary</h2>
              <p className="text-body-sm text-cw-primary-fixed-dim mt-0.5">
                "{translatedAdvice[0] || weeklyBriefingText}"
              </p>
              {speech.activeVoiceName && (
                <p className="text-[11px] text-cw-primary-fixed-dim mt-0.5">
                  Voice Engine: {speech.activeVoiceName}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            {!speech.isPlaying && !speech.isPaused && (
              <button
                type="button"
                onClick={handlePlayVoice}
                className="px-4 py-2 bg-cw-secondary-container hover:bg-cw-secondary-fixed text-cw-on-secondary-container font-bold rounded-xl text-body-sm flex items-center gap-1.5 transition-all shadow-sm"
              >
                <span className="material-symbols-outlined text-lg">play_arrow</span>
                <span>{t('common.readAloud')}</span>
              </button>
            )}

            {speech.isPlaying && !speech.isPaused && (
              <button
                type="button"
                onClick={speech.pause}
                className="px-3.5 py-2 bg-amber-400 hover:bg-amber-500 text-black font-bold rounded-xl text-body-sm flex items-center gap-1.5 transition-all shadow-sm"
              >
                <span className="material-symbols-outlined text-lg">pause</span>
                <span>Pause</span>
              </button>
            )}

            {speech.isPaused && (
              <button
                type="button"
                onClick={speech.resume}
                className="px-3.5 py-2 bg-emerald-400 hover:bg-emerald-500 text-black font-bold rounded-xl text-body-sm flex items-center gap-1.5 transition-all shadow-sm"
              >
                <span className="material-symbols-outlined text-lg">play_arrow</span>
                <span>Resume</span>
              </button>
            )}

            {(speech.isPlaying || speech.isPaused) && (
              <button
                type="button"
                onClick={speech.stop}
                className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all"
                title="Stop Speech"
              >
                <span className="material-symbols-outlined text-lg">stop</span>
              </button>
            )}

            <a
              href={`https://wa.me/?text=${encodeURIComponent(`CropWise weekly plan for ${fieldName}: ${plan.length} planned actions.`)}`}
              target="_blank"
              rel="noreferrer"
              className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all"
              title="Share via WhatsApp"
            >
              <span className="material-symbols-outlined text-lg">share</span>
            </a>
          </div>
        </div>

        {speech.speechError && (
          <div className="p-2 rounded-lg bg-red-900/60 text-red-200 text-xs">
            {speech.speechError}
          </div>
        )}
      </div>

      {/* 7 Days Cards */}
      <div className="space-y-3">
        {planDays.map((planItem, idx) => {
          const isDone = completedDays.includes(planItem.day)
          return (
            <div
              key={`${planItem.day}-${idx}`}
              className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                isDone
                  ? 'bg-cw-surface-container-low border-cw-outline-variant opacity-85'
                  : 'bg-white border-cw-outline-variant shadow-sm'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Day + Date + Weather */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleDayComplete(planItem.day)}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-all ${
                      isDone
                        ? 'bg-cw-secondary border-cw-secondary text-white'
                        : 'border-cw-outline hover:border-cw-secondary text-transparent'
                    }`}
                  >
                    <span className="material-symbols-outlined text-base font-bold">check</span>
                  </button>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-headline-sm font-extrabold text-cw-primary">{planItem.day}</span>
                      <span className="text-body-sm font-semibold text-cw-on-surface-variant">({planItem.date})</span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${planItem.badgeColor || 'bg-cw-surface-container'}`}>
                        {planItem.weather} {planItem.weatherBadge && `• ${planItem.weatherBadge}`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {planItem.tags?.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-cw-secondary-container/50 text-cw-on-secondary-container border border-cw-secondary-container"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Note / Action Detail */}
              <div className="mt-3 pl-10 text-body-sm text-cw-on-surface leading-relaxed">
                <p className={isDone ? 'line-through text-cw-on-surface-variant' : ''}>
                  {translatedAdvice[idx + 1] || planItem.note}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      <Disclaimer />
    </div>
  )
}

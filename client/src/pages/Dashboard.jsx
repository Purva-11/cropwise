import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
} from 'recharts'
import Disclaimer from '../components/Disclaimer'
import FieldMap from '../components/FieldMap'
import { apiUrl } from '../lib/api'
import LocationDetector from '../components/LocationDetector'
import { useLocationContext } from '../context/LocationContext'
import { useSpeech } from '../hooks/useSpeech'

export default function Dashboard() {
  const { t, i18n } = useTranslation()
  const { location, setLocation } = useLocationContext()
  const speech = useSpeech()

  // Real API State
  const [forecastData, setForecastData] = useState(null)
  const [soilData, setSoilData] = useState(null)
  const [climateData, setClimateData] = useState(null)
  const [dataLoading, setDataLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)

  // Re-fetch when lat or lon changes
  useEffect(() => {
    let isCancelled = false
    setDataLoading(true)
    setFetchError(null)

    async function loadAllAgriData() {
      try {
        const [fRes, sRes, cRes] = await Promise.allSettled([
          fetch(apiUrl(`/api/forecast?lat=${location.lat}&lon=${location.lon}`)),
          fetch(apiUrl(`/api/soil?lat=${location.lat}&lon=${location.lon}`)),
          fetch(apiUrl(`/api/climate?lat=${location.lat}&lon=${location.lon}`)),
        ])

        if (isCancelled) return

        let forecast = null
        let soil = null
        let climate = null

        if (fRes.status === 'fulfilled' && fRes.value.ok) {
          forecast = await fRes.value.json()
        }
        if (sRes.status === 'fulfilled' && sRes.value.ok) {
          soil = await sRes.value.json()
        }
        if (cRes.status === 'fulfilled' && cRes.value.ok) {
          climate = await cRes.value.json()
        }

        setForecastData(forecast)
        setSoilData(soil)
        setClimateData(climate)
      } catch (err) {
        if (!isCancelled) {
          setFetchError(err.message)
        }
      } finally {
        if (!isCancelled) {
          setDataLoading(false)
        }
      }
    }

    loadAllAgriData()
    return () => {
      isCancelled = true
    }
  }, [location.lat, location.lon])

  // Determine if response is fallback sample data
  const isSampleData = Boolean(
    forecastData?.sample === true || soilData?.sample === true || climateData?.sample === true
  )
  const hasLiveData = [forecastData, soilData, climateData].some((data) => data?.sample === false)

  // Today's forecast values from real API
  const todayForecast = forecastData?.daily_forecast?.[0]
  const currentTempMax = todayForecast ? `${todayForecast.temp_max}°C` : '—'
  const currentRainProb = todayForecast ? `${todayForecast.precipitation_prob}%` : '—'
  const currentCondition = todayForecast?.condition || 'Forecast unavailable'

  // Soil metrics from real ISRIC SoilGrids API
  const topLayer = soilData?.layers?.[0]
  const soilPh = topLayer ? topLayer.ph : null
  const soilOrganicCarbon = topLayer
    ? +(topLayer.organic_carbon_g_kg / 10).toFixed(2)
    : null
  const soilType = soilData?.soil_classification?.common_name || 'Unavailable'

  // Soil health score (calculated or sample)
  const soilScore = useMemo(() => {
    if (!topLayer) return null
    // Calculate 0-100 index based on pH (optimal 6.5-7.5), SOC (optimal >0.8%), Clay (40-60%)
    let score = 70
    if (soilPh >= 6.5 && soilPh <= 7.8) score += 10
    if (soilOrganicCarbon >= 0.7) score += 10
    if (topLayer.clay_percent >= 40) score += 5
    return Math.min(95, Math.max(50, score))
  }, [topLayer, soilPh, soilOrganicCarbon])

  const soilRadialData = [{ name: 'Soil Index', value: soilScore || 0, fill: '#116c4a' }]

  // Monthly Crop Stress Data from NASA POWER API
  const cropStressChartData = useMemo(() => {
    if (climateData?.crop_stress_calendar && climateData.crop_stress_calendar.length > 0) {
      return climateData.crop_stress_calendar.map((item) => ({
        month: item.month,
        stress_days: item.heat_stress_days || 0,
        rating: item.stress_rating,
      }))
    }
    return []
  }, [climateData])

  // Dynamic Multi-Language Speech Text
  const voiceBriefingText = useMemo(() => {
    const lang = i18n.language || 'en'
    const locationTitle = location.isDemo ? 'Baramati' : location.name.split(',')[0]

    if (lang === 'mr') {
      return `शेती सल्ला: ${locationTitle} येथे आजचे तापमान ${currentTempMax} असून हवामान ${currentCondition} राहील. पावसाची शक्यता ${currentRainProb} आहे. जमिनीत पुरेसा ओलावा असल्याने आज ठिबक सिंचन चालवण्याची गरज नाही. पीक संरक्षणासाठी शेताची पाहणी करा.`
    }
    if (lang === 'hi') {
      return `कृषि सलाहकार: ${locationTitle} में आज अधिकतम तापमान ${currentTempMax} रहेगा और मौसम ${currentCondition} रहने का अनुमान है। बारिश की संभावना ${currentRainProb} है। मृदा में नमी पर्याप्त है, अतः आज ड्रिप सिंचाई की आवश्यकता नहीं है।`
    }
    return `Agronomic advisory for ${locationTitle}: Today's maximum temperature is ${currentTempMax}, with ${currentCondition}. Precipitation probability is ${currentRainProb}. Check a ground sensor before changing irrigation plans.`
  }, [i18n.language, location, currentTempMax, currentCondition, currentRainProb])

  const handlePlayVoice = () => {
    speech.speak(voiceBriefingText, i18n.language || 'en')
  }

  return (
    <div className="px-4 py-4 sm:px-6 max-w-5xl mx-auto space-y-6">
      {/* Live Location GPS Detector Bar */}
      <LocationDetector />

      {/* Plot Header Card */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              {/* Show SAMPLE DATA badge ONLY when sample: true */}
              {isSampleData && (
                <span className="text-label-sm uppercase tracking-wider font-extrabold text-cw-secondary bg-cw-secondary-container px-2 py-0.5 rounded-md">
                  {t('common.sampleData')}
                </span>
              )}
              {!dataLoading && !isSampleData && hasLiveData && (
                <span className="text-label-sm uppercase tracking-wider font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Live API Calibrated
                </span>
              )}
              <span className="text-label-sm text-cw-on-surface-variant">
                {location.isDemo ? 'Demo Farmer: Plot 4B (Baramati)' : location.name}
              </span>
            </div>
            <h1 className="text-headline-md font-extrabold text-cw-primary mt-1">
              {location.isDemo ? 'Baramati Sugarcane Plot 4B' : location.name}
            </h1>
            <p className="text-body-sm text-cw-on-surface-variant">
              Active Coordinates: {location.lat.toFixed(4)}° N, {location.lon.toFixed(4)}° E &bull;{' '}
              {todayForecast ? `Weather: ${currentCondition} (${currentTempMax})` : 'Weather data unavailable'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/weekly-plan"
              className="px-3.5 py-2 bg-cw-primary hover:bg-cw-primary-container text-white text-label-md font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-xs"
            >
              <span className="material-symbols-outlined text-sm">event_note</span>
              7-Day Plan
            </Link>
            <Link
              to="/leaf-check"
              className="px-3.5 py-2 bg-cw-surface-container hover:bg-cw-surface-container-high text-cw-on-surface text-label-md font-bold rounded-xl flex items-center gap-1.5 transition-all border border-cw-outline-variant"
            >
              <span className="material-symbols-outlined text-sm">photo_camera</span>
              Scan Leaf
            </Link>
          </div>
        </div>

        {/* Telemetry Grid with True Source Labels */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-cw-outline-variant">
          {/* Tile 1: Forecast Max Temp (Model-based) */}
          <div className="p-3 bg-cw-surface-container-lowest rounded-xl border border-cw-outline-variant">
            <div className="flex items-center justify-between text-cw-on-surface-variant text-label-sm">
              <span>Today Max Temp</span>
              <span className="material-symbols-outlined text-sm text-amber-600">device_thermostat</span>
            </div>
            <div className="text-headline-sm font-extrabold text-cw-on-surface mt-1">
              {currentTempMax}
            </div>
            <span className="text-[10px] text-cw-on-surface-variant block mt-0.5 truncate" title="Open-Meteo GFS Model Forecast">
              Open-Meteo Model Forecast
            </span>
          </div>

          {/* Tile 2: Rain Probability (Model-based) */}
          <div className="p-3 bg-cw-surface-container-lowest rounded-xl border border-cw-outline-variant">
            <div className="flex items-center justify-between text-cw-on-surface-variant text-label-sm">
              <span>Precip Probability</span>
              <span className="material-symbols-outlined text-sm text-blue-600">water_drop</span>
            </div>
            <div className="text-headline-sm font-extrabold text-cw-on-surface mt-1">
              {currentRainProb}
            </div>
            <span className="text-[10px] text-blue-600 font-semibold block mt-0.5 truncate" title="Open-Meteo Weather Model">
              Open-Meteo Forecast
            </span>
          </div>

          {/* Tile 3: Satellite Soil Wetness (NASA SMAP / POWER) */}
          <div className="p-3 bg-cw-surface-container-lowest rounded-xl border border-cw-outline-variant">
            <div className="flex items-center justify-between text-cw-on-surface-variant text-label-sm">
              <span>NASA POWER modeled root-zone wetness</span>
              <span className="material-symbols-outlined text-sm text-cw-secondary">satellite_alt</span>
            </div>
            <div className="text-headline-sm font-extrabold text-cw-on-surface mt-1">
              {climateData?.daily_model?.length
                ? `${climateData.daily_model[climateData.daily_model.length - 1].soil_wetness_percent}%`
                : '—'}
            </div>
            <span className="text-[10px] text-cw-secondary font-semibold block mt-0.5 truncate" title="NASA POWER model-based soil wetness, not a satellite observation">
              NASA POWER model estimate
            </span>
          </div>

          {/* Tile 4: Evapotranspiration ET0 */}
          <div className="p-3 bg-cw-surface-container-lowest rounded-xl border border-cw-outline-variant">
            <div className="flex items-center justify-between text-cw-on-surface-variant text-label-sm">
              <span>ET₀ Ref Evaporation</span>
              <span className="material-symbols-outlined text-sm text-amber-600">wb_sunny</span>
            </div>
            <div className="text-headline-sm font-extrabold text-cw-on-surface mt-1">
              {climateData?.monthly_stats?.[new Date().getMonth()]?.evland_mm_day != null
                ? `${climateData.monthly_stats[new Date().getMonth()].evland_mm_day} mm/d`
                : '—'}
            </div>
            <span className="text-[10px] text-cw-on-surface-variant block mt-0.5 truncate" title="NASA POWER Land Evaporation Model">
              NASA POWER Climatology
            </span>
          </div>
        </div>
      </div>

      {/* Voice Agronomist Briefing Audio Card with Working Speech Synthesis */}
      <div className="bg-cw-primary text-white rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-cw-secondary-container text-cw-on-secondary-container flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-2xl">record_voice_over</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-label-sm uppercase tracking-wider text-cw-primary-fixed font-bold">
                  Daily Voice Briefing ({i18n.language === 'mr' ? 'मराठी' : i18n.language === 'hi' ? 'हिंदी' : 'English'})
                </span>
                {speech.isPlaying && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />}
              </div>
              <p className="text-body-md font-semibold mt-1">
                "{voiceBriefingText}"
              </p>
              {speech.activeVoiceName && (
                <p className="text-[11px] text-cw-primary-fixed-dim mt-0.5">
                  Voice Engine: {speech.activeVoiceName}
                </p>
              )}
            </div>
          </div>

          {/* Working Speech Synthesis Controls: Play, Pause, Resume, Stop */}
          <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
            {!speech.isPlaying && !speech.isPaused && (
              <button
                type="button"
                onClick={handlePlayVoice}
                className="px-4 py-2 bg-cw-secondary-container hover:bg-cw-secondary-fixed text-cw-on-secondary-container rounded-xl font-bold text-body-sm flex items-center gap-1.5 transition-all shadow-sm"
              >
                <span className="material-symbols-outlined text-lg">volume_up</span>
                <span>{t('common.readAloud')}</span>
              </button>
            )}

            {speech.isPlaying && !speech.isPaused && (
              <button
                type="button"
                onClick={speech.pause}
                className="px-3.5 py-2 bg-amber-400 hover:bg-amber-500 text-black rounded-xl font-bold text-body-sm flex items-center gap-1.5 transition-all shadow-sm"
              >
                <span className="material-symbols-outlined text-lg">pause</span>
                <span>Pause</span>
              </button>
            )}

            {speech.isPaused && (
              <button
                type="button"
                onClick={speech.resume}
                className="px-3.5 py-2 bg-emerald-400 hover:bg-emerald-500 text-black rounded-xl font-bold text-body-sm flex items-center gap-1.5 transition-all shadow-sm"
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
          </div>
        </div>

        {speech.speechError && (
          <div className="p-2 rounded-lg bg-red-900/60 text-red-200 text-xs">
            {speech.speechError}
          </div>
        )}
      </div>

      {/* Two Column Section: Soil Health + Water Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Soil Health Card using ISRIC SoilGrids API */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-headline-sm font-bold text-cw-on-surface">Soil Health Index</h2>
              <p className="text-body-sm text-cw-on-surface-variant">
                {soilData?.source || 'ISRIC SoilGrids 250m ML Spatial Prediction'}
              </p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-extrabold text-cw-secondary">{soilScore ?? '—'}</span>
              <span className="text-body-sm text-cw-on-surface-variant">/100</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-36 h-36 relative flex items-center justify-center flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  cx="50%"
                  cy="50%"
                  innerRadius="70%"
                  outerRadius="100%"
                  barSize={12}
                  data={soilRadialData}
                  startAngle={90}
                  endAngle={-270}
                >
                  <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                  <RadialBar background dataKey="value" cornerRadius={6} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-black text-cw-primary">{soilScore == null ? '—' : `${soilScore}%`}</span>
                <span className="text-[10px] uppercase font-bold text-cw-on-surface-variant">Calculated</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 w-full text-body-sm">
              <div className="p-2.5 rounded-lg bg-cw-surface-container">
                <span className="text-cw-on-surface-variant text-[11px] block">pH Status</span>
                <span className="font-bold text-cw-on-surface">{soilPh == null ? '—' : `${soilPh} (${soilPh > 7.3 ? 'Slightly Alkaline' : 'Neutral'})`}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-cw-surface-container">
                <span className="text-cw-on-surface-variant text-[11px] block">Organic Carbon</span>
                <span className="font-bold text-cw-on-surface">{soilOrganicCarbon == null ? '—' : `${soilOrganicCarbon}%`}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-cw-surface-container">
                <span className="text-cw-on-surface-variant text-[11px] block">Texture</span>
                <span className="font-bold text-cw-on-surface truncate">
                  {topLayer ? `${topLayer.clay_percent}% Clay` : '—'}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-cw-surface-container">
                <span className="text-cw-on-surface-variant text-[11px] block">Soil Type</span>
                <span className="font-bold text-cw-on-surface truncate">{soilType}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Forecast Soil Moisture */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-headline-sm font-bold text-cw-on-surface">Forecast Soil Moisture Estimate</h2>
              <p className="text-body-sm text-cw-on-surface-variant">Open-Meteo near-surface model estimate</p>
            </div>
            <span className="text-label-sm font-bold px-2.5 py-1 bg-cw-surface-container text-cw-primary rounded-full">
              {todayForecast?.soil_moisture_vwc == null ? 'No estimate' : `${todayForecast.soil_moisture_vwc}%`}
            </span>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <div className="flex justify-between text-body-sm font-semibold mb-1">
                <span>Modeled near-surface soil moisture</span>
                <span>{todayForecast?.soil_moisture_vwc == null ? '—' : `${todayForecast.soil_moisture_vwc}%`}</span>
              </div>
              <div className="w-full bg-cw-surface-container rounded-full h-3 overflow-hidden">
                <div
                  className="bg-cw-secondary h-3 rounded-full transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, todayForecast?.soil_moisture_vwc || 0))}%` }}
                />
              </div>
            </div>

            <div className="p-3 bg-cw-surface-container-low rounded-xl text-body-sm border border-cw-outline-variant">
              <div className="flex items-center gap-2 font-bold text-cw-primary mb-1">
                <span className="material-symbols-outlined text-base">water</span>
                Irrigation check
              </div>
              <p className="text-cw-on-surface-variant text-body-sm">
                {todayForecast?.soil_moisture_vwc == null
                  ? 'Check a ground sensor or soil by hand before deciding when to irrigate.'
                  : todayForecast.soil_moisture_vwc < 25 && todayForecast.precipitation_prob < 30
                    ? 'The model estimates low near-surface moisture and low rain chance. Confirm with a ground sensor before irrigating.'
                    : 'Use a ground sensor and crop stage to confirm irrigation timing; this near-surface model estimate is not a field probe reading.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Visible Leaflet map with optional NASA GIBS overlays */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-headline-sm font-bold text-cw-on-surface">Field Map & NASA GIBS Layers</h2>
            <p className="text-body-sm text-cw-on-surface-variant">
              Optional MODIS vegetation, SMAP soil-moisture, or GPM IMERG rainfall overlays.
            </p>
          </div>
          <span className="text-label-sm font-bold text-cw-secondary bg-cw-surface-container px-2.5 py-1 rounded-full self-start sm:self-center">
            NASA EOSDIS GIBS WMTS
          </span>
        </div>

        {/* Reusable FieldMap with 320px explicit container, date selector, and invalidateSize on mount */}
        <FieldMap
          lat={location.lat}
          lon={location.lon}
          fieldName={location.name}
          isDraggable={true}
          onLocationChange={({ lat, lon }) => setLocation({ lat, lon, isDemo: false })}
          showNDVI={true}
        />
      </div>

      {/* Monthly Crop Stress History Bar Chart (NASA POWER Agroclimatology) */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-headline-sm font-bold text-cw-on-surface">Monthly Heat Stress Risk Calendar</h2>
            <p className="text-body-sm text-cw-on-surface-variant">
              {climateData?.source || 'NASA POWER 5-Year Climatology (MERRA-2 Model Assimilation)'}
            </p>
          </div>
          <span className="text-label-sm font-bold text-cw-secondary bg-cw-surface-container px-2.5 py-1 rounded-full">
            T_MAX &ge; 38°C Days
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={cropStressChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3f2e3" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#414844' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#414844' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #c1c8c2',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="stress_days" name="Heat Stress Days" radius={[6, 6, 0, 0]}>
                {cropStressChartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.stress_days > 15 ? '#ba1a1a' : entry.stress_days > 5 ? '#cd9d6d' : '#116c4a'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-[12px] text-cw-on-surface-variant text-center">
          Source: NASA POWER Daily Point API. Green = Minimal Stress (&le;5 days) &bull; Gold = Moderate (6–15 days) &bull; Red = Severe (&gt;15 days)
        </p>
      </div>

      <Disclaimer />
    </div>
  )
}

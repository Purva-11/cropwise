import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from 'recharts'
import Disclaimer from '../components/Disclaimer'
import LocationDetector from '../components/LocationDetector'
import { useLocationContext } from '../context/LocationContext'
import {
  ROTATION_STRATEGIES as SAMPLE_ROTATION_STRATEGIES,
  ROTATION_FAQ,
} from '../data/sampleData'
import { apiUrl } from '../lib/api'

export default function Rotations() {
  const { t, i18n } = useTranslation()
  const { location } = useLocationContext()

  const [climateData, setClimateData] = useState(null)
  const [soilData, setSoilData] = useState(null)
  const [forecastData, setForecastData] = useState(null)
  const [cropTraits, setCropTraits] = useState([])
  const [loading, setLoading] = useState(true)

  const [selectedStrategy, setSelectedStrategy] = useState('legume')
  const [rainfallChange, setRainfallChange] = useState(0)
  const [temperatureChange, setTemperatureChange] = useState(0)
  const [openFaq, setOpenFaq] = useState(0)
  const [translatedText, setTranslatedText] = useState([])
  const [fetchError, setFetchError] = useState('')

  // Re-fetch when lat or lon changes
  useEffect(() => {
    let isCancelled = false
    setLoading(true)

    async function loadRotationData() {
      try {
        const [cRes, sRes, fRes, traitsRes] = await Promise.allSettled([
          fetch(apiUrl(`/api/climate?lat=${location.lat}&lon=${location.lon}`)),
          fetch(apiUrl(`/api/soil?lat=${location.lat}&lon=${location.lon}`)),
          fetch(apiUrl(`/api/forecast?lat=${location.lat}&lon=${location.lon}`)),
          fetch(apiUrl('/api/crop-traits')),
        ])

        if (isCancelled) return

        if (cRes.status === 'fulfilled' && cRes.value.ok) {
          setClimateData(await cRes.value.json())
        }
        if (sRes.status === 'fulfilled' && sRes.value.ok) {
          setSoilData(await sRes.value.json())
        }
        if (fRes.status === 'fulfilled' && fRes.value.ok) setForecastData(await fRes.value.json())
        if (traitsRes.status === 'fulfilled' && traitsRes.value.ok) {
          setCropTraits((await traitsRes.value.json()).traits || [])
        }
      } catch (err) {
        if (!isCancelled) setFetchError(err.message)
      } finally {
        if (!isCancelled) setLoading(false)
      }
    }

    loadRotationData()
    return () => {
      isCancelled = true
    }
  }, [location.lat, location.lon])

  const isSampleData = Boolean(
    climateData?.sample === true || soilData?.sample === true ||
    forecastData?.sample === true
  )

  // Calculate annual rainfall sum from NASA POWER monthly stats
  const annualRainfallMm = useMemo(() => {
    if (climateData?.monthly_stats && climateData.monthly_stats.length === 12) {
      return Math.round(
        climateData.monthly_stats.reduce((acc, m) => acc + (m.rainfall_mm || 0), 0)
      )
    }
    return null
  }, [climateData])

  const soilType = soilData?.soil_classification?.common_name || 'Unavailable'

  // Dynamic 3-Year Nitrogen Trajectory influenced by climate data
  const nitrogenTrajectory = useMemo(() => {
    const baseN = 120
    const deficitFactor = 1 + rainfallChange * 0.005 - temperatureChange * 0.015
    return [
      { year: 'Year 1', mono: Math.round(baseN * deficitFactor), legume: baseN, drought: baseN },
      { year: 'Year 2', mono: Math.round(110 * deficitFactor), legume: Math.round(145 * deficitFactor), drought: Math.round(135 * deficitFactor) },
      { year: 'Year 3', mono: Math.round(95 * deficitFactor), legume: Math.round(165 * deficitFactor), drought: Math.round(148 * deficitFactor) },
    ]
  }, [rainfallChange, temperatureChange])

  const strategies = useMemo(() => {
    const preferences = JSON.parse(localStorage.getItem('cropwise_preferences') || '{}')
    const cropIds = preferences.crops || []
    const cropNames = {
      sugarcane: 'Sugarcane',
      soybean: 'Soybean',
      cotton: 'Cotton',
      onion: 'Onion',
      wheat: 'Wheat',
      maize: 'Maize',
      rice: 'Rice (Paddy)',
    }
    const currentCrop = cropNames[cropIds[0]] || (location.isDemo ? 'Sugarcane' : 'Maize')
    const lookup = new Map(cropTraits.map((trait) => [trait.crop.toLowerCase(), trait]))
    const scoreCrop = (crop) => lookup.get(crop.toLowerCase())
    const strategyCrops = {
      mono: [currentCrop],
      legume: [currentCrop, currentCrop === 'Soybean' ? 'Chickpea' : 'Soybean'],
      drought: ['Pearl Millet (Bajra)', 'Green Gram (Moong)'],
    }
    const waterScore = (trait) => ({ low: 9, medium: 7, high: 4, 'very high': 2 }[(trait?.water_need || '').toLowerCase()] || 5)
    const erosionScore = (trait) => ({ low: 3, moderate: 6, high: 8, excellent: 10 }[(trait?.erosion_protection || '').toLowerCase()] || 5)
    const incomeScore = (trait) => ({ low: 3, medium: 5, high: 8, 'very high': 9 }[(trait?.income_level || '').toLowerCase()] || 5)
    const scoresFor = (crops) => {
      const traits = crops.map(scoreCrop).filter(Boolean)
      const average = (selector) => traits.length
        ? traits.reduce((total, trait) => total + selector(trait), 0) / traits.length
        : 5
      const topSoil = soilData?.layers?.[0]
      const soilMoisture = forecastData?.daily_forecast?.[0]?.soil_moisture_vwc
      const soilAdjustment = topSoil
        ? (Number(topSoil.organic_carbon_g_kg) >= 10 ? 1 : 0) +
          (Number(topSoil.ph) >= 5.5 && Number(topSoil.ph) <= 7.8 ? 0.5 : -1)
        : 0
      const rainfallPressure = annualRainfallMm == null ? 0 : Math.max(0, annualRainfallMm - 700) / 500
      const moistureAdjustment = Number.isFinite(soilMoisture) ? (soilMoisture - 25) * 0.08 : 0
      const rainAdjustedWater = Math.max(0, Math.min(10,
        average(waterScore) + rainfallChange / 10 - temperatureChange * 0.7 + moistureAdjustment
      ))
      return {
        water: +rainAdjustedWater.toFixed(1),
        soil: +Math.max(0, Math.min(10, average((trait) => trait.n_fixing ? 8.5 : 5) +
          (crops.length > 1 ? 0.5 : 0) + soilAdjustment)).toFixed(1),
        erosion: +Math.max(0, Math.min(10, average(erosionScore) - rainfallPressure -
          Math.max(0, rainfallChange) / 30)).toFixed(1),
        income: +Math.max(0, Math.min(10, average(incomeScore) +
          rainfallChange / 30 - temperatureChange * 0.2)).toFixed(1),
        risk: +Math.max(0, Math.min(10, (average(waterScore) + 10 - average(incomeScore)) / 2 -
          temperatureChange * 0.4 - Math.max(0, -moistureAdjustment))).toFixed(1),
      }
    }
    const priorities = preferences.priorities || []
    const weights = { water: 1, soil: 1, erosion: 1, income: 1, risk: 1 }
    priorities.forEach((priority) => {
      const dimension = priority === 'yield' || priority === 'cost' ? 'income' : priority
      if (weights[dimension] !== undefined) weights[dimension] += 1.5
    })
    const totalWeight = Object.values(weights).reduce((sum, weight) => sum + weight, 0)
    return SAMPLE_ROTATION_STRATEGIES.map((strategy) => {
      const crops = strategyCrops[strategy.id]
      const scores = scoresFor(crops)
      const weightedScore = Object.entries(scores).reduce(
        (sum, [dimension, score]) => sum + score * weights[dimension], 0
      ) / totalWeight
      return {
        ...strategy,
        crops,
        scores,
        weightedScore: +weightedScore.toFixed(1),
        why: `${crops.join(' → ')} matches the live climate and soil context, adjusted by your priorities.`,
        dataUsed: `${climateData?.source || 'NASA POWER unavailable'} · ${soilData?.source || 'SoilGrids unavailable'} · ${forecastData?.source || 'Open-Meteo unavailable'} · rainfall ${annualRainfallMm ?? '—'} mm · soil moisture ${forecastData?.daily_forecast?.[0]?.soil_moisture_vwc ?? '—'}%`,
        benefits: strategy.id === 'mono'
          ? 'Keeps the current crop and management familiar.'
          : strategy.id === 'legume'
            ? 'A legume can contribute biological nitrogen and diversify the sequence.'
            : 'Lower-water crops and a cover phase can reduce exposure to dry conditions.',
        risks: strategy.id === 'mono'
          ? 'Repeated cropping can sustain crop-specific pests and nutrient depletion.'
          : 'Market, local cultivar, planting-window, and soil constraints can change outcomes.',
      }
    }).sort((a, b) => b.weightedScore - a.weightedScore)
  }, [cropTraits, rainfallChange, temperatureChange, climateData, soilData, forecastData, annualRainfallMm, location.isDemo])

  useEffect(() => {
    let active = true
    const explanations = strategies.flatMap((strategy) => [
      strategy.desc, strategy.why, strategy.dataUsed, strategy.benefits, strategy.risks,
      'What we do not know: field history, cultivar, irrigation access, local prices, and current pest pressure.',
      'Needs review by a local agricultural expert before changing the crop plan.',
    ]).concat(ROTATION_FAQ.map((item) => item.a))
    const language = i18n.resolvedLanguage || 'en'
    if (language === 'en') {
      setTranslatedText(explanations)
      return () => { active = false }
    }
    fetch(apiUrl('/api/translate'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: explanations, language }),
    }).then(async (response) => {
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not translate rotation advice.')
      if (active) setTranslatedText(data.translations)
    }).catch((error) => { if (active) setFetchError(error.message) })
    return () => { active = false }
  }, [strategies, i18n.resolvedLanguage])

  return (
    <div className="px-4 py-4 sm:px-6 max-w-5xl mx-auto space-y-6">
      {/* Location Detector */}
      <LocationDetector compact={true} />

      {/* Header Banner */}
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
              {!loading && !isSampleData && climateData?.sample === false && (
                <span className="text-label-sm uppercase tracking-wider font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  NASA POWER Climatology Synced
                </span>
              )}
              <span className="text-label-sm text-cw-on-surface-variant font-medium">
                  Annual Rainfall: ~{annualRainfallMm} mm &bull; Soil: {soilType}
                </span>
            </div>
            <h1 className="text-headline-md font-extrabold text-cw-primary mt-1">
              Crop Rotation & Soil Biology Strategies
            </h1>
            <p className="text-body-sm text-cw-on-surface-variant">
              Sources: {climateData?.source || 'NASA POWER 5-Year Climatology'} &bull; {soilData?.source || 'ISRIC SoilGrids 250m ML Soil Model'}
            </p>
            {fetchError && <p role="alert" className="text-sm text-red-700 mt-1">{fetchError}</p>}
          </div>
        </div>
      </div>

      {strategies.filter((strategy) => strategy.id === selectedStrategy).map((strategy) => {
        const index = strategies.findIndex((item) => item.id === strategy.id) * 7
        const details = [
          strategy.why, strategy.dataUsed, strategy.benefits, strategy.risks,
          'What we do not know: field history, cultivar, irrigation access, local prices, and current pest pressure.',
          'Needs review by a local agricultural expert before changing the crop plan.',
        ]
        const labels = ['Why suggested', 'Data used', 'Benefits', 'Risks', 'What we do not know', 'Local expert review']
        return <section key={strategy.id} className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-3">
          <h2 className="text-headline-sm font-bold text-cw-on-surface">{strategy.name}: decision notes</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {details.map((detail, detailIndex) => <div key={labels[detailIndex]} className="rounded-xl bg-cw-surface-container-low p-3">
              <strong>{labels[detailIndex]}</strong>
              <p className="text-body-sm text-cw-on-surface-variant mt-1">{translatedText[index + detailIndex + 1] || detail}</p>
            </div>)}
          </div>
        </section>
      })}

      {/* Climate & Economic Stress Sliders */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-4">
        <h2 className="text-headline-sm font-bold text-cw-on-surface">Climate Sensitivity Simulator</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between text-body-sm font-semibold">
              <span>Rainfall change:</span>
              <span className="text-cw-secondary font-bold">{rainfallChange > 0 ? '+' : ''}{rainfallChange}%</span>
            </div>
            <input
              type="range"
              min="-30"
              max="30"
              value={rainfallChange}
              onChange={(e) => setRainfallChange(Number(e.target.value))}
              className="w-full accent-cw-primary"
            />
            <div className="flex justify-between text-[11px] text-cw-on-surface-variant">
              <span>-30%</span>
              <span>Baseline</span>
              <span>+30%</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-body-sm font-semibold">
              <span>Temperature increase:</span>
              <span className="text-cw-primary font-bold">+{temperatureChange}°C</span>
            </div>
            <input
              type="range"
              min="0"
              max="4"
              step="0.1"
              value={temperatureChange}
              onChange={(e) => setTemperatureChange(Number(e.target.value))}
              className="w-full accent-cw-primary"
            />
            <div className="flex justify-between text-[11px] text-cw-on-surface-variant">
              <span>0°C</span>
              <span>+2°C</span>
              <span>+4°C</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Strategy Cards */}
      <div className="space-y-3">
        <h2 className="text-headline-sm font-bold text-cw-on-surface">3-Year Rotational Pathways</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {strategies.map((strat, strategyIndex) => {
            const isSelected = selectedStrategy === strat.id
            const isDark = strat.id === strategies[0]?.id
            const explanationStart = strategyIndex * 7

            return (
              <div
                key={strat.id}
                onClick={() => setSelectedStrategy(strat.id)}
                className={`p-5 rounded-2xl cursor-pointer transition-all border flex flex-col justify-between ${
                  isDark
                    ? 'bg-cw-primary text-white border-cw-primary shadow-md ring-2 ring-cw-secondary'
                    : isSelected
                    ? 'bg-cw-surface-container-low border-cw-secondary ring-2 ring-cw-secondary/30'
                    : 'bg-white border-cw-outline-variant hover:border-cw-outline'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`text-label-sm font-bold px-2 py-0.5 rounded-full ${strat.riskColor}`}
                    >
                      {strat.risk} Risk
                    </span>
                    {isDark && (
                      <span className="text-[10px] uppercase font-black bg-cw-secondary text-white px-2 py-0.5 rounded-full">
                        Recommended
                      </span>
                    )}
                  </div>

                  <h3 className={`text-headline-sm font-bold ${isDark ? 'text-white' : 'text-cw-on-surface'}`}>
                    {strat.name}
                  </h3>
                  <p className={`text-body-sm mt-2 leading-relaxed ${isDark ? 'text-cw-primary-fixed-dim' : 'text-cw-on-surface-variant'}`}>
                    {strat.crops.join(' → ')} · {translatedText[explanationStart] || strat.desc}
                  </p>
                  <p className={`text-body-sm mt-2 font-semibold ${isDark ? 'text-white' : 'text-cw-primary'}`}>
                    Weighted score: {strat.weightedScore}/10
                  </p>
                  <div className={`mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] ${isDark ? 'text-cw-primary-fixed' : 'text-cw-on-surface-variant'}`}>
                    <span>Water: {strat.scores.water}/10</span>
                    <span>Soil health: {strat.scores.soil}/10</span>
                    <span>Erosion: {strat.scores.erosion}/10</span>
                    <span>Income: {strat.scores.income}/10</span>
                    <span>Lower risk: {strat.scores.risk}/10</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 space-y-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className={isDark ? 'text-cw-primary-fixed' : 'text-cw-on-surface-variant'}>
                      3-Yr Yield Trend:
                    </span>
                    <span className="font-bold">
                      {strat.yield3yr[0]} &rarr; {strat.yield3yr[2]} t/ha
                    </span>
                  </div>
                  <div className="flex justify-between text-[12px]">
                    <span className={isDark ? 'text-cw-primary-fixed' : 'text-cw-on-surface-variant'}>
                      Soil Nitrogen:
                    </span>
                    <span className="font-bold">
                      {strat.nitrogen3yr[0]} &rarr; {strat.nitrogen3yr[2]} kg/ha
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 3-Year Trajectory Chart */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-headline-sm font-bold text-cw-on-surface">
              Soil Available Nitrogen Trajectory (kg N / ha)
            </h2>
            <p className="text-body-sm text-cw-on-surface-variant">
              Legume-Bio rotation drives biological fixation vs monoculture soil depletion
            </p>
          </div>
          <span className="text-label-sm font-bold text-cw-secondary bg-cw-surface-container px-2.5 py-1 rounded-full">
            Dynamic Model
          </span>
        </div>

        <div className="h-64 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={nitrogenTrajectory} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e3f2e3" />
              <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#414844' }} />
              <YAxis domain={[80, 180]} tick={{ fontSize: 12, fill: '#414844' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #c1c8c2',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Line
                type="monotone"
                dataKey="legume"
                name="Legume-Bio (Recommended)"
                stroke="#116c4a"
                strokeWidth={3}
                dot={{ r: 5 }}
                activeDot={{ r: 7 }}
              />
              <Line
                type="monotone"
                dataKey="drought"
                name="Drought + Cover"
                stroke="#cd9d6d"
                strokeWidth={2}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="mono"
                name="Monoculture Baseline"
                stroke="#ba1a1a"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Accordion FAQ / Agronomic Evidence */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-3">
        <h2 className="text-headline-sm font-bold text-cw-on-surface">
          Agronomic Evidence & Research Backing
        </h2>
        <div className="space-y-2">
          {ROTATION_FAQ.map((faq, idx) => {
            const isOpen = openFaq === idx
            return (
              <div
                key={idx}
                className="border border-cw-outline-variant rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full p-4 text-left flex items-center justify-between bg-cw-surface-container-lowest hover:bg-cw-surface-container transition-all"
                >
                  <span className="text-body-sm font-bold text-cw-on-surface">{faq.q}</span>
                  <span className="material-symbols-outlined text-cw-secondary">
                    {isOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>
                {isOpen && (
                  <div className="p-4 bg-cw-surface-container-low border-t border-cw-outline-variant text-body-sm text-cw-on-surface-variant leading-relaxed">
                    {translatedText[strategies.length * 7 + idx] || faq.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <Disclaimer />
    </div>
  )
}

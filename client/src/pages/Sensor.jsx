import { useEffect, useMemo, useState } from 'react'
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
import { SENSOR_METRICS } from '../data/sampleData'
import { useLocationContext } from '../context/LocationContext'
import { apiUrl } from '../lib/api'

export default function Sensor() {
  const { t } = useTranslation()
  const { location } = useLocationContext()
  const [metrics, setMetrics] = useState({
    ...SENSOR_METRICS,
    battery: '—',
    signal: 'Not reported',
    ec: '—',
    vwc: '—',
    rootTemp: '—',
    lastSync: 'No readings',
    webhookUrl: `${window.location.origin}/api/sensors`,
  })
  const [readings, setReadings] = useState([])
  const [climateData, setClimateData] = useState(null)
  const [isUpdating, setIsUpdating] = useState(false)
  const [copiedCurl, setCopiedCurl] = useState(false)
  const [error, setError] = useState('')

  const curlSnippet = `curl -X POST "${metrics.webhookUrl}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_SENSOR_API_KEY" \\
  -d '{"field_id":null,"soil_moisture":28.4,"temperature":26.2,"humidity":54,"rain":0}'`

  useEffect(() => {
    let active = true
    async function loadReadings() {
      try {
        const [sensorResponse, climateResponse] = await Promise.all([
          fetch(apiUrl('/api/sensors')),
          fetch(apiUrl(`/api/climate?lat=${location.lat}&lon=${location.lon}`)),
        ])
        const [sensorData, climate] = await Promise.all([sensorResponse.json(), climateResponse.json()])
        if (!sensorResponse.ok) throw new Error(sensorData.error || 'Could not load sensor readings.')
        if (active) {
          setReadings(sensorData.readings || [])
          setClimateData(climateResponse.ok ? climate : null)
          const current = sensorData.readings?.[0]
          if (current) setMetrics((previous) => ({
            ...previous,
            vwc: current.soil_moisture ?? '—',
            rootTemp: current.temperature ?? '—',
            lastSync: new Date(current.time).toLocaleString(),
          }))
        }
      } catch (err) {
        if (active) setError(err.message)
      }
    }
    loadReadings()
    return () => { active = false }
  }, [location.lat, location.lon])

  const chartData = useMemo(() => {
    const groundByDate = new Map([...readings].reverse().map((reading) => [
      new Date(reading.time).toISOString().slice(0, 10),
      reading,
    ]))
    const modelByDate = new Map((climateData?.daily_model || []).map((day) => [day.date, day]))
    const dates = new Set([...modelByDate.keys(), ...groundByDate.keys()])
    return [...dates].sort().map((date) => {
      const day = modelByDate.get(date)
      const ground = groundByDate.get(date)
      return {
        day: new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' }),
        nasaSoil: day?.soil_wetness_percent ?? null,
        nasaTemp: day?.temperature_c ?? null,
        groundSoil: ground?.soil_moisture ?? null,
        groundTemp: ground?.temperature ?? null,
      }
    })
  }, [climateData, readings])

  const handleDemoReading = async () => {
    setIsUpdating(true)
    setError('')
    try {
      const response = await fetch(apiUrl('/api/sensors/demo'), { method: 'POST' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not save a demo reading.')
      setReadings((previous) => [data.reading, ...previous])
      setMetrics((previous) => ({
        ...previous,
        vwc: data.reading.soil_moisture,
        rootTemp: data.reading.temperature,
        lastSync: 'Just now',
      }))
    } catch (err) {
      setError(err.message)
    } finally {
      setIsUpdating(false)
    }
  }

  const copyCurl = () => {
    navigator.clipboard?.writeText(curlSnippet)
    setCopiedCurl(true)
    setTimeout(() => setCopiedCurl(false), 2000)
  }

  return (
    <div className="px-4 py-4 sm:px-6 max-w-5xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              {climateData?.sample === true && <span className="text-label-sm uppercase tracking-wider font-extrabold text-cw-secondary bg-cw-secondary-container px-2 py-0.5 rounded-md">{t('common.sampleData')}</span>}
              <span className="text-label-sm text-cw-on-surface-variant font-medium">Ground sensor & NASA POWER model</span>
            </div>
            <h1 className="text-headline-md font-extrabold text-cw-primary mt-1">
              Sensor Readings & NASA POWER Model Comparison
            </h1>
            <p className="text-body-sm text-cw-on-surface-variant">
              NASA POWER soil wetness is model-based and is not a satellite observation.
            </p>
          </div>

          <button
            onClick={handleDemoReading}
            disabled={isUpdating}
            className="px-4 py-2.5 bg-cw-primary hover:bg-cw-primary-container text-white text-label-md font-bold rounded-xl flex items-center gap-2 transition-all shadow-sm self-start sm:self-center"
          >
            <span className={`material-symbols-outlined text-lg ${isUpdating ? 'animate-spin' : ''}`}>
              refresh
            </span>
            <span>{isUpdating ? 'Calibrating...' : t('common.demoReading')}</span>
          </button>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-body-sm text-red-800">{error}</div>}

      {/* LoRa Node Hardware Status Bar */}
      <div className="bg-cw-surface-container-low rounded-2xl p-4 border border-cw-outline-variant flex flex-wrap items-center justify-between gap-4 text-body-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cw-primary text-white flex items-center justify-center font-bold">
            <span className="material-symbols-outlined text-xl">sensors</span>
          </div>
          <div>
            <span className="text-label-sm text-cw-on-surface-variant uppercase font-bold">Probe Node</span>
            <div className="text-body-sm font-extrabold text-cw-on-surface">Current field · {location.name}</div>
          </div>
        </div>

        <div className="flex items-center gap-6 text-body-sm">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-green-700 text-lg">battery_charging_full</span>
            <span className="font-semibold">{metrics.battery}% (Solar backed)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-blue-700 text-lg">signal_cellular_alt</span>
            <span className="font-semibold">{metrics.signal}</span>
          </div>
          <div className="flex items-center gap-1.5 text-cw-on-surface-variant">
            <span className="material-symbols-outlined text-lg">schedule</span>
            <span>{metrics.lastSync}</span>
          </div>
        </div>
      </div>

      {/* 3 Metric Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Metric 1 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-cw-on-surface-variant font-bold">Volumetric Water Content (VWC)</span>
            <span className="material-symbols-outlined text-cw-secondary">water_drop</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-cw-primary">{metrics.vwc}%</span>
            <span className="text-body-sm text-cw-secondary font-bold">Optimal Range</span>
          </div>
          <p className="text-[12px] text-cw-on-surface-variant">
            Measured at 15cm and 30cm root depths. Target threshold: 22% - 35%.
          </p>
        </div>

        {/* Metric 2 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-cw-on-surface-variant font-bold">Root Zone Soil Temperature</span>
            <span className="material-symbols-outlined text-amber-600">device_thermostat</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-cw-primary">{metrics.rootTemp}°C</span>
            <span className="text-body-sm text-amber-700 font-bold">Normal</span>
          </div>
          <p className="text-[12px] text-cw-on-surface-variant">
            Favorable microbial nitrification window (optimum 25°C - 30°C).
          </p>
        </div>

        {/* Metric 3 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-cw-on-surface-variant font-bold">Bulk Salinity / EC</span>
            <span className="material-symbols-outlined text-blue-600">offline_bolt</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-cw-primary">{metrics.ec}</span>
            <span className="text-body-sm text-cw-on-surface-variant font-bold">dS / m</span>
          </div>
          <p className="text-[12px] text-cw-on-surface-variant">
            Non-saline soil condition. No salt accumulation in irrigation zone.
          </p>
        </div>
      </div>

      {/* Dual Line Chart: Probe vs NASA SMAP */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-headline-sm font-bold text-cw-on-surface">
              {climateData?.daily_model_period === 'recent' || climateData?.daily_model_period === 'sample'
                ? 'Recent ground sensor vs NASA POWER model'
                : 'Ground sensor vs historical NASA POWER model values'}
            </h2>
            <p className="text-body-sm text-cw-on-surface-variant">
              NASA POWER provides model-based grid estimates, not point observations. Grid scale, soil depth, timing, and local field conditions can make them differ from ground sensors.
            </p>
          </div>
          <span className="text-label-sm font-bold text-cw-secondary bg-cw-surface-container px-2.5 py-1 rounded-full self-start sm:self-center">
            {readings.length ? `${readings.length} ground readings` : 'NASA model only'}
          </span>
        </div>

        <div className="h-64 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e3f2e3" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#414844' }} />
              <YAxis yAxisId="soil" unit="%" domain={[0, 60]} tick={{ fontSize: 12, fill: '#414844' }} />
              <YAxis yAxisId="temp" orientation="right" unit="°C" domain={[0, 50]} tick={{ fontSize: 12, fill: '#414844' }} />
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
                yAxisId="soil"
                dataKey="groundSoil"
                name="Ground sensor soil moisture"
                stroke="#116c4a"
                strokeWidth={3}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                yAxisId="soil"
                dataKey="nasaSoil"
                name="NASA POWER modeled soil wetness"
                stroke="#2563eb"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 4 }}
              />
              {readings.length > 0 && <Line yAxisId="temp" type="monotone" dataKey="groundTemp" name="Ground sensor temperature (°C)" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} />}
              <Line yAxisId="temp" type="monotone" dataKey="nasaTemp" name="NASA POWER modeled temperature (°C)" stroke="#7c3aed" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* IoT Webhook & cURL Integration Box */}
      <div className="bg-cw-primary text-white rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-cw-primary-fixed">code</span>
            <h3 className="text-headline-sm font-bold text-cw-primary-fixed">IoT Webhook Ingestion Endpoint</h3>
          </div>
          <button
            onClick={copyCurl}
            className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-label-sm font-bold transition-all flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">
              {copiedCurl ? 'check' : 'content_copy'}
            </span>
            <span>{copiedCurl ? 'Copied!' : 'Copy cURL'}</span>
          </button>
        </div>

        <p className="text-body-sm text-cw-primary-fixed-dim">
          POST readings from an ESP32, Arduino LoRa, or weather station. Set x-api-key to the SENSOR_API_KEY configured in server/.env:
        </p>

        <pre className="p-3 bg-black/40 rounded-xl text-[12px] font-mono text-emerald-300 overflow-x-auto leading-relaxed border border-white/10">
          {curlSnippet}
        </pre>
      </div>

      <Disclaimer />
    </div>
  )
}

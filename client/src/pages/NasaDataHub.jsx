import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Disclaimer from '../components/Disclaimer'
import { useLocationContext } from '../context/LocationContext'
import { apiUrl } from '../lib/api'

const datasets = [
  { id: 'power', resolution: '~55 km', status: 'dynamic' },
  { id: 'modis', resolution: '250 m', status: 'map' },
  { id: 'smap', resolution: '~9 km', status: 'map' },
  { id: 'gpm', resolution: '~10 km', status: 'map' },
  { id: 'ecostress', resolution: '~70 m', status: 'planned' },
  { id: 'landsat', resolution: '30 m', status: 'planned' },
  { id: 'srtm', resolution: '30 m', status: 'planned' },
  { id: 'grace', resolution: '~300 km', status: 'static' },
]

export default function NasaDataHub() {
  const { t } = useTranslation()
  const { location } = useLocationContext()
  const [climateData, setClimateData] = useState(null)
  const [nasaStatus, setNasaStatus] = useState(null)
  const [statusError, setStatusError] = useState('')

  useEffect(() => {
    let active = true
    fetch(apiUrl(`/api/climate?lat=${location.lat}&lon=${location.lon}`))
      .then((response) => response.json())
      .then((data) => { if (active) setClimateData(data) })
      .catch(() => { if (active) setClimateData(null) })
    return () => { active = false }
  }, [location.lat, location.lon])

  useEffect(() => {
    let active = true
    let timer
    const fetchStatus = async () => {
      try {
        const response = await fetch(apiUrl(`/api/nasa/status?lat=${location.lat}&lon=${location.lon}`))
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Could not load NASA processing status.')
        if (active) setNasaStatus(data)
        if (active && data.mod13q1_status === 'submitting') {
          timer = setTimeout(fetchStatus, 5000)
        }
      } catch (error) {
        if (active) setStatusError(error.message)
      }
    }
    fetchStatus()
    return () => { active = false; clearTimeout(timer) }
  }, [location.lat, location.lon])

  const statusLabel = (dataset) => {
    if (dataset.status === 'dynamic') {
      return climateData?.sample === false
        ? t('nasa.status.live')
        : climateData?.sample === true
          ? t('nasa.status.static')
          : t('nasa.status.planned')
    }
    if (dataset.status === 'map') return t('nasa.status.map')
    return t(`nasa.status.${dataset.status}`)
  }

  return (
    <div className="px-4 py-4 sm:px-6 max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant">
        <h1 className="text-headline-md font-extrabold text-cw-primary">{t('nasa.title')}</h1>
        <p className="text-body-sm text-cw-on-surface-variant mt-1">{t('nasa.subtitle')}</p>
        {climateData?.sample === true && <span className="inline-block mt-3 text-label-sm font-bold rounded-md px-2 py-1 bg-cw-secondary-container text-cw-primary">{t('common.sampleData')}</span>}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {datasets.map((dataset) => (
          <article key={dataset.id} className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-3">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-headline-sm font-bold text-cw-on-surface">{t(`nasa.datasets.${dataset.id}.name`)}</h2>
              <span className="shrink-0 rounded-full bg-cw-surface-container px-2.5 py-1 text-[11px] font-bold text-cw-primary">{statusLabel(dataset)}</span>
            </div>
            <p className="text-body-sm text-cw-on-surface">{t(`nasa.datasets.${dataset.id}.measures`)}</p>
            <p className="text-body-sm text-cw-on-surface-variant"><strong>{t('nasa.resolution')}:</strong> {dataset.resolution}</p>
            <p className="text-body-sm text-cw-on-surface-variant"><strong>{t('nasa.appUse')}:</strong> {t(`nasa.datasets.${dataset.id}.use`)}</p>
          </article>
        ))}
      </div>

      <section className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant">
        <h2 className="text-headline-sm font-bold text-cw-on-surface">{t('nasa.appeearsTitle')}</h2>
        <p className="text-body-sm text-cw-on-surface-variant mt-2">
          {nasaStatus?.earthdata_configured
            ? t('nasa.appeearsConfigured', { status: nasaStatus.mod13q1_status })
            : t('nasa.appeearsPlanned')}
        </p>
        {nasaStatus?.error && <p className="text-body-sm text-amber-800 mt-2">{nasaStatus.error}</p>}
        {statusError && <p role="alert" className="text-body-sm text-red-700 mt-2">{statusError}</p>}
      </section>

      <Disclaimer />
    </div>
  )
}

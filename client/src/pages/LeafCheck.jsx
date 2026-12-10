import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Disclaimer from '../components/Disclaimer'
import { apiUrl } from '../lib/api'

const diseaseGallery = [
  { name: 'Fall Armyworm', stage: 'Early Instar', img: '🐛', risk: 'High' },
  { name: 'N. Leaf Blight', stage: 'Lesions', img: '🍂', risk: 'Medium' },
  { name: 'Rust Spots', stage: 'Pustules', img: '🍁', risk: 'Low' },
  { name: 'Stem Borer', stage: 'Dead Heart', img: '🌾', risk: 'High' },
]

export default function LeafCheck() {
  const { t, i18n } = useTranslation()
  const [isScanning, setIsScanning] = useState(false)
  const [image, setImage] = useState(null)
  const [diagnosis, setDiagnosis] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')
  const [storageNotice, setStorageNotice] = useState('')

  useEffect(() => {
    let active = true
    fetch(apiUrl('/api/leaf'))
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Could not load diagnosis history.')
        if (active) {
          setHistory(data.diagnoses || [])
          setStorageNotice(data.message || '')
        }
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
    return () => { active = false }
  }, [])

  const handleImageChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.')
      return
    }

    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 1024 / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      setImage({ preview: canvas.toDataURL('image/jpeg', 0.88), mimeType: 'image/jpeg' })
      URL.revokeObjectURL(objectUrl)
      setDiagnosis(null)
      setError('')
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      setError('This image could not be opened. Please choose another photo.')
    }
    img.src = objectUrl
    event.target.value = ''
  }

  const handleDiagnose = async () => {
    if (!image) {
      setError('Choose a leaf photo first.')
      return
    }
    setIsScanning(true)
    setError('')
    try {
      const response = await fetch(apiUrl('/api/leaf'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: image.preview, mimeType: image.mimeType, language: i18n.resolvedLanguage || 'en' }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Leaf diagnosis failed.')
      setDiagnosis(data.diagnosis)
      setStorageNotice(data.message || '')
      setHistory((previous) => [data.diagnosis, ...previous].slice(0, 20))
    } catch (err) {
      setError(err.message || 'Could not reach the diagnosis service. Check your network and try again.')
    } finally {
      setIsScanning(false)
    }
  }

  return (
    <div className="px-4 py-4 sm:px-6 max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-headline-md font-extrabold text-cw-primary mt-1">{t('leafCheck.heading')}</h1>
            <p className="text-body-sm text-cw-on-surface-variant">{t('leafCheck.subtitle')}</p>
          </div>

          <div className="flex items-center gap-2">
            <label
              className="px-4 py-2.5 bg-cw-primary hover:bg-cw-primary-container text-white text-label-md font-bold rounded-xl flex items-center gap-2 transition-all shadow-sm"
            >
              <span className="material-symbols-outlined text-lg">photo_camera</span>
              <span>{t('leafCheck.choosePhoto')}</span>
              <input type="file" accept="image/*" capture="environment" onChange={handleImageChange} className="sr-only" />
            </label>
            <button onClick={handleDiagnose} disabled={isScanning || !image} className="px-4 py-2.5 bg-cw-secondary hover:bg-cw-primary-container text-white text-label-md font-bold rounded-xl flex items-center gap-2 disabled:opacity-50">
              <span className={`material-symbols-outlined text-lg ${isScanning ? 'animate-spin' : ''}`}>{isScanning ? 'sync' : 'search'}</span>
              <span>{isScanning ? t('leafCheck.analyzing') : t('leafCheck.analyze')}</span>
            </button>
          </div>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-body-sm text-red-800">{error}</div>}
      {storageNotice && <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-body-sm text-amber-900">{storageNotice}</div>}
      <p className="text-body-sm font-semibold text-amber-800">{t('leafCheck.estimate')}</p>

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-headline-sm font-bold text-cw-on-surface">{t('leafCheck.photoTitle')}</h2>
          </div>
        </div>
        {image ? <img src={image.preview} alt={t('leafCheck.photoAlt')} className="max-h-96 max-w-full mx-auto rounded-xl object-contain" /> :
          <div className="h-56 rounded-xl bg-cw-surface-container flex items-center justify-center text-cw-on-surface-variant">{t('leafCheck.photoPrompt')}</div>}
      </div>

      {diagnosis && <section className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-4">
        <div>
          <h2 className="text-headline-sm font-bold text-cw-on-surface">{diagnosis.top_diagnosis}</h2>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-3 flex-1 rounded-full bg-cw-surface-container overflow-hidden">
              <div className="h-full bg-cw-secondary" style={{ width: `${diagnosis.confidence}%` }} />
            </div>
            <strong>{diagnosis.confidence}%</strong>
          </div>
          {diagnosis.confidence < 50 && <p className="mt-2 text-body-sm text-amber-800">{t('leafCheck.lowConfidence')}</p>}
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {Object.entries(diagnosis.treatment_plan || {}).map(([key, value]) => <div key={key} className="rounded-xl bg-cw-surface-container-low p-3">
            <h3 className="font-bold text-cw-primary">{t(`leafCheck.${key}`)}</h3>
            <p className="text-body-sm mt-1">{value}</p>
          </div>)}
        </div>
      </section>}

      <section className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-3">
        <h2 className="text-headline-sm font-bold text-cw-on-surface">{t('leafCheck.history')}</h2>
        {history.length ? history.map((entry) => <div key={entry.id} className="border-b border-cw-outline-variant py-2 last:border-0 flex justify-between gap-3">
          <span>{entry.top_diagnosis}</span><span className="text-cw-on-surface-variant">{entry.confidence}% · {new Date(entry.created_at).toLocaleDateString()}</span>
        </div>) : <p className="text-body-sm text-cw-on-surface-variant">{t('leafCheck.noHistory')}</p>}
      </section>

      {/* Field Reference Symptoms Gallery */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant space-y-3">
        <h2 className="text-headline-sm font-bold text-cw-on-surface">Local Baramati Reference Library</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {diseaseGallery.map((dis, idx) => (
            <div key={idx} className="p-3 bg-cw-surface-container rounded-xl text-center border border-cw-outline-variant">
              <span className="text-3xl block mb-1">{dis.img}</span>
              <h4 className="text-body-sm font-bold text-cw-on-surface truncate">{dis.name}</h4>
              <span className="text-[11px] text-cw-on-surface-variant block">{dis.stage}</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-1.5 ${
                dis.risk === 'High' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {dis.risk} Risk
              </span>
            </div>
          ))}
        </div>
      </div>

      <Disclaimer />
    </div>
  )
}

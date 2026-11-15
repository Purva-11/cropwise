import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Disclaimer from '../components/Disclaimer'
import FieldMap from '../components/FieldMap'
import { useLocationContext } from '../context/LocationContext'

const cropsList = [
  { id: 'sugarcane', name: 'Sugarcane', icon: '🌾', season: 'Annual', soil: 'Deep black' },
  { id: 'soybean', name: 'Soybean', icon: '🌱', season: 'Kharif', soil: 'Loam' },
  { id: 'cotton', name: 'Cotton', icon: '☁️', season: 'Kharif', soil: 'Black cotton' },
  { id: 'onion', name: 'Onion', icon: '🧅', season: 'Rabi/Late Kharif', soil: 'Sandy loam' },
  { id: 'wheat', name: 'Wheat', icon: '🌾', season: 'Rabi', soil: 'Clay loam' },
  { id: 'maize', name: 'Maize', icon: '🌽', season: 'Kharif/Rabi', soil: 'Well-drained' },
]

const irrigationList = [
  { id: 'drip', name: 'Drip Irrigation', icon: 'opacity', desc: 'Precision delivery, 85-90% efficiency' },
  { id: 'sprinkler', name: 'Sprinkler System', icon: 'water_drop', desc: 'Overhead spray, 70-80% efficiency' },
  { id: 'furrow', name: 'Flood / Furrow', icon: 'waves', desc: 'Traditional gravity, 45-55% efficiency' },
  { id: 'rainfed', name: 'Rainfed', icon: 'cloud', desc: 'Monsoon dependent, zero mechanical' },
]

const prioritiesList = [
  { id: 'water', label: 'Water Conservation & Drought Defense', icon: 'water_damage' },
  { id: 'yield', label: 'Maximum Biomass & Sugar Yield', icon: 'trending_up' },
  { id: 'soil', label: 'Long-term Soil Carbon & Biology', icon: 'eco' },
  { id: 'cost', label: 'Input Cost Reduction (Fertilizer/Pesticide)', icon: 'savings' },
]

export default function Onboarding() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const {
    location,
    setLocation,
    detectLocation,
    searchPlace,
    setDemoFarmer,
    loading: locationLoading,
    statusMessage,
    errorMessage,
  } = useLocationContext()

  const [plotName, setPlotName] = useState(location.name || 'Plot 4B - Canal Reach')
  const [plotSize, setPlotSize] = useState('2.5')
  const [selectedCrops, setSelectedCrops] = useState(['sugarcane', 'soybean'])
  const [selectedIrrigation, setSelectedIrrigation] = useState('drip')
  const [selectedPriorities, setSelectedPriorities] = useState(['water', 'soil'])
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (location.name) {
      setPlotName(location.name)
    }
  }, [location.name])

  const toggleCrop = (id) => {
    setSelectedCrops((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    )
  }

  const togglePriority = (id) => {
    setSelectedPriorities((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    )
  }

  const handleLocationMarkerDrag = ({ lat, lon }) => {
    setLocation({ lat, lon, isDemo: false })
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      searchPlace(searchQuery.trim())
    }
  }

  const handleSaveAndProceed = () => {
    localStorage.setItem('cropwise_preferences', JSON.stringify({
      crops: selectedCrops,
      irrigation: selectedIrrigation,
      priorities: selectedPriorities,
    }))
    setLocation({
      name: plotName.trim() || 'My Agricultural Plot',
      isDemo: location.isDemo,
    })
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen bg-cw-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top Header Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-cw-outline-variant">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-cw-primary flex items-center justify-center text-white shadow-md">
                <span className="material-symbols-outlined text-2xl">grass</span>
              </div>
              <div>
                <span className="text-label-sm uppercase tracking-wider text-cw-secondary font-bold">
                  Field Initialization
                </span>
                <h1 className="text-headline-md font-extrabold text-cw-primary">
                  CropWise Onboarding & Field Setup
                </h1>
              </div>
            </div>

            {/* Language Switcher & Demo Fast Fill */}
            <div className="flex items-center gap-2">
              <div className="flex bg-cw-surface-container rounded-xl p-1 text-label-md">
                {['en', 'hi', 'mr'].map((lng) => (
                  <button
                    key={lng}
                    onClick={() => i18n.changeLanguage(lng)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                      i18n.language === lng
                        ? 'bg-cw-primary text-white shadow-xs'
                        : 'text-cw-on-surface hover:text-cw-primary'
                    }`}
                  >
                    {lng === 'en' ? 'EN' : lng === 'hi' ? 'हिं' : 'म'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={setDemoFarmer}
                className="px-3 py-1.5 bg-cw-secondary-container text-cw-on-secondary-container hover:bg-cw-primary-fixed rounded-xl text-label-sm font-bold flex items-center gap-1 transition-all"
                title="Autofill with Baramati demo farm"
              >
                <span className="material-symbols-outlined text-sm">bolt</span>
                Demo Farm
              </button>
            </div>
          </div>
          <p className="mt-3 text-body-sm text-cw-on-surface-variant">
            Calibrate satellite vegetation indices (NASA GIBS MODIS Terra NDVI), NASA SMAP root zone soil moisture, and microclimate guidance for your specific plot.
          </p>
        </div>

        {/* Step 1: Geo Location & Field Geometry */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-cw-outline-variant space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-cw-primary text-white text-xs font-bold flex items-center justify-center">1</span>
              <h2 className="text-headline-sm font-bold text-cw-on-surface">Field Location & GPS Boundary</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={detectLocation}
                disabled={locationLoading}
                className="px-3 py-1.5 bg-cw-primary hover:bg-cw-primary-container text-white rounded-xl text-label-sm font-bold flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-60"
              >
                <span className={`material-symbols-outlined text-sm ${locationLoading ? 'animate-spin' : ''}`}>
                  {locationLoading ? 'sync' : 'my_location'}
                </span>
                <span>{locationLoading ? 'Detecting...' : 'Detect my field location'}</span>
              </button>
            </div>
          </div>

          {/* Place Search Fallback (Nominatim) */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-cw-on-surface-variant text-base">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Or search by village, taluka, or district name (Nominatim)..."
                className="w-full pl-9 pr-3 py-2 text-body-sm bg-cw-surface-container-lowest border border-cw-outline-variant rounded-xl focus:outline-none focus:border-cw-primary text-cw-on-surface"
              />
            </div>
            <button
              type="submit"
              disabled={locationLoading || !searchQuery.trim()}
              className="px-4 py-2 bg-cw-secondary hover:bg-cw-secondary-container hover:text-cw-on-secondary-container text-white rounded-xl text-label-sm font-bold transition-all disabled:opacity-50"
            >
              Search
            </button>
          </form>

          {/* Location Status Banners */}
          {statusMessage && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-body-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-2.5 bg-red-50 border border-red-300 rounded-xl text-red-900 text-body-sm flex items-start gap-2">
              <span className="material-symbols-outlined text-red-600 text-base flex-shrink-0 mt-0.5">
                warning
              </span>
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-label-md text-cw-on-surface-variant mb-1">Field / Plot Name</label>
              <input
                type="text"
                value={plotName}
                onChange={(e) => setPlotName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-cw-outline-variant bg-cw-surface-container-lowest text-body-sm focus:outline-none focus:border-cw-primary"
              />
            </div>
            <div>
              <label className="block text-label-md text-cw-on-surface-variant mb-1">Plot Size (Acres)</label>
              <input
                type="number"
                step="0.1"
                value={plotSize}
                onChange={(e) => setPlotSize(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-cw-outline-variant bg-cw-surface-container-lowest text-body-sm focus:outline-none focus:border-cw-primary"
              />
            </div>
          </div>

          {/* Leaflet Map with 320px explicit height, NASA GIBS NDVI Layer, & Draggable Marker */}
          <div>
            <div className="flex justify-between items-center text-label-sm text-cw-on-surface-variant mb-1.5">
              <span>Map View (Drag marker to adjust center):</span>
              <span className="text-cw-secondary font-bold">
                {location.lat.toFixed(4)}° N, {location.lon.toFixed(4)}° E
              </span>
            </div>

            <FieldMap
              lat={location.lat}
              lon={location.lon}
              fieldName={plotName}
              isDraggable={true}
              onLocationChange={handleLocationMarkerDrag}
              showNDVI={true}
            />
          </div>

          <div className="flex justify-between items-center text-label-sm text-cw-on-surface-variant pt-1">
            <span>NASA SMAP Grid: E{location.lon.toFixed(0)}-N{location.lat.toFixed(0)}</span>
            <span className="text-cw-secondary font-semibold">
              {location.isDemo ? 'Demo Coordinates (Baramati)' : 'Custom Field Coordinates Locked'}
            </span>
          </div>
        </div>

        {/* Step 2: Crops Selection */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-cw-outline-variant space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-cw-primary text-white text-xs font-bold flex items-center justify-center">2</span>
            <h2 className="text-headline-sm font-bold text-cw-on-surface">Target Crops (Kharif / Rabi)</h2>
          </div>
          <p className="text-body-sm text-cw-on-surface-variant">Select active or planned crops for rotational synergy calculations:</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {cropsList.map((crop) => {
              const selected = selectedCrops.includes(crop.id)
              return (
                <button
                  key={crop.id}
                  type="button"
                  onClick={() => toggleCrop(crop.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    selected
                      ? 'border-cw-secondary bg-cw-surface-container-low shadow-sm ring-2 ring-cw-secondary/30'
                      : 'border-cw-outline-variant hover:border-cw-outline bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{crop.icon}</span>
                    {selected && (
                      <span className="material-symbols-outlined text-cw-secondary text-base">
                        check_circle
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-body-sm font-bold text-cw-on-surface leading-tight">{crop.name}</h3>
                    <span className="text-[11px] text-cw-on-surface-variant block mt-0.5">{crop.season}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Step 3: Irrigation System */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-cw-outline-variant space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-cw-primary text-white text-xs font-bold flex items-center justify-center">3</span>
            <h2 className="text-headline-sm font-bold text-cw-on-surface">Irrigation Infrastructure</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {irrigationList.map((sys) => {
              const selected = selectedIrrigation === sys.id
              return (
                <button
                  key={sys.id}
                  type="button"
                  onClick={() => setSelectedIrrigation(sys.id)}
                  className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all ${
                    selected
                      ? 'border-cw-primary bg-cw-surface-container-low ring-2 ring-cw-primary/20'
                      : 'border-cw-outline-variant bg-white hover:border-cw-outline'
                  }`}
                >
                  <span className={`material-symbols-outlined text-2xl ${selected ? 'text-cw-primary' : 'text-cw-on-surface-variant'}`}>
                    {sys.icon}
                  </span>
                  <div>
                    <h3 className="text-body-sm font-bold text-cw-on-surface">{sys.name}</h3>
                    <p className="text-[12px] text-cw-on-surface-variant mt-0.5">{sys.desc}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Step 4: Farmer Strategic Priorities */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-cw-outline-variant space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-cw-primary text-white text-xs font-bold flex items-center justify-center">4</span>
            <h2 className="text-headline-sm font-bold text-cw-on-surface">Decision Priorities</h2>
          </div>
          <div className="space-y-2">
            {prioritiesList.map((p) => {
              const selected = selectedPriorities.includes(p.id)
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePriority(p.id)}
                  className={`w-full p-3.5 rounded-xl border flex items-center justify-between text-left transition-all ${
                    selected
                      ? 'border-cw-secondary bg-cw-secondary-container/20 text-cw-on-surface'
                      : 'border-cw-outline-variant bg-white text-cw-on-surface-variant'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-cw-secondary">{p.icon}</span>
                    <span className="text-body-sm font-semibold">{p.label}</span>
                  </div>
                  <span className={`material-symbols-outlined text-lg ${selected ? 'text-cw-secondary' : 'text-cw-outline-variant'}`}>
                    {selected ? 'check_box' : 'check_box_outline_blank'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleSaveAndProceed}
            className="w-full py-4 px-6 bg-cw-primary hover:bg-cw-primary-container text-white rounded-2xl font-extrabold text-body-lg shadow-md hover:shadow-lg flex items-center justify-center gap-2 transition-all"
          >
            <span>Save & Open Farm Dashboard</span>
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
        </div>

        <Disclaimer />
      </div>
    </div>
  )
}

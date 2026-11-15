import { useState } from 'react'
import { useLocationContext } from '../context/LocationContext'

export default function LocationDetector({ compact = false }) {
  const {
    location,
    loading,
    statusMessage,
    errorMessage,
    detectLocation,
    searchPlace,
    setDemoFarmer,
  } = useLocationContext()

  const [searchQuery, setSearchQuery] = useState('')

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      searchPlace(searchQuery.trim())
    }
  }

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-cw-outline-variant shadow-sm space-y-3">
      {/* Header & Main Detection Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-label-sm uppercase tracking-wider text-cw-secondary font-bold">
              Active Field Geo-Lock
            </span>
          </div>
          <h2 className="text-body-md font-extrabold text-cw-primary mt-0.5">
            {location.name}
          </h2>
          <p className="text-[12px] text-cw-on-surface-variant">
            Coordinates: <strong>{location.lat.toFixed(4)}° N, {location.lon.toFixed(4)}° E</strong>{' '}
            {location.isDemo && (
              <span className="ml-1 px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                Demo Coordinates
              </span>
            )}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={detectLocation}
            disabled={loading}
            className="px-3.5 py-2 bg-cw-primary hover:bg-cw-primary-container text-white text-label-md font-bold rounded-xl flex items-center gap-2 transition-all shadow-xs disabled:opacity-60"
            title="Acquire live GPS coordinates from device sensor"
          >
            <span className={`material-symbols-outlined text-lg ${loading ? 'animate-spin' : ''}`}>
              {loading ? 'sync' : 'my_location'}
            </span>
            <span>{loading ? 'Acquiring GPS...' : 'Detect my field location'}</span>
          </button>

          {!location.isDemo && (
            <button
              type="button"
              onClick={setDemoFarmer}
              className="px-3 py-2 bg-cw-surface-container hover:bg-cw-surface-container-high text-cw-on-surface text-label-sm font-bold rounded-xl flex items-center gap-1 transition-all border border-cw-outline-variant"
              title="Reset to Baramati demo farm"
            >
              <span className="material-symbols-outlined text-sm">restart_alt</span>
              <span>Reset to Demo</span>
            </button>
          )}
        </div>
      </div>

      {/* Place-Name Search Fallback (Nominatim) */}
      <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 pt-1">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-cw-on-surface-variant text-lg">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Or search place name (e.g. Baramati, Nagpur, Pune, Akola...)"
            className="w-full pl-9 pr-3 py-2 text-body-sm bg-cw-surface-container-lowest border border-cw-outline-variant rounded-xl focus:outline-none focus:border-cw-primary text-cw-on-surface placeholder:text-cw-on-surface-variant/70"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !searchQuery.trim()}
          className="px-4 py-2 bg-cw-secondary hover:bg-cw-secondary-container hover:text-cw-on-secondary-container text-white rounded-xl text-label-md font-bold transition-all disabled:opacity-50"
        >
          Search
        </button>
      </form>

      {/* Status & Error Feedback Messages */}
      {statusMessage && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-body-sm flex items-center gap-2 animate-fadeIn">
          <span className="material-symbols-outlined text-emerald-600 text-lg">check_circle</span>
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-2.5 bg-red-50 border border-red-300 rounded-xl text-red-900 text-body-sm flex items-start gap-2 animate-fadeIn">
          <span className="material-symbols-outlined text-red-600 text-lg flex-shrink-0 mt-0.5">
            warning
          </span>
          <div className="flex-1">
            <span className="font-bold block">Location Notice:</span>
            <span>{errorMessage}</span>
          </div>
        </div>
      )}
    </div>
  )
}

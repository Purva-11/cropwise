import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const LocationContext = createContext(null)

const DEFAULT_DEMO_LOCATION = {
  lat: 18.1511,
  lon: 74.5771,
  name: 'Plot 4B - Canal Reach (Baramati, Maharashtra)',
  isDemo: true,
}

const STORAGE_KEY = 'cropwise_field_location'

export function LocationProvider({ children }) {
  const [location, setLocationState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed && typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
          return parsed
        }
      }
    } catch (e) {
      console.warn('[LocationContext] Could not read localStorage:', e)
    }
    return DEFAULT_DEMO_LOCATION
  })

  const [loading, setLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)

  // Save changes to localStorage
  const setLocation = useCallback((newLoc) => {
    setLocationState((prev) => {
      const merged = { ...prev, ...newLoc }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
      } catch (e) {
        console.warn('[LocationContext] Could not write localStorage:', e)
      }
      return merged
    })
    setErrorMessage(null)
  }, [])

  // Reverse geocode lat/lon into place name using OpenStreetMap Nominatim
  const reverseGeocode = async (lat, lon) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=14&addressdetails=1`,
        { headers: { 'User-Agent': 'CropWise-AgriDSS/1.0' } }
      )
      if (res.ok) {
        const data = await res.json()
        if (data && data.display_name) {
          const parts = data.display_name.split(', ')
          // Return concise town/village + district
          return parts.slice(0, 3).join(', ')
        }
      }
    } catch (err) {
      console.warn('[LocationContext] Reverse geocode failed:', err)
    }
    return `Field Location (${lat.toFixed(4)}° N, ${lon.toFixed(4)}° E)`
  }

  // Detect field location with navigator.geolocation
  const detectLocation = useCallback(async () => {
    setLoading(true)
    setErrorMessage(null)
    setStatusMessage('Acquiring high-accuracy GPS coordinates from your device...')

    if (typeof window === 'undefined' || !navigator.geolocation) {
      setLoading(false)
      setErrorMessage('Geolocation is not supported by your browser. Please search your village or district below.')
      setStatusMessage(null)
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = +pos.coords.latitude.toFixed(6)
        const lon = +pos.coords.longitude.toFixed(6)
        setStatusMessage('GPS lock acquired! Finding village/district name...')

        const resolvedName = await reverseGeocode(lat, lon)
        const updated = {
          lat,
          lon,
          name: resolvedName,
          isDemo: false,
        }

        setLocation(updated)
        setLoading(false)
        setStatusMessage(`Live location detected: ${resolvedName}`)
        setTimeout(() => setStatusMessage(null), 5000)
      },
      (err) => {
        setLoading(false)
        setStatusMessage(null)
        switch (err.code) {
          case 1: // PERMISSION_DENIED
            setErrorMessage('Location permission denied by browser. Please enable location permissions in browser settings or search your place name below.')
            break
          case 2: // POSITION_UNAVAILABLE
            setErrorMessage('Location signal unavailable. Please ensure your device GPS is active or search for your district below.')
            break
          case 3: // TIMEOUT
            setErrorMessage('GPS request timed out. Please try again or use the place name search.')
            break
          default:
            setErrorMessage(`Geolocation error: ${err.message || 'Unable to retrieve location.'}`)
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    )
  }, [setLocation])

  // Place-name search fallback (Nominatim)
  const searchPlace = useCallback(
    async (query) => {
      if (!query || !query.trim()) return

      setLoading(true)
      setErrorMessage(null)
      setStatusMessage(`Searching location "${query}"...`)

      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
          { headers: { 'User-Agent': 'CropWise-AgriDSS/1.0' } }
        )

        if (!res.ok) {
          throw new Error(`Nominatim returned status ${res.status}`)
        }

        const data = await res.json()
        if (data && data.length > 0) {
          const item = data[0]
          const lat = +parseFloat(item.lat).toFixed(6)
          const lon = +parseFloat(item.lon).toFixed(6)
          const shortName = item.display_name.split(', ').slice(0, 3).join(', ')

          const updated = {
            lat,
            lon,
            name: shortName,
            isDemo: false,
          }

          setLocation(updated)
          setLoading(false)
          setStatusMessage(`Location updated: ${shortName}`)
          setTimeout(() => setStatusMessage(null), 5000)
        } else {
          setLoading(false)
          setStatusMessage(null)
          setErrorMessage(`No matching location found for "${query}". Try searching for a nearby taluka, district, or city.`)
        }
      } catch (err) {
        setLoading(false)
        setStatusMessage(null)
        setErrorMessage(`Location search error: ${err.message}`)
      }
    },
    [setLocation]
  )

  const setDemoFarmer = useCallback(() => {
    setLocation(DEFAULT_DEMO_LOCATION)
    setStatusMessage('Reset to Baramati Sugarcane Demo Farm.')
    setErrorMessage(null)
    setTimeout(() => setStatusMessage(null), 4000)
  }, [setLocation])

  return (
    <LocationContext.Provider
      value={{
        location,
        setLocation,
        loading,
        statusMessage,
        errorMessage,
        detectLocation,
        searchPlace,
        setDemoFarmer,
      }}
    >
      {children}
    </LocationContext.Provider>
  )
}

export function useLocationContext() {
  const ctx = useContext(LocationContext)
  if (!ctx) {
    throw new Error('useLocationContext must be used within a LocationProvider')
  }
  return ctx
}

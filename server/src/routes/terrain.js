import express from 'express'
import { getCacheKey, getCached, setCached } from '../utils/cache.js'
import { SAMPLE_TERRAIN_DATA } from '../data/sampleFallback.js'

const router = express.Router()

router.get('/', async (req, res) => {
  const lat = parseFloat(req.query.lat || 21.1458)
  const lon = parseFloat(req.query.lon || 79.0882)

  if (isNaN(lat) || isNaN(lon)) {
    return res.status(400).json({ error: 'Valid lat and lon query parameters are required.' })
  }

  const cacheKey = getCacheKey('terrain', lat, lon)

  // 1. Check 24-hour cache
  const cached = await getCached(cacheKey)
  if (cached) {
    return res.json(cached)
  }

  const sourceName = 'Open-Meteo Elevation API (High-resolution global DEM stand-in for NASA SRTM 30m)'

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 6000)

    // Offset of 0.005 degrees is approx 550 meters
    const offset = 0.005
    const latList = [lat, lat + offset, lat - offset, lat, lat].map((v) => v.toFixed(5)).join(',')
    const lonList = [lon, lon, lon, lon + offset, lon - offset].map((v) => v.toFixed(5)).join(',')

    const url = `https://api.open-meteo.com/v1/elevation?latitude=${latList}&longitude=${lonList}`
    const response = await fetch(url, { signal: controller.signal })
    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`Open-Meteo Elevation API returned ${response.status}`)
    }

    const json = await response.json()
    const elevations = json?.elevation

    if (!Array.isArray(elevations) || elevations.length < 5) {
      throw new Error('Malformed elevation response')
    }

    const centerElev = elevations[0]
    const northElev = elevations[1]
    const southElev = elevations[2]
    const eastElev = elevations[3]
    const westElev = elevations[4]

    // Calculate maximum elevation drop across ~550m distance
    const distMeters = 555 // ~0.005 deg
    const deltaN = Math.abs(northElev - centerElev)
    const deltaS = Math.abs(southElev - centerElev)
    const deltaE = Math.abs(eastElev - centerElev)
    const deltaW = Math.abs(westElev - centerElev)
    const maxDelta = Math.max(deltaN, deltaS, deltaE, deltaW)

    const slopePercent = +((maxDelta / distMeters) * 100).toFixed(1)

    let slopeCategory = 'Nearly Level (0-2%)'
    let erosionRisk = 'Low Erosion Risk (Flat / gentle plain)'
    let recommendations = [
      'Topography well suited for mechanized sowing and surface drip irrigation.',
      'Minimal sheet erosion hazard under normal seasonal precipitation intensities.',
    ]

    if (slopePercent > 15) {
      slopeCategory = 'Steep Slope (>15%)'
      erosionRisk = 'Severe Erosion Risk (High gradient terrain)'
      recommendations = [
        'Mandatory bench terracing and continuous vegetative contour strips (Vetiver grass).',
        'Avoid clean tillage; zero-till and permanent legume cover crops essential.',
      ]
    } else if (slopePercent > 8) {
      slopeCategory = 'Moderately Steep (8-15%)'
      erosionRisk = 'High Erosion Risk (Vulnerable to topsoil wash)'
      recommendations = [
        'Contour bunding and strip cropping with deep-rooted pulses (Pigeon pea / Sunn hemp).',
        'Direct runoff water into silt-traps and farm ponds to arrest sediment loss.',
      ]
    } else if (slopePercent > 2) {
      slopeCategory = 'Gently Sloping (2-8%)'
      erosionRisk = 'Moderate Erosion Risk (Undulating terrain)'
      recommendations = [
        'Contour plowing across the slope direction reduces soil loss by up to 50%.',
        'Mulching with crop residue protects against droplet kinetic energy impact.',
      ]
    }

    const result = {
      source: sourceName,
      coordinates: { lat, lon },
      elevation_meters: centerElev,
      slope_percentage: slopePercent,
      slope_category: slopeCategory,
      erosion_risk: erosionRisk,
      topography_recommendations: recommendations,
      sample: false,
    }

    await setCached(cacheKey, sourceName, result)
    return res.json(result)
  } catch (err) {
    console.warn(`[Terrain API] Upstream error for ${lat},${lon}: ${err.message}. Serving sample data.`)

    const fallbackResponse = {
      ...SAMPLE_TERRAIN_DATA,
      source: sourceName,
      coordinates: { lat, lon },
      sample: true,
      error_upstream: err.message,
    }

    await setCached(cacheKey, sourceName, fallbackResponse)
    return res.json(fallbackResponse)
  }
})

export default router

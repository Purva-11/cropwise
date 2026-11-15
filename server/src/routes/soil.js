import express from 'express'
import { getCacheKey, getCached, setCached } from '../utils/cache.js'
import { SAMPLE_SOIL_DATA } from '../data/sampleFallback.js'

const router = express.Router()

router.get('/', async (req, res) => {
  const lat = parseFloat(req.query.lat || 21.1458)
  const lon = parseFloat(req.query.lon || 79.0882)

  if (isNaN(lat) || isNaN(lon)) {
    return res.status(400).json({ error: 'Valid lat and lon query parameters are required.' })
  }

  const cacheKey = getCacheKey('soil', lat, lon)

  // 1. Check 24-hour cache
  const cached = await getCached(cacheKey)
  if (cached) {
    return res.json(cached)
  }

  const sourceName = 'ISRIC SoilGrids 250m REST API'

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 6000)

    const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lat=${lat}&lon=${lon}&property=phh2o&property=clay&property=sand&property=soc&property=nitrogen&depth=0-5cm&depth=5-15cm&depth=15-30cm&value=mean`

    const response = await fetch(url, { signal: controller.signal })
    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`SoilGrids returned status ${response.status}`)
    }

    const json = await response.json()
    const properties = json?.properties?.layers

    if (!properties || !Array.isArray(properties)) {
      throw new Error('Invalid SoilGrids response structure')
    }

    // Helper to find layer property depth value
    const getPropVal = (propName, depthIndex) => {
      const prop = properties.find((p) => p.name === propName)
      return prop?.depths?.[depthIndex]?.values?.mean ?? null
    }

    const depths = ['0-5cm', '5-15cm', '15-30cm']
    const layers = depths.map((depth, idx) => {
      const rawPh = getPropVal('phh2o', idx)
      const rawClay = getPropVal('clay', idx)
      const rawSand = getPropVal('sand', idx)
      const rawSoc = getPropVal('soc', idx)
      const rawN = getPropVal('nitrogen', idx)

      return {
        depth,
        ph: rawPh !== null ? +(rawPh / 10).toFixed(1) : 7.2,
        clay_percent: rawClay !== null ? +(rawClay / 10).toFixed(1) : 51.0,
        sand_percent: rawSand !== null ? +(rawSand / 10).toFixed(1) : 16.0,
        silt_percent: +(100 - (rawClay !== null ? rawClay / 10 : 51) - (rawSand !== null ? rawSand / 10 : 16)).toFixed(1),
        organic_carbon_g_kg: rawSoc !== null ? +(rawSoc / 10).toFixed(1) : 7.5,
        nitrogen_cg_kg: rawN !== null ? rawN : 75,
      }
    })

    const topPh = layers[0]?.ph || 7.2
    const topClay = layers[0]?.clay_percent || 50

    const result = {
      source: sourceName,
      coordinates: { lat, lon },
      soil_classification: {
        wrb_class: topClay > 40 ? 'Vertisol / Heavy Clay' : 'Inceptisol / Loam',
        common_name: topClay > 40 ? 'Deep Black Cotton Soil (Regur)' : 'Alluvial Loamy Soil',
        drainage_class: topClay > 40 ? 'Moderately well drained to imperfectly drained' : 'Well drained',
        profile_depth_cm: 100,
      },
      layers,
      agronomic_summary: {
        soil_type: topClay > 40 ? 'Clay Loam / Heavy Vertisol' : 'Sandy Loam / Loam',
        ph_status: topPh > 7.5 ? 'Moderately Alkaline' : topPh > 6.5 ? 'Neutral to Slightly Alkaline' : 'Slightly Acidic',
        organic_matter: `${(layers[0].organic_carbon_g_kg / 10).toFixed(2)}% Organic Carbon`,
        drainage_recommendation: topClay > 40
          ? 'Deep cracking vertisol: install broadbed furrows (BBF) to prevent monsoon ponding.'
          : 'High infiltration rate: split nitrogen fertilizer applications to minimize leaching.',
      },
      sample: false,
    }

    await setCached(cacheKey, sourceName, result)
    return res.json(result)
  } catch (err) {
    console.warn(`[Soil API] Upstream error for ${lat},${lon}: ${err.message}. Serving built-in sample data.`)

    const fallbackResponse = {
      ...SAMPLE_SOIL_DATA,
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

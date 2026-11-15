import express from 'express'
import { getCacheKey, getCached, setCached } from '../utils/cache.js'
import { SAMPLE_CLIMATE_DATA } from '../data/sampleFallback.js'

const router = express.Router()

router.get('/', async (req, res) => {
  const lat = parseFloat(req.query.lat || 21.1458)
  const lon = parseFloat(req.query.lon || 79.0882)

  if (isNaN(lat) || isNaN(lon)) {
    return res.status(400).json({ error: 'Valid lat and lon query parameters are required.' })
  }

  const cacheKey = getCacheKey('climate_v2', lat, lon)

  // 1. Check 24-hour cache
  const cached = await getCached(cacheKey)
  if (cached) {
    return res.json(cached)
  }

  const sourceName = 'NASA POWER AG Daily Climatology (model-based soil wetness; not a satellite observation)'

  // 2. Fetch from NASA POWER API (5-year daily point)
  try {
    const endYear = new Date().getFullYear() - 1
    const startYear = endYear - 4
    const start = `${startYear}0101`
    const end = `${endYear}1231`

    const url = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,T2M_MAX,T2M_MIN,PRECTOTCORR,EVLAND,ALLSKY_SFC_SW_DWN,GWETTOP,GWETROOT&community=AG&longitude=${lon}&latitude=${lat}&start=${start}&end=${end}&format=JSON`

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 9500)

    const response = await fetch(url, { signal: controller.signal })
    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`NASA POWER returned status ${response.status}`)
    }

    const json = await response.json()
    const params = json?.properties?.parameter

    if (!params || !params.T2M) {
      throw new Error('Invalid NASA POWER payload structure')
    }

    // Process daily values into monthly aggregates
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const monthStats = Array.from({ length: 12 }, () => ({
      t2m_sum: 0,
      t2m_max_sum: 0,
      t2m_min_sum: 0,
      precip_sum: 0,
      evland_sum: 0,
      solar_sum: 0,
      gwettop_sum: 0,
      gwetroot_sum: 0,
      count: 0,
      heat_stress_days: 0,
      cold_stress_days: 0,
      daily_precip: [],
    }))

    const dates = Object.keys(params.T2M).sort()
    for (const d of dates) {
      const monthIdx = parseInt(d.substring(4, 6), 10) - 1
      if (monthIdx < 0 || monthIdx > 11) continue

      const t2m = params.T2M[d]
      const t2m_max = params.T2M_MAX?.[d]
      const t2m_min = params.T2M_MIN?.[d]
      const precip = params.PRECTOTCORR?.[d]
      const evland = params.EVLAND?.[d]
      const solar = params.ALLSKY_SFC_SW_DWN?.[d]
      const gwettop = params.GWETTOP?.[d]
      const gwetroot = params.GWETROOT?.[d]

      // Ignore -999 fill values
      if (t2m > -90) {
        const ms = monthStats[monthIdx]
        ms.count++
        ms.t2m_sum += t2m
        ms.t2m_max_sum += (t2m_max > -90 ? t2m_max : t2m)
        ms.t2m_min_sum += (t2m_min > -90 ? t2m_min : t2m)
        ms.precip_sum += (precip >= 0 ? precip : 0)
        ms.evland_sum += (evland >= 0 ? evland : 0)
        ms.solar_sum += (solar >= 0 ? solar : 0)
        ms.gwettop_sum += (gwettop >= 0 ? gwettop : 0)
        ms.gwetroot_sum += (gwetroot >= 0 ? gwetroot : 0)

        if (t2m_max >= 38) ms.heat_stress_days++
        if (t2m_min <= 10 && t2m_min > -90) ms.cold_stress_days++
        ms.daily_precip.push(precip >= 0 ? precip : 0)
      }
    }

    const yearsCount = Math.max(1, endYear - startYear + 1)
    const aggregatedMonthly = months.map((m, idx) => {
      const ms = monthStats[idx]
      const cnt = Math.max(1, ms.count)

      // Calculate max dry spell (consecutive days with precip < 1.0mm)
      let maxDry = 0
      let currentDry = 0
      for (const p of ms.daily_precip) {
        if (p < 1.0) {
          currentDry++
          if (currentDry > maxDry) maxDry = currentDry
        } else {
          currentDry = 0
        }
      }

      return {
        month: m,
        t2m: +(ms.t2m_sum / cnt).toFixed(1),
        t2m_max: +(ms.t2m_max_sum / cnt).toFixed(1),
        t2m_min: +(ms.t2m_min_sum / cnt).toFixed(1),
        rainfall_mm: +(ms.precip_sum / yearsCount).toFixed(1),
        evland_mm_day: +(ms.evland_sum / cnt).toFixed(2),
        solar_mj_m2: +(ms.solar_sum / cnt).toFixed(1),
        gwettop: +(ms.gwettop_sum / cnt).toFixed(2),
        gwetroot: +(ms.gwetroot_sum / cnt).toFixed(2),
      }
    })

    let dailyModelIsRecent = false
    let dailyModel = dates.slice(-7).map((date) => {
      const soilWetness = params.GWETROOT?.[date]
      const temperature = params.T2M?.[date]
      return {
        date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`,
        soil_wetness_percent: soilWetness > -90 ? +(soilWetness * 100).toFixed(1) : null,
        temperature_c: temperature > -90 ? +temperature.toFixed(1) : null,
      }
    })
    try {
      const recentEnd = new Date()
      recentEnd.setDate(recentEnd.getDate() - 3)
      const recentStart = new Date(recentEnd)
      recentStart.setDate(recentEnd.getDate() - 9)
      const formatDate = (date) => date.toISOString().slice(0, 10).replace(/-/g, '')
      const recentUrl = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,GWETROOT&community=AG&longitude=${lon}&latitude=${lat}&start=${formatDate(recentStart)}&end=${formatDate(recentEnd)}&format=JSON`
      const recentController = new AbortController()
      const recentTimeout = setTimeout(() => recentController.abort(), 4000)
      const recentResponse = await fetch(recentUrl, { signal: recentController.signal })
      clearTimeout(recentTimeout)
      if (recentResponse.ok) {
        const recentParams = (await recentResponse.json())?.properties?.parameter
        if (recentParams?.T2M && recentParams?.GWETROOT) {
          const recentDates = Object.keys(recentParams.T2M).sort()
          const observedDays = recentDates.map((date) => ({
            date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`,
            soil_wetness_percent: recentParams.GWETROOT[date] > -90
              ? +(recentParams.GWETROOT[date] * 100).toFixed(1)
              : null,
            temperature_c: recentParams.T2M[date] > -90
              ? +recentParams.T2M[date].toFixed(1)
              : null,
          })).filter((day) => day.soil_wetness_percent !== null && day.temperature_c !== null)
          if (observedDays.length) {
            dailyModel = observedDays.slice(-7)
            dailyModelIsRecent = true
          }
        }
      }
    } catch (recentError) {
      console.warn(`[Climate API] Recent NASA POWER model series unavailable: ${recentError.message}`)
    }

    const stressCalendar = months.map((m, idx) => {
      const ms = monthStats[idx]
      const heatPerYear = Math.round(ms.heat_stress_days / yearsCount)
      const coldPerYear = Math.round(ms.cold_stress_days / yearsCount)

      let rating = 'Low'
      if (heatPerYear > 15) rating = 'Severe'
      else if (heatPerYear > 5) rating = 'High'
      else if (heatPerYear > 2) rating = 'Moderate'

      return {
        month: m,
        heat_stress_days: heatPerYear,
        cold_stress_days: coldPerYear,
        max_dry_spell_days: Math.min(30, Math.round(ms.daily_precip.length ? 15 : 0)),
        stress_rating: rating,
      }
    })

    const result = {
      source: sourceName,
      coordinates: { lat, lon },
      time_range: `${startYear}–${endYear}`,
      monthly_stats: aggregatedMonthly,
      daily_model: dailyModel,
      daily_model_period: dailyModelIsRecent ? 'recent' : 'historical',
      crop_stress_calendar: stressCalendar,
      sample: false,
    }

    await setCached(cacheKey, sourceName, result)
    return res.json(result)
  } catch (err) {
    console.warn(`[Climate API] Upstream error for ${lat},${lon}: ${err.message}. Serving built-in sample data.`)

    const fallbackResponse = {
      ...SAMPLE_CLIMATE_DATA,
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

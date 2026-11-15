import express from 'express'
import { getCacheKey, getCached, setCached } from '../utils/cache.js'
import { SAMPLE_FORECAST_DATA } from '../data/sampleFallback.js'

const router = express.Router()

router.get('/', async (req, res) => {
  const lat = parseFloat(req.query.lat || 21.1458)
  const lon = parseFloat(req.query.lon || 79.0882)

  if (isNaN(lat) || isNaN(lon)) {
    return res.status(400).json({ error: 'Valid lat and lon query parameters are required.' })
  }

  const cacheKey = getCacheKey('forecast_v2', lat, lon)

  // 1. Check 24-hour cache
  const cached = await getCached(cacheKey)
  if (cached) {
    return res.json(cached)
  }

  const sourceName = 'Open-Meteo 7-Day Forecast & Air Quality (Note: NASA POWER does not provide weather forecasts)'

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 6000)

    // Parallel fetch: Open-Meteo Weather + Air Quality
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,windspeed_10m_max&hourly=precipitation,precipitation_probability,wind_speed_10m,soil_moisture_0_to_1cm,soil_moisture_1_to_3cm,soil_moisture_3_to_9cm&timezone=auto`
    const airQualityUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,european_aqi&timezone=auto`

    const [weatherRes, airRes] = await Promise.allSettled([
      fetch(weatherUrl, { signal: controller.signal }),
      fetch(airQualityUrl, { signal: controller.signal }),
    ])

    clearTimeout(timeoutId)

    if (weatherRes.status !== 'fulfilled' || !weatherRes.value.ok) {
      throw new Error(`Weather API failed or timed out`)
    }

    const weatherJson = await weatherRes.value.json()
    const daily = weatherJson?.daily

    if (!daily || !daily.time) {
      throw new Error('Malformed Open-Meteo response structure')
    }

    // Weather condition code helper
    const getWeatherCondition = (code) => {
      if (code === 0) return 'Clear / Sunny'
      if (code <= 3) return 'Partly Cloudy'
      if (code <= 48) return 'Fog / Haze'
      if (code <= 65) return 'Rain / Showers'
      if (code <= 82) return 'Heavy Showers'
      if (code <= 99) return 'Thunderstorm'
      return 'Overcast'
    }

    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const dailyForecast = daily.time.map((dateStr, idx) => {
      const d = new Date(dateStr)
      const dayName = idx === 0 ? 'Today' : daysOfWeek[d.getDay()]
      const hourly = weatherJson.hourly || {}
      const hourlyIndexes = (hourly.time || []).reduce((indexes, time, hourIndex) => {
        if (time.startsWith(dateStr)) indexes.push(hourIndex)
        return indexes
      }, [])
      const moistureValues = hourlyIndexes
        .map((hourIndex) => hourly.soil_moisture_0_to_1cm?.[hourIndex])
        .filter((value) => Number.isFinite(value))
      const firstHours = hourlyIndexes.slice(0, 12)
      let rainFreeHours = 0
      for (const hourIndex of firstHours) {
        const probability = hourly.precipitation_probability?.[hourIndex] || 0
        const precipitation = hourly.precipitation?.[hourIndex] || 0
        if (probability >= 30 || precipitation >= 0.1) break
        rainFreeHours++
      }

      return {
        date: dateStr,
        day: dayName,
        temp_max: daily.temperature_2m_max?.[idx] ?? 32,
        temp_min: daily.temperature_2m_min?.[idx] ?? 18,
        precipitation_mm: daily.precipitation_sum?.[idx] ?? 0,
        precipitation_prob: daily.precipitation_probability_max?.[idx] ?? 0,
        windspeed_kmh: daily.windspeed_10m_max?.[idx] ?? 10,
        condition: getWeatherCondition(daily.weathercode?.[idx] ?? 0),
        soil_moisture_vwc: moistureValues.length
          ? +(moistureValues.reduce((sum, value) => sum + value, 0) / moistureValues.length * 100).toFixed(1)
          : null,
        rain_free_hours: rainFreeHours,
      }
    })

    // Parse Air Quality if available
    let airQuality = SAMPLE_FORECAST_DATA.air_quality
    if (airRes.status === 'fulfilled' && airRes.value.ok) {
      try {
        const airJson = await airRes.value.json()
        const h = airJson?.hourly
        if (h && h.european_aqi) {
          const currentIdx = 0
          const eAqi = h.european_aqi[currentIdx] || 50
          airQuality = {
            aqi_european: eAqi,
            pm2_5: h.pm2_5?.[currentIdx] || 35.0,
            pm10: h.pm10?.[currentIdx] || 65.0,
            co: h.carbon_monoxide?.[currentIdx] || 400,
            no2: h.nitrogen_dioxide?.[currentIdx] || 20,
            advisory: eAqi > 80 ? 'Poor Air Quality. Limit prolonged outdoor exertion.' : 'Moderate to Good Air Quality for agricultural field tasks.',
          }
        }
      } catch (e) {
        // use default air quality
      }
    }

    const result = {
      source: sourceName,
      coordinates: { lat, lon },
      daily_forecast: dailyForecast,
      air_quality: airQuality,
      sample: false,
    }

    await setCached(cacheKey, sourceName, result)
    return res.json(result)
  } catch (err) {
    console.warn(`[Forecast API] Upstream error for ${lat},${lon}: ${err.message}. Serving sample data.`)

    const fallbackResponse = {
      ...SAMPLE_FORECAST_DATA,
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

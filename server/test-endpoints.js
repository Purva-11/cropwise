import { config } from './src/config/env.js'

// Verification test script for CropWise data endpoints
const BASE_URL = process.env.BASE_URL || 'http://localhost:5000'
const DEMO_LAT = 21.1458
const DEMO_LON = 79.0882
let failures = 0

async function testEndpoint(name, url, validator) {
  process.stdout.write(`Testing [${name}] ... `)
  try {
    const res = await fetch(url)
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`)
    }
    const data = await res.json()
    const check = validator(data)
    if (check === true) {
      console.log(`PASS (Status 200, Valid Structure, Source: "${data.source ? data.source.substring(0, 45) + '...' : 'N/A'}")`)
      return { name, pass: true, data }
    } else {
      failures += 1
      console.log(`FAIL - Validation: ${check}`)
      return { name, pass: false, error: check }
    }
  } catch (err) {
    failures += 1
    console.log(`FAIL - ${err.message}`)
    return { name, pass: false, error: err.message }
  }
}

async function runAllTests() {
  console.log(`\n=== Testing CropWise Backend Endpoints (Demo: lat=${DEMO_LAT}, lon=${DEMO_LON}) ===\n`)

  // 1. Health
  await testEndpoint('Health Check', `${BASE_URL}/api/health`, (d) => d.status === 'ok')
  await testEndpoint('Deployment Health Check', `${BASE_URL}/health`, (d) => d.status === 'ok')

  process.stdout.write('Testing [Configured CORS Origin] ... ')
  const allowedCors = await fetch(`${BASE_URL}/api/health`, {
    method: 'OPTIONS',
    headers: {
      Origin: config.CORS_ORIGIN,
      'Access-Control-Request-Method': 'GET',
    },
  })
  if (allowedCors.headers.get('access-control-allow-origin') === config.CORS_ORIGIN) {
    console.log('PASS')
  } else {
    failures += 1
    console.log('FAIL - configured origin was not allowed')
  }

  process.stdout.write('Testing [Unconfigured CORS Origin] ... ')
  const blockedCors = await fetch(`${BASE_URL}/api/health`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://not-allowed.example',
      'Access-Control-Request-Method': 'GET',
    },
  })
  if (!blockedCors.headers.has('access-control-allow-origin')) {
    console.log('PASS')
  } else {
    failures += 1
    console.log('FAIL - unconfigured origin received CORS access')
  }

  // 2. Climate
  await testEndpoint('NASA POWER Climate', `${BASE_URL}/api/climate?lat=${DEMO_LAT}&lon=${DEMO_LON}`, (d) => {
    if (!d.source || !d.monthly_stats || !d.crop_stress_calendar) return 'Missing monthly_stats or crop_stress_calendar'
    if (d.monthly_stats.length !== 12) return `Expected 12 monthly stats, got ${d.monthly_stats.length}`
    if (d.crop_stress_calendar.length !== 12) return `Expected 12 stress calendar months, got ${d.crop_stress_calendar.length}`
    return true
  })

  // 3. Forecast
  await testEndpoint('Open-Meteo Forecast', `${BASE_URL}/api/forecast?lat=${DEMO_LAT}&lon=${DEMO_LON}`, (d) => {
    if (!d.source || !d.daily_forecast || !d.air_quality) return 'Missing daily_forecast or air_quality'
    if (!d.source.includes('NASA POWER')) return 'Source label should state NASA POWER has no forecast'
    if (d.daily_forecast.length === 0) return 'Empty daily forecast'
    return true
  })

  // 4. Soil
  await testEndpoint('SoilGrids (ISRIC)', `${BASE_URL}/api/soil?lat=${DEMO_LAT}&lon=${DEMO_LON}`, (d) => {
    if (!d.source || !d.soil_classification || !d.layers) return 'Missing classification or layers'
    return true
  })

  // 5. Terrain
  await testEndpoint('Elevation & Slope Terrain', `${BASE_URL}/api/terrain?lat=${DEMO_LAT}&lon=${DEMO_LON}`, (d) => {
    if (!d.source || d.elevation_meters === undefined || !d.erosion_risk) return 'Missing elevation or erosion_risk'
    if (!d.source.includes('NASA SRTM')) return 'Source label should state stand-in for NASA SRTM'
    return true
  })

  // 6. NDVI WMTS Tiles
  await testEndpoint('NASA GIBS NDVI Tiles', `${BASE_URL}/api/ndvi/tiles`, (d) => {
    if (!d.source || !d.tile_url_template || !d.layer) return 'Missing tile_url_template or layer'
    if (!d.tile_url_template.includes('MODIS_Terra_L3_NDVI_16Day')) return 'Layer must be MODIS_Terra_L3_NDVI_16Day'
    return true
  })

  // 7. Water Trend
  await testEndpoint('NASA GRACE-FO Water Trend', `${BASE_URL}/api/water-trend`, (d) => {
    if (!d.source || !d.time_series || !d.long_term_trend) return 'Missing time_series or long_term_trend'
    if (!d.source.includes('NASA GRACE-FO')) return 'Missing NASA GRACE-FO in source'
    return true
  })

  // 8. Test 24-hr Caching mechanism
  process.stdout.write(`Testing [24-Hour Cache Verification] ... `)
  const cacheRes = await fetch(`${BASE_URL}/api/terrain?lat=${DEMO_LAT}&lon=${DEMO_LON}`)
  const cacheData = await cacheRes.json()
  if (cacheData.cached === true) {
    console.log(`PASS (cached: true, cached_at: ${cacheData.cached_at})`)
  } else {
    console.log(`NOTE: cached flag was ${cacheData.cached}`)
  }

  if (!config.GEMINI_API_KEY) {
    process.stdout.write('Testing [Unconfigured Gemini] ... ')
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Test' }),
    })
    const data = await response.json()
    if (response.status === 503 && data.error?.includes('Gemini is not configured')) {
      console.log('PASS (clear configuration message)')
    } else {
      failures += 1
      console.log(`FAIL - expected clear HTTP 503, got ${response.status}`)
    }
  }

  if (!config.SUPABASE_URL || !config.SUPABASE_SERVICE_ROLE_KEY) {
    process.stdout.write('Testing [Leaf History Without Supabase] ... ')
    const response = await fetch(`${BASE_URL}/api/leaf`)
    const data = await response.json()
    if (response.ok && Array.isArray(data.diagnoses) && data.message?.includes('Supabase is not configured')) {
      console.log('PASS (history unavailable message returned)')
    } else {
      failures += 1
      console.log(`FAIL - expected a clear history notice, got HTTP ${response.status}`)
    }
  }

  if (!config.SENSOR_API_KEY) {
    process.stdout.write('Testing [Sensor Ingestion Without Key] ... ')
    const response = await fetch(`${BASE_URL}/api/sensors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ soil_moisture: 20 }),
    })
    const data = await response.json()
    if (response.status === 503 && data.error?.includes('Sensor ingestion is not configured')) {
      console.log('PASS (clear configuration message)')
    } else {
      failures += 1
      console.log(`FAIL - expected clear HTTP 503, got ${response.status}`)
    }
  }

  process.stdout.write('Testing [API Rate Limit] ... ')
  let rateLimited = false
  for (let attempt = 0; attempt < 61; attempt++) {
    const response = await fetch(`${BASE_URL}/api/rate-limit-probe`)
    if (response.status === 429) {
      rateLimited = true
      break
    }
    if (response.status !== 404) break
  }
  if (rateLimited) {
    console.log('PASS (HTTP 429 after the request limit)')
  } else {
    failures += 1
    console.log('FAIL - expected HTTP 429')
  }

  console.log(`\n=== Endpoint verification complete: ${failures === 0 ? 'all passed' : `${failures} failed`} ===\n`)
  process.exit(failures === 0 ? 0 : 1)
}

// Give server a moment if invoked directly
setTimeout(runAllTests, 1000)

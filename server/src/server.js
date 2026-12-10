import express from 'express'
import cors from 'cors'
import { config } from './config/env.js'
import { supabase } from './db/supabase.js'
import { createRateLimiter } from './utils/rateLimit.js'

import climateRouter from './routes/climate.js'
import forecastRouter from './routes/forecast.js'
import soilRouter from './routes/soil.js'
import terrainRouter from './routes/terrain.js'
import ndviRouter from './routes/ndvi.js'
import waterTrendRouter from './routes/waterTrend.js'
import leafRouter from './routes/leaf.js'
import chatRouter from './routes/chat.js'
import translateRouter from './routes/translate.js'
import sensorsRouter from './routes/sensors.js'
import fieldLogRouter from './routes/fieldLog.js'
import nasaRouter from './routes/nasa.js'
import cropTraitsRouter from './routes/cropTraits.js'

const app = express()
app.set('trust proxy', 1)

const apiRateLimit = createRateLimiter({
  limit: 60,
  windowMs: 60_000,
  message: 'Too many API requests. Please wait a minute and try again.',
})
const paidProviderRateLimit = createRateLimiter({
  limit: 10,
  windowMs: 60_000,
  message: 'Too many AI requests. Please wait a minute and try again.',
})

app.use(cors({
  origin: (origin, callback) => callback(null, !origin || origin === config.CORS_ORIGIN),
}))
app.use(express.json({ limit: '8mb' }))

async function healthCheck(req, res) {
  let databaseConnected = false
  let databaseError = null
  if (supabase) {
    try {
      const { error } = await supabase.from('climate_cache').select('id').limit(1)
      databaseConnected = !error
      databaseError = error?.message || null
    } catch (error) {
      databaseError = error.message
    }
  }
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'CropWise Decision Support Backend',
    database_connected: databaseConnected,
    providers: {
      gemini: Boolean(config.GEMINI_API_KEY),
      earthdata: Boolean(config.EARTHDATA_USERNAME && config.EARTHDATA_PASSWORD),
      sensor_ingestion: Boolean(config.SENSOR_API_KEY),
      database: Boolean(supabase),
    },
    ...(databaseError ? { database_error: databaseError } : {}),
    endpoints: [
      'GET /api/climate?lat&lon',
      'GET /api/forecast?lat&lon',
      'GET /api/soil?lat&lon',
      'GET /api/terrain?lat&lon',
      'GET /api/ndvi/tiles?date',
      'GET /api/water-trend',
      'GET, POST /api/leaf',
      'POST /api/chat',
      'POST /api/translate',
      'GET, POST /api/sensors',
      'POST /api/sensors/demo',
      'GET, POST /api/field-log',
      'GET /api/nasa/status',
      'GET /api/crop-traits',
    ],
  })
}

app.get('/health', healthCheck)
app.get('/api/health', healthCheck)

// Data Endpoints
app.use('/api', apiRateLimit)
app.use(['/api/chat', '/api/translate'], paidProviderRateLimit)
app.use('/api/leaf', (req, res, next) =>
  req.method === 'POST' ? paidProviderRateLimit(req, res, next) : next()
)
app.use('/api/climate', climateRouter)
app.use('/api/forecast', forecastRouter)
app.use('/api/soil', soilRouter)
app.use('/api/terrain', terrainRouter)
app.use('/api/ndvi', ndviRouter)
app.use('/api/water-trend', waterTrendRouter)
app.use('/api/leaf', leafRouter)
app.use('/api/chat', chatRouter)
app.use('/api/translate', translateRouter)
app.use('/api/sensors', sensorsRouter)
app.use('/api/field-log', fieldLogRouter)
app.use('/api/nasa', nasaRouter)
app.use('/api/crop-traits', cropTraitsRouter)

// Global 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found', path: req.originalUrl })
})

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err)
  res.status(err.status || 500).json({
    error: err.status ? err.message : 'Internal Server Error',
    message: err.status ? undefined : err.message,
  })
})

const PORT = config.PORT || 5000
app.listen(PORT, () => {
  console.log(`[CropWise Server] Backend listening on http://localhost:${PORT}`)
})

export default app

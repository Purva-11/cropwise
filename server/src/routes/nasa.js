import express from 'express'
import { config } from '../config/env.js'

const router = express.Router()
let taskState = { status: 'not_started', taskId: null, error: null }
let taskStarted = false

async function startAppeearsTask(lat, lon) {
  taskStarted = true
  taskState = { status: 'submitting', taskId: null, error: null }
  try {
    const auth = Buffer.from(`${config.EARTHDATA_USERNAME}:${config.EARTHDATA_PASSWORD}`).toString('base64')
    const login = await fetch('https://appeears.earthdatacloud.nasa.gov/api/login', {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}` },
    })
    if (!login.ok) throw new Error(`AppEEARS login failed (HTTP ${login.status})`)
    const { token } = await login.json()
    const end = new Date()
    const start = new Date(end)
    start.setDate(end.getDate() - 32)
    const dateString = (date) => `${date.toISOString().slice(5, 7)}-${date.toISOString().slice(8, 10)}-${date.toISOString().slice(0, 4)}`
    const task = await fetch('https://appeears.earthdatacloud.nasa.gov/api/task', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        task_type: 'point',
        task_name: `CropWise MOD13Q1 ${dateString(end)}`,
        params: {
          dates: [{ startDate: dateString(start), endDate: dateString(end) }],
          layers: [{ product: 'MOD13Q1.061', layer: '_250m_16_days_NDVI' }],
          coordinates: [{ id: 'field', latitude: lat, longitude: lon }],
        },
      }),
    })
    if (!task.ok) {
      const details = await task.text()
      throw new Error(`AppEEARS task request failed (HTTP ${task.status}): ${details.slice(0, 300)}`)
    }
    const result = await task.json()
    taskState = { status: 'submitted', taskId: result.task_id || result.taskId || null, error: null }
  } catch (error) {
    taskState = { status: 'failed', taskId: null, error: error.message }
    console.warn('[AppEEARS] Background point task failed:', error.message)
  }
}

router.get('/status', (req, res) => {
  const configured = Boolean(config.EARTHDATA_USERNAME && config.EARTHDATA_PASSWORD)
  const lat = Number(req.query.lat ?? 18.1511)
  const lon = Number(req.query.lon ?? 74.5771)
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    return res.status(400).json({ error: 'Valid latitude and longitude are required.' })
  }
  if (configured && !taskStarted) {
    taskStarted = true
    taskState = { status: 'submitting', taskId: null, error: null }
    setImmediate(() => { startAppeearsTask(lat, lon) })
  }
  res.json({
    earthdata_configured: configured,
    mod13q1_status: configured ? taskState.status : 'planned',
    task_id: taskState.taskId,
    error: taskState.error,
    source: 'NASA AppEEARS MOD13Q1.061 point task (250m, 16-day NDVI)',
  })
})

export default router

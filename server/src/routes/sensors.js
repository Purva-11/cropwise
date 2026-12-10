import express from 'express'
import { config } from '../config/env.js'
import { supabase } from '../db/supabase.js'

const router = express.Router()
const numericFields = ['soil_moisture', 'temperature', 'humidity', 'rain']

function validReading(body) {
  return numericFields.every((field) =>
    body[field] === undefined || body[field] === null ||
    (Number.isFinite(Number(body[field])) && Number(body[field]) >= 0)
  ) && numericFields.some((field) => body[field] !== undefined && body[field] !== null)
}

async function insertReading(body) {
  if (!supabase) throw Object.assign(new Error('Database is not configured.'), { status: 503 })
  const reading = {
    field_id: body.field_id || null,
    soil_moisture: body.soil_moisture ?? null,
    temperature: body.temperature ?? null,
    humidity: body.humidity ?? null,
    rain: body.rain ?? null,
  }
  const { data, error } = await supabase
    .from('sensor_readings')
    .insert(reading)
    .select('id, field_id, time, soil_moisture, temperature, humidity, rain')
    .single()
  if (error) throw error
  return data
}

router.get('/', async (req, res, next) => {
  if (!supabase) return res.status(503).json({ error: 'Database is not configured.' })
  try {
    const { data, error } = await supabase
      .from('sensor_readings')
      .select('id, field_id, time, soil_moisture, temperature, humidity, rain')
      .order('time', { ascending: false })
      .limit(30)
    if (error) throw error
    res.json({ readings: data })
  } catch (error) {
    next(error)
  }
})

router.post('/', async (req, res, next) => {
  if (!config.SENSOR_API_KEY) {
    return res.status(503).json({ error: 'Sensor ingestion is not configured. Set SENSOR_API_KEY on the API server.' })
  }
  if (req.get('x-api-key') !== config.SENSOR_API_KEY) {
    return res.status(401).json({ error: 'A valid x-api-key is required.' })
  }
  if (!validReading(req.body || {})) {
    return res.status(400).json({ error: 'Provide at least one non-negative numeric sensor value.' })
  }
  try {
    res.status(201).json({ reading: await insertReading(req.body) })
  } catch (error) {
    next(error)
  }
})

router.post('/demo', async (req, res, next) => {
  try {
    const reading = {
      soil_moisture: +(24 + Math.random() * 8).toFixed(1),
      temperature: +(22 + Math.random() * 8).toFixed(1),
      humidity: +(35 + Math.random() * 35).toFixed(1),
      rain: 0,
    }
    res.status(201).json({ reading: await insertReading(reading), demo: true })
  } catch (error) {
    next(error)
  }
})

export default router

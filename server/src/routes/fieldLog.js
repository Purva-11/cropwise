import express from 'express'
import { supabase } from '../db/supabase.js'

const router = express.Router()
const actions = new Set(['irrigated', 'sprayed', 'fertilized', 'sowed'])

router.get('/', async (req, res, next) => {
  if (!supabase) return res.status(503).json({ error: 'Database is not configured.' })
  try {
    const { data, error } = await supabase
      .from('field_log')
      .select('id, date, action, note, tags, created_at')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw error
    res.json({ entries: data })
  } catch (error) {
    next(error)
  }
})

router.post('/', async (req, res, next) => {
  const { action, note = '', tags = [], date } = req.body || {}
  if (!actions.has(action)) return res.status(400).json({ error: 'Choose irrigated, sprayed, fertilized, or sowed.' })
  if (typeof note !== 'string' || note.length > 4000 || !Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string')) {
    return res.status(400).json({ error: 'Invalid note or tags.' })
  }
  if (!supabase) return res.status(503).json({ error: 'Database is not configured.' })
  try {
    const { data, error } = await supabase
      .from('field_log')
      .insert({ field_id: null, date: date || new Date().toISOString().slice(0, 10), action, note, tags })
      .select('id, date, action, note, tags, created_at')
      .single()
    if (error) throw error
    res.status(201).json({ entry: data })
  } catch (error) {
    next(error)
  }
})

export default router

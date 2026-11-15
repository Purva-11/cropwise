import express from 'express'
import { supabase } from '../db/supabase.js'

const router = express.Router()

router.get('/', async (req, res, next) => {
  if (!supabase) return res.status(503).json({ error: 'Database is not configured.' })
  try {
    const { data, error } = await supabase
      .from('crop_traits')
      .select('crop, water_need, n_fixing, root_depth, season, income_level, erosion_protection, notes')
      .order('crop')
    if (error) throw error
    res.json({ traits: data })
  } catch (error) {
    next(error)
  }
})

export default router

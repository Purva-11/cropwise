import express from 'express'
import { STATIC_GRACE_WATER_TREND } from '../data/sampleFallback.js'

const router = express.Router()

router.get('/', (req, res) => {
  return res.json({
    ...STATIC_GRACE_WATER_TREND,
    is_static_reference: true,
    last_updated: '2024-Q3 Release',
  })
})

export default router

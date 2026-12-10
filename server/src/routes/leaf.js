import express from 'express'
import { supabase } from '../db/supabase.js'
import { generateContent, extractJson } from '../utils/gemini.js'

const router = express.Router()
const languages = { en: 'English', hi: 'Hindi', mr: 'Marathi' }

router.get('/', async (req, res, next) => {
  if (!supabase) {
    return res.json({
      diagnoses: [],
      message: 'Supabase is not configured; diagnosis history is unavailable.',
    })
  }
  try {
    const { data, error } = await supabase
      .from('leaf_diagnoses')
      .select('id, top_diagnosis, confidence, detections, treatment_plan, created_at')
      .order('created_at', { ascending: false })
      .limit(20)
    if (error) throw error
    res.json({ diagnoses: data })
  } catch (error) {
    next(error)
  }
})

router.post('/', async (req, res, next) => {
  const { image, mimeType, language = 'en' } = req.body || {}
  if (typeof image !== 'string' || !/^data:image\/(jpeg|png|webp|gif);base64,/i.test(image)) {
    return res.status(400).json({ error: 'Upload a JPEG, PNG, WebP, or GIF image.' })
  }
  if (!languages[language]) return res.status(400).json({ error: 'Choose English, Hindi, or Marathi.' })
  try {
    const base64 = image.slice(image.indexOf(',') + 1)
    const mediaType = mimeType || image.match(/^data:(image\/[^;]+)/i)?.[1]
    if (!mediaType || !/^image\/(jpeg|png|webp|gif)$/i.test(mediaType)) {
      return res.status(400).json({ error: 'Unsupported image type.' })
    }

    const prompt = `Analyze this crop leaf photo for a farmer. Reply with JSON only, in ${languages[language]}, with exactly these string/number keys: {"problem":"...","confidence_percent":0,"cause":"...","fertilizer":"...","treatment":"...","prevention":"..."}. confidence_percent must be 0-100. If the photo is unclear, say so and use low confidence. Do not prescribe unsafe pesticide doses; advise checking the product label and local agronomist.`
    let diagnosis
    let lastError
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await generateContent([{
        parts: [
          { text: attempt ? `${prompt}\nYour previous response was invalid JSON. Return valid JSON only.` : prompt },
          { inline_data: { mime_type: mediaType, data: base64 } },
        ],
      }], { temperature: 0.2, responseMimeType: 'application/json' })
      try {
        diagnosis = extractJson(response)
        if (
          !diagnosis || typeof diagnosis.problem !== 'string' ||
          !Number.isFinite(Number(diagnosis.confidence_percent)) ||
          ['cause', 'fertilizer', 'treatment', 'prevention'].some((key) => typeof diagnosis[key] !== 'string')
        ) throw new Error('Missing or invalid diagnosis fields')
        break
      } catch (error) {
        lastError = error
      }
    }
    if (!diagnosis) throw Object.assign(new Error(`Gemini returned invalid diagnosis JSON: ${lastError?.message || 'invalid response'}`), { status: 502 })

    const confidence = Math.max(0, Math.min(100, Number(diagnosis.confidence_percent)))
    const row = {
      field_id: null,
      image_url: null,
      top_diagnosis: diagnosis.problem,
      confidence,
      detections: [{ problem: diagnosis.problem, confidence_percent: confidence }],
      treatment_plan: {
        cause: diagnosis.cause,
        fertilizer: diagnosis.fertilizer,
        treatment: diagnosis.treatment,
        prevention: diagnosis.prevention,
      },
    }
    if (!supabase) {
      return res.status(201).json({
        diagnosis: { ...row, id: null, created_at: new Date().toISOString() },
        saved: false,
        message: 'Supabase is not configured; this diagnosis was not saved.',
      })
    }
    const { data, error } = await supabase
      .from('leaf_diagnoses')
      .insert(row)
      .select('id, top_diagnosis, confidence, detections, treatment_plan, created_at')
      .single()
    if (error) throw error
    res.status(201).json({ diagnosis: data, saved: true })
  } catch (error) {
    next(error)
  }
})

export default router

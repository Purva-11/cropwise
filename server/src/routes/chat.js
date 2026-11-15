import express from 'express'
import { supabase } from '../db/supabase.js'
import { generateContent } from '../utils/gemini.js'

const router = express.Router()
const languages = { en: 'English', hi: 'Hindi', mr: 'Marathi' }

router.post('/', async (req, res, next) => {
  const { message, context = {}, language = 'en' } = req.body || {}
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Enter a message before sending.' })
  }
  if (!languages[language]) return res.status(400).json({ error: 'Choose English, Hindi, or Marathi.' })

  try {
    const prompt = `You are a practical crop advisor. Answer briefly and clearly in ${languages[language]}. Use the provided field context, do not invent measurements, distinguish estimates from observations, and say when local expert advice is needed. Avoid unsupported chemical doses. Field context: ${JSON.stringify(context)}\n\nFarmer's question: ${message.trim()}`
    const reply = await generateContent([{ parts: [{ text: prompt }] }], { temperature: 0.35 })
    if (supabase) {
      const { error } = await supabase.from('chat_messages').insert([
        { field_id: null, sender: 'farmer', message: message.trim(), language },
        { field_id: null, sender: 'ai', message: reply, language },
      ])
      if (error) throw error
    }
    res.json({ reply })
  } catch (error) {
    next(error)
  }
})

export default router

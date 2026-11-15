import { createHash } from 'node:crypto'
import express from 'express'
import { extractJson, generateContent } from '../utils/gemini.js'

const router = express.Router()
const translations = new Map()
const languageNames = { en: 'English', hi: 'Hindi', mr: 'Marathi' }
const TTL_MS = 24 * 60 * 60 * 1000

router.post('/', async (req, res, next) => {
  const { text, texts, language } = req.body || {}
  const values = Array.isArray(texts) ? texts : [text]
  if (!values.length || values.length > 32 || values.some((value) =>
    typeof value !== 'string' || !value.trim() || value.length > 12000
  )) {
    return res.status(400).json({ error: 'Provide 1 to 32 non-empty texts, each under 12,000 characters.' })
  }
  if (!languageNames[language]) return res.status(400).json({ error: 'Choose English, Hindi, or Marathi.' })

  try {
    const results = values.map((value) => {
      const source = value.trim()
      const key = createHash('sha256').update(`${language}:${source}`).digest('hex')
      const cached = translations.get(key)
      return cached && Date.now() - cached.at < TTL_MS
        ? { source, key, text: cached.text, cached: true }
        : { source, key, text: null, cached: false }
    })
    const missingIndexes = results
      .map((result, index) => result.text === null ? index : -1)
      .filter((index) => index >= 0)
    if (missingIndexes.length) {
      const inputs = missingIndexes.map((index) => results[index].source)
      const generated = await generateContent([{
        parts: [{ text: `Translate every item below into ${languageNames[language]}. Preserve their order and meaning, numbers, units, crop names, and formatting. Return a JSON array of strings only.\n${JSON.stringify(inputs)}` }],
      }], { temperature: 0.1, responseMimeType: 'application/json', maxOutputTokens: 8192 })
      const translationsList = extractJson(generated)
      if (!Array.isArray(translationsList) || translationsList.length !== inputs.length ||
        translationsList.some((translation) => typeof translation !== 'string')) {
        throw Object.assign(new Error('Gemini returned invalid translation data.'), { status: 502 })
      }
      missingIndexes.forEach((resultIndex, translationIndex) => {
        const translation = translationsList[translationIndex].trim()
        const result = results[resultIndex]
        result.text = translation
        translations.set(result.key, { text: translation, at: Date.now() })
      })
    }
    res.json({
      ...(Array.isArray(texts)
        ? { translations: results.map((result) => result.text), cached: results.every((result) => result.cached) }
        : { translation: results[0].text, cached: results[0].cached }),
    })
  } catch (error) {
    next(error)
  }
})

export default router

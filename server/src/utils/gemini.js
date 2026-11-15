import { config } from '../config/env.js'

let modelName
let modelsFetchedAt = 0
const MODEL_CACHE_MS = 60 * 60 * 1000
const MODEL_REQUEST_TIMEOUT_MS = 30000
const GENERATION_REQUEST_TIMEOUT_MS = 120000

export async function getFlashModel() {
  if (!config.GEMINI_API_KEY) {
    const error = new Error('Gemini is not configured. Add GEMINI_API_KEY to server/.env.')
    error.status = 503
    throw error
  }

  if (modelName && Date.now() - modelsFetchedAt < MODEL_CACHE_MS) return modelName

  let response
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), MODEL_REQUEST_TIMEOUT_MS)
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(config.GEMINI_API_KEY)}`,
      { signal: controller.signal }
    )
  } catch {
    const message = controller.signal.aborted
      ? 'Gemini model discovery timed out. Check the server network connection and try again.'
      : 'Could not reach Gemini to list available models. Check the server network connection and try again.'
    throw Object.assign(new Error(message), { status: 502 })
  } finally {
    clearTimeout(timeout)
  }
  if (!response.ok) {
    const error = new Error(response.status === 429
      ? 'Gemini rate limit reached. Please try again shortly.'
      : `Could not list Gemini models (HTTP ${response.status}).`)
    error.status = response.status === 429 ? 429 : 502
    throw error
  }

  const { models = [] } = await response.json()
  const candidates = models
    .filter((model) =>
      model.supportedGenerationMethods?.includes('generateContent') &&
      /gemini-.*flash/i.test(model.name || '') &&
      !/(?:tts|lite|image)/i.test(model.name || '')
    )
    .sort((a, b) => {
      const version = (name) => {
        const match = name.match(/gemini-(\d+)\.(\d+)-flash/i)
        return match ? Number(match[1]) * 100 + Number(match[2]) : 0
      }
      return version(b.name) - version(a.name)
    })

  if (!candidates.length) {
    throw Object.assign(new Error('No current Gemini Flash model supporting generateContent is available.'), { status: 503 })
  }

  modelName = candidates[0].name.replace(/^models\//, '')
  modelsFetchedAt = Date.now()
  return modelName
}

export async function generateContent(contents, generationConfig = {}) {
  const model = await getFlashModel()
  let response
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), GENERATION_REQUEST_TIMEOUT_MS)
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(config.GEMINI_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents, generationConfig }),
        signal: controller.signal,
      }
    )
  } catch {
    const message = controller.signal.aborted
      ? 'Gemini request timed out. Check the server network connection and try again.'
      : 'Could not reach Gemini. Check the server network connection and try again.'
    throw Object.assign(new Error(message), { status: 502 })
  } finally {
    clearTimeout(timeout)
  }

  if (!response.ok) {
    const error = new Error(response.status === 429
      ? 'Gemini rate limit reached. Please try again shortly.'
      : `Gemini request failed (HTTP ${response.status}).`)
    error.status = response.status === 429 ? 429 : 502
    throw error
  }

  const payload = await response.json()
  const text = payload.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || '')
    .join('')
  if (!text) throw Object.assign(new Error('Gemini returned an empty response. Please try again.'), { status: 502 })
  return text
}

export function extractJson(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  return JSON.parse(cleaned)
}

import { supabase } from '../db/supabase.js'

const MEMORY_CACHE = new Map()
const TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

export function getCacheKey(prefix, lat, lon) {
  const roundLat = Number(lat).toFixed(2)
  const roundLon = Number(lon).toFixed(2)
  return `${prefix}_${roundLat}_${roundLon}`
}

export async function getCached(key) {
  // 1. Check in-memory cache first
  const memoryEntry = MEMORY_CACHE.get(key)
  if (memoryEntry) {
    const age = Date.now() - memoryEntry.timestamp
    if (age < TTL_MS) {
      return {
        ...memoryEntry.data,
        cached: true,
        cached_at: new Date(memoryEntry.timestamp).toISOString(),
      }
    } else {
      MEMORY_CACHE.delete(key)
    }
  }

  // 2. Fallback to Supabase climate_cache table if configured
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('climate_cache')
        .select('*')
        .eq('field_key', key)
        .single()

      if (!error && data) {
        const fetchedAt = new Date(data.fetched_at).getTime()
        if (Date.now() - fetchedAt < TTL_MS) {
          // Re-populate memory cache
          MEMORY_CACHE.set(key, { timestamp: fetchedAt, data: data.data })
          return {
            ...data.data,
            cached: true,
            cached_at: data.fetched_at,
          }
        }
      }
    } catch (err) {
      // Ignore database cache error and proceed
    }
  }

  return null
}

export async function setCached(key, source, data) {
  const timestamp = Date.now()
  MEMORY_CACHE.set(key, { timestamp, data })

  if (supabase) {
    try {
      await supabase
        .from('climate_cache')
        .upsert(
          {
            field_key: key,
            source,
            data,
            fetched_at: new Date(timestamp).toISOString(),
          },
          { onConflict: 'field_key' }
        )
    } catch (err) {
      // Supabase cache write failure is non-fatal
    }
  }
}

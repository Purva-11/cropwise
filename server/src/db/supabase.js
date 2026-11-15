import { createClient } from '@supabase/supabase-js'
import { config } from '../config/env.js'

let supabase = null

if (config.SUPABASE_URL && config.SUPABASE_SERVICE_ROLE_KEY) {
  try {
    supabase = createClient(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
    console.log('[Supabase] Client initialized with service role.')
  } catch (err) {
    console.warn('[Supabase] Initialization failed:', err.message)
  }
} else {
  console.log('[Supabase] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in server/.env. Database operations will use fallback mode.')
}

export { supabase }

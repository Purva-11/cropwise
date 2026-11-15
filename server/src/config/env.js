import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const envPath = path.resolve(__dirname, '../../.env')

// Load environment variables exclusively from server/.env
dotenv.config({ path: envPath })

export const config = {
  PORT: process.env.PORT || 5000,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  SENSOR_API_KEY: process.env.SENSOR_API_KEY || '',
  EARTHDATA_USERNAME: process.env.EARTHDATA_USERNAME || '',
  EARTHDATA_PASSWORD: process.env.EARTHDATA_PASSWORD || '',
}

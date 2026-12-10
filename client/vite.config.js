import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const projectRoot = path.dirname(fileURLToPath(import.meta.url))
const serverEnvPath = path.resolve(projectRoot, '../server/.env')
let apiPort = '5000'
try {
  const serverEnv = readFileSync(serverEnvPath, 'utf8')
  const portLine = serverEnv.match(/^\s*PORT\s*=\s*(\d+)\s*$/m)
  if (portLine) apiPort = portLine[1]
} catch (error) {
  console.warn('[Vite] server/.env not found; proxying API requests to port 5000.')
}

export default defineConfig({
  plugins: [react()],
  server: {
    host:true,
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: `http://localhost:${apiPort}`,
        changeOrigin: true,
        secure: false,
      },
    },
  },
})

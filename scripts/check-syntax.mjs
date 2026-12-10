import { readdirSync } from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const files = []

function collectJavaScript(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'dist') {
        collectJavaScript(path.join(directory, entry.name))
      }
    } else if (/\.(?:cjs|js|mjs)$/.test(entry.name)) {
      files.push(path.join(directory, entry.name))
    }
  }
}

for (const directory of ['server', 'client', 'scripts']) {
  collectJavaScript(path.join(root, directory))
}

let failed = false
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' })
  if (result.status !== 0) {
    failed = true
    process.stderr.write(result.stderr || `Syntax check failed: ${file}\n`)
  }
}

if (failed) process.exit(1)
console.log(`Syntax checks passed for ${files.length} JavaScript files.`)

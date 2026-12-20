import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
// @ts-ignore Node types are not installed in this project.
import { execFileSync } from 'node:child_process'
import pkg from './package.json' with { type: 'json' }

let sha = 'dev'
try { sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim() || 'dev' } catch { /* no git */ }

export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __BUILD_SHA__: JSON.stringify(sha) },
})

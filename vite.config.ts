import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { configDefaults } from 'vitest/config'
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore Node types are not installed in this project.
import { execFileSync } from 'node:child_process'
import pkg from './package.json' with { type: 'json' }

let sha = 'dev'
try { sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim() || 'dev' } catch { /* no git */ }

export default defineConfig({
  plugins: [react()],
  // Dev only: the dashboard reads messages and analytics from the live site (needs the admin key).
  server: { proxy: Object.fromEntries(['/api/messages', '/api/analytics'].map((path) => [path, { target: 'https://paidout.vercel.app', changeOrigin: true }])) },
  test: { exclude: [...configDefaults.exclude, '.worktrees/**', '_to_delete/**'] },
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __BUILD_SHA__: JSON.stringify(sha) },
})

import { lazy, Suspense, useEffect, useState } from 'react'
import { latest, versions } from './versions'
import { DEV_TOOLS } from './versions/v0.6/admin/dev'
import Support from './components/support/Support'
import { LegalFooter, LegalPage, type LegalKind } from './components/legal'

const LEGAL: LegalKind[] = ['privacy', 'terms', 'content']
const readPage = () => {
  const p = new URLSearchParams(window.location.search).get('page') as LegalKind
  return LEGAL.includes(p) ? p : null
}

// Inline check (same as DEV_TOOLS) so Vite can drop the admin chunk from prod builds.
const Admin = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV === '1' ? lazy(() => import('./versions/v0.6/admin/Admin')) : null

// The live dashboard. Its own chunk, loaded only at /admin; the server checks the key.
const AdminGate = lazy(() => import('./versions/v0.6/admin/AdminGate'))

const readDev = () => DEV_TOOLS && new URLSearchParams(window.location.search).get('dev') === '1'

function readVersion(): string {
  if (!DEV_TOOLS) return latest.id
  const v = new URLSearchParams(window.location.search).get('v')
  return versions.some((x) => x.id === v) ? (v as string) : latest.id
}

export default function App() {
  const [id, setId] = useState(readVersion)
  const [dev, setDev] = useState(readDev)

  useEffect(() => {
    const onPop = () => {
      setId(readVersion())
      setDev(readDev())
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const pick = (next: string) => {
    const url = new URL(window.location.href)
    url.searchParams.set('v', next)
    window.history.pushState({}, '', url)
    setId(next)
  }

  const current = versions.find((x) => x.id === id) ?? latest
  const Game = current.Game

  // vercel.json serves index.html at /support and /admin.
  if (/^\/support\/?$/.test(window.location.pathname)) return <Support />
  if (/^\/admin\/?$/.test(window.location.pathname)) return <Suspense fallback={<p>Loading…</p>}><AdminGate /></Suspense>

  const legal = readPage()
  if (legal) return <LegalPage kind={legal} />

  if (dev && Admin) return <Suspense fallback={<p>Loading local dashboard…</p>}><Admin /></Suspense>

  return (
    <>
      {DEV_TOOLS && <div
        style={{
          position: 'fixed',
          top: 6,
          left: 6,
          zIndex: 1000,
          fontFamily: 'monospace',
          fontSize: 11,
          background: 'rgba(0,0,0,.6)',
          color: '#c8ccd4',
          padding: '2px 6px',
          borderRadius: 6,
        }}
      >
        <label>
          version{' '}
          <select value={current.id} onChange={(e) => pick(e.target.value)}>
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.id}
              </option>
            ))}
          </select>
        </label>
      </div>}
      <Suspense fallback={null}>
        <Game key={current.id} />
      </Suspense>
      <LegalFooter />
    </>
  )
}

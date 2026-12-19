import { lazy, Suspense, useEffect, useState } from 'react'
import { latest, versions } from './versions'

const Admin = lazy(() => import('./versions/v0.5/admin/Admin'))

function readVersion(): string {
  const v = new URLSearchParams(window.location.search).get('v')
  return versions.some((x) => x.id === v) ? (v as string) : latest.id
}

export default function App() {
  const [id, setId] = useState(readVersion)
  const [dev, setDev] = useState(() => new URLSearchParams(window.location.search).get('dev') === '1')

  useEffect(() => {
    const onPop = () => {
      setId(readVersion())
      setDev(new URLSearchParams(window.location.search).get('dev') === '1')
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

  if (dev) return <Suspense fallback={<p>Loading local dashboard…</p>}><Admin /></Suspense>

  return (
    <>
      <div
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
      </div>
      <Suspense fallback={null}>
        <Game key={current.id} />
      </Suspense>
    </>
  )
}

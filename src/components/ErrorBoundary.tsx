import { Component, type CSSProperties, type ErrorInfo, type ReactNode } from 'react'

const ERR_KEY = 'lsg_errors'
const SAVE_KEY = 'lsg_v5_save'
const BAK_KEY = 'lsg_v5_save.bak'
const MAX_ERRORS = 50

type Props = { children: ReactNode }
type State = { failed: boolean }

// Append one error record to lsg_errors (keeps the last 50). Never throws.
function storeError(err: unknown, context?: string) {
  try {
    const e = err instanceof Error ? err : new Error(String(err))
    const msg = context ? `${context}: ${e.message}` : e.message
    const record = { type: 'error', msg, stack: (e.stack || '').slice(0, 500), t: Date.now() }
    const list: unknown[] = JSON.parse(localStorage.getItem(ERR_KEY) || '[]')
    const next = (Array.isArray(list) ? list : []).concat(record).slice(-MAX_ERRORS)
    localStorage.setItem(ERR_KEY, JSON.stringify(next))
  } catch {
    /* storage full or blocked */
  }
}

// Log to console and save to lsg_errors. Safe to call from anywhere.
export function reportError(err: unknown, context?: string) {
  console.error(context ? `[${context}]` : '[error]', err)
  storeError(err, context)
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    reportError(error, 'render')
  }

  startFresh = () => {
    if (!window.confirm('Start fresh? Your current save will be moved to a backup and the game will restart.')) return
    try {
      const save = localStorage.getItem(SAVE_KEY)
      if (save !== null) localStorage.setItem(BAK_KEY, save)
      localStorage.removeItem(SAVE_KEY)
    } catch {
      /* if the backup fails, do not remove the save */
      return
    }
    window.location.reload()
  }

  render() {
    if (!this.state.failed) return this.props.children

    const btn: CSSProperties = {
      minHeight: 44,
      padding: '10px 18px',
      borderRadius: 8,
      fontSize: 16,
      cursor: 'pointer',
      border: '1px solid #4a4a5a',
      background: '#2a2a36',
      color: '#f2f2f5',
    }

    return (
      <div
        role="alert"
        style={{
          minHeight: '100vh',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 24,
          background: '#101014',
          color: '#f2f2f5',
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontSize: 24, margin: 0 }}>Something broke.</h1>
        <p style={{ fontSize: 18, maxWidth: 420, margin: 0, lineHeight: 1.5 }}>Your save is safe.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
          <button type="button" style={btn} onClick={() => window.location.reload()}>
            Reload
          </button>
          <button type="button" style={btn} onClick={this.startFresh}>
            Start fresh
          </button>
        </div>
      </div>
    )
  }
}

// Used by main.tsx: records window errors without showing the fallback.
export function installGlobalErrorHandlers() {
  window.addEventListener('error', (ev) => {
    reportError(ev.error ?? ev.message, 'window.error')
  })
  window.addEventListener('unhandledrejection', (ev) => {
    reportError(ev.reason, 'unhandledrejection')
  })
}

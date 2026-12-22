import { useState, type CSSProperties, type FormEvent } from 'react'
import { h1, link, muted, page } from '../legal/styles'

const field: CSSProperties = {
  display: 'block', width: '100%', boxSizing: 'border-box', marginTop: 6, padding: 10, minHeight: 44,
  font: 'inherit', color: '#e6e6e6', background: '#1c1f24', border: '1px solid #5f6368', borderRadius: 8,
}
const label: CSSProperties = { display: 'block', margin: '16px 0' }
const button: CSSProperties = {
  font: 'inherit', fontWeight: 600, minHeight: 44, padding: '10px 20px', cursor: 'pointer',
  color: '#14161a', background: '#8ab4f8', border: 0, borderRadius: 8,
}

const BUSY = 'We have had too many messages just now. Please try again in an hour.'
const FAILED = 'Your message was not sent. Please try again, or email us.'

/** Sends the form. Returns an error text, or null when the message was stored. */
export async function sendSupport(body: Record<string, unknown>, send: typeof fetch = fetch): Promise<string | null> {
  try {
    const res = await send('/api/support', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    })
    if (res.status === 429) return BUSY
    if (res.status === 400) return 'Please check your name, email and message.'
    if (!res.ok) return FAILED
    const reply = await res.json()
    if (reply.stored === true) return null
    return reply.stored === false ? BUSY : FAILED
  } catch { return FAILED }
}

export default function Support() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (state === 'sending') return
    const body = Object.fromEntries(new FormData(e.currentTarget))
    setState('sending')
    setError('')
    const problem = await sendSupport(body)
    setError(problem ?? '')
    setState(problem ? 'idle' : 'sent')
  }

  return (
    <main style={page}>
      <a href="/" style={link}>&larr; Back to game</a>
      <h1 style={h1}>Support</h1>
      {state === 'sent' ? <p role="status">Thank you. Your message was sent.</p> : <>
        <p>
          Found a problem or have a question about Paid Out? Send us a message, or email{' '}
          <a href="mailto:oblog6969@gmail.com" style={link}>oblog6969@gmail.com</a>.
        </p>
        <p style={muted}>
          This form is for help with the game. It is not a crisis or advice service. If you are in
          danger, contact your local emergency number.
        </p>
        <form onSubmit={submit}>
          <label style={label}>Name
            <input name="name" required maxLength={100} autoComplete="name" style={field} />
          </label>
          <label style={label}>Email
            <input name="email" type="email" required maxLength={254} autoComplete="email" style={field} />
          </label>
          <label style={label}>Message
            <textarea name="message" required maxLength={2000} rows={6} style={field} />
          </label>
          {/* Spam trap: hidden from people and screen readers. */}
          <div aria-hidden="true" style={{ display: 'none' }}>
            <input name="website" tabIndex={-1} autoComplete="off" />
          </div>
          {error && <p role="alert" style={{ color: '#f6aea9' }}>{error}</p>}
          <button type="submit" disabled={state === 'sending'} style={button}>
            {state === 'sending' ? 'Sending…' : 'Send message'}
          </button>
        </form>
        <p style={muted}>
          We use your details only to reply. See our <a href="/?page=privacy" style={link}>Privacy Policy</a>.
        </p>
      </>}
    </main>
  )
}

import { h1, link } from './styles'

export default function ContentNote() {
  return (
    <article
      style={{ border: '1px solid #3c4043', borderRadius: 8, padding: 16, background: '#1c1f24' }}
    >
      <h1 style={h1}>Content note</h1>
      <p>
        Paid Out deals with poverty, debt, homelessness and money stress. It is a
        game, not real advice.
      </p>
      <p>
        If these themes affect you, support is available:{' '}
        <a href="https://paidout.vercel.app/support" style={link}>https://paidout.vercel.app/support</a>
      </p>
    </article>
  )
}

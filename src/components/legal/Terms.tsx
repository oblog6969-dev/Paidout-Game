import { h1, h2, muted } from './styles'

export default function Terms() {
  return (
    <article>
      <h1 style={h1}>Terms of Use</h1>
      <p style={muted}>Effective date: [EFFECTIVE DATE]</p>

      <h2 style={h2}>Who can play</h2>
      <p>You must be 13 or older to play Paid Out.</p>

      <h2 style={h2}>Fiction</h2>
      <p>The game is fiction. Characters and events are made up.</p>

      <h2 style={h2}>Money figures</h2>
      <p>
        Money figures are simplified game values. They are not financial advice.
      </p>

      <h2 style={h2}>No warranty</h2>
      <p>
        The game is provided as is, without warranty of any kind. Saves may be lost
        if your browser data is cleared.
      </p>

      <h2 style={h2}>Changes</h2>
      <p>Game content and these terms may change at any time.</p>

      <h2 style={h2}>Contact</h2>
      <p>[OWNER NAME], [CONTACT EMAIL]</p>
    </article>
  )
}

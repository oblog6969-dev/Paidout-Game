import { h1, h2, muted } from './styles'

export default function Terms() {
  return (
    <article>
      <h1 style={h1}>Terms of Use</h1>
      <p style={muted}>Effective date: 22 December 2026</p>

      <h2 style={h2}>Who can play</h2>
      <p>
        You must be 13 or older to play Paid Out. If you are under the age of majority
        where you live, you confirm that a parent or guardian is aware you are playing.
      </p>

      <h2 style={h2}>Ownership and licence</h2>
      <p>
        Paid Out, including its code, text, artwork and design, is owned by Oblog and
        protected by copyright. You may play it in your web browser for personal,
        non-commercial use. You may not copy, resell, scrape or redistribute the game, or
        interfere with the hosting service. Third-party fonts and libraries stay under
        their own licences (see Credits).
      </p>

      <h2 style={h2}>Fiction</h2>
      <p>The game is fiction. Characters and events are made up.</p>

      <h2 style={h2}>Money figures</h2>
      <p>
        Money figures are simplified game values. They are not financial, legal, medical
        or mental-health advice.
      </p>

      <h2 style={h2}>No warranty and liability</h2>
      <p>
        To the extent the law allows, the game is provided "as is" and "as available",
        without warranty of any kind. Saves are stored in your browser and may be lost if
        your browser data is cleared. To the extent the law allows, Oblog is not liable
        for indirect or consequential loss, or for loss of save data, arising from your
        use of the game. Nothing in these terms limits rights or liability that cannot
        legally be excluded, including consumer rights in your country.
      </p>

      <h2 style={h2}>Links</h2>
      <p>
        Links to other websites are for convenience. We do not control them and are not
        responsible for them.
      </p>

      <h2 style={h2}>Changes</h2>
      <p>
        We may update the game or these terms. Changes take effect from the effective date
        shown above, and continuing to play means you accept them.
      </p>

      <h2 style={h2}>Contact</h2>
      <p>Oblog, oblog6969@gmail.com</p>
    </article>
  )
}

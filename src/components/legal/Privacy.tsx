import { h1, h2, muted } from './styles'

export default function Privacy() {
  return (
    <article>
      <h1 style={h1}>Privacy Policy</h1>
      <p style={muted}>Effective date: [EFFECTIVE DATE]</p>

      <h2 style={h2}>Who we are</h2>
      <p>Paid Out is a browser game run by [OWNER NAME]. Contact: [CONTACT EMAIL].</p>

      <h2 style={h2}>What is stored</h2>
      <p>
        Your saves, settings and gameplay stats, kept in your browser. We have no
        accounts, no cookies and no ads.
      </p>

      <h2 style={h2}>Visit statistics</h2>
      <p>
        The game is hosted on Vercel and uses Vercel Web Analytics to count visits.
        It does not use cookies. It records pages viewed, referrer, browser, operating
        system, device type and country, without building a profile of you. See
        Vercel's privacy notice for details.
      </p>

      <h2 style={h2}>Where</h2>
      <p>
        Only in your own browser, in localStorage (keys start with <code>lsg_</code>).
        This data stays on your device and is not sent to us.
      </p>

      <h2 style={h2}>How long</h2>
      <p>Until you delete it or your browser clears it. We do not keep a copy.</p>

      <h2 style={h2}>How to delete</h2>
      <p>
        Clear this site's data in your browser settings. An in-game delete button
        may be added later.
      </p>

      <h2 style={h2}>Possible future changes</h2>
      <p>
        These may be added later: a database on Neon, error
        reporting, and AI-generated story events via an
        AI provider. If any of this is added, this page will be updated first.
      </p>

      <h2 style={h2}>Children</h2>
      <p>
        Paid Out is not directed at children under 13. In the EU, if you are under
        16, please ask a parent or guardian before playing where local law requires it.
      </p>

      <h2 style={h2}>Changes</h2>
      <p>We may update this policy. The effective date above shows the latest version.</p>

      <h2 style={h2}>Contact</h2>
      <p>[OWNER NAME], [CONTACT EMAIL]</p>
    </article>
  )
}

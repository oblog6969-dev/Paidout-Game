import { h1, h2, muted } from './styles'

export default function Privacy() {
  return (
    <article>
      <h1 style={h1}>Privacy Policy</h1>
      <p style={muted}>Effective date: 22 December 2026</p>

      <h2 style={h2}>Who we are</h2>
      <p>Paidout is a browser game run by Oblog. Contact: oblog6969@gmail.com.</p>

      <h2 style={h2}>What is stored on your device</h2>
      <p>
        The game stores data in your browser's localStorage (keys start with{' '}
        <code>lsg_</code>): your current save and a backup save, settings (sound, tips,
        display mode), whether you finished the tour, summaries of finished runs, a local
        log of recent in-game actions, error details (up to 50 recent crash records, used
        for debugging), any feedback you send from the ending screen, a random player ID
        (<code>lsg_player</code>) and a queue of game data waiting to be sent. We have no
        accounts, no cookies and no ads.
      </p>

      <h2 style={h2}>What is sent to us</h2>
      <p>
        To see how the game is played and balanced, the game sends a copy of some game data
        to our database in the background: for each run, the version, city, start and end
        time, the day it ended, the ending and the final score and money; the in-game
        actions and choices you make, with the day; and any feedback you send (a rating and
        a comment of up to 1,000 characters). Each record carries the random player ID, not
        your name or email. Please do not type personal details into the feedback box. The
        database is hosted by Neon Inc. on Amazon Web Services in the United States. If a
        send fails, the game keeps the data on your device and tries again later. Runs that
        use developer tools are not sent. We publish only totals, such as runs per version
        and per ending.
      </p>

      <h2 style={h2}>Hosting and visit statistics</h2>
      <p>
        The game is hosted by Vercel Inc. (United States). To deliver the site and protect
        it from abuse, Vercel processes standard web request data, including your IP
        address and browser headers. We also use Vercel Web Analytics to count visits. It
        does not use cookies. It records pages viewed, referrer, browser, operating system,
        device type and country, and uses a short-lived hash to count unique visitors,
        without building a profile of you or following you across sites. See{' '}
        <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">
          Vercel's Privacy Policy
        </a>{' '}
        and{' '}
        <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noopener noreferrer">
          Web Analytics privacy documentation
        </a>
        . We do not sell or share your personal information, and we do not use it for
        advertising.
      </p>

      <h2 style={h2}>Legal basis, transfers and your rights</h2>
      <p>
        Where EU or UK data protection law applies, we rely on legitimate interests
        (GDPR Art. 6(1)(f)) to run and secure the game, measure basic traffic and gameplay,
        and reply to messages. Data processed by Vercel and Neon may be transferred to the United States,
        under the safeguards they provide (such as the EU-US Data Privacy Framework or
        Standard Contractual Clauses). You may ask us for access to, correction or deletion
        of, or restriction of any personal data we hold about you (for example an email
        you sent us), and you may object to processing. You may also complain to your local
        data protection authority. Contact: oblog6969@gmail.com.
      </p>

      <h2 style={h2}>Messages you send us</h2>
      <p>
        If you email oblog6969@gmail.com or use the support form, we use your name, email
        address and message only to reply. We keep them only as long as we need them to deal
        with your message, then delete them, unless the law requires us to keep them. You can
        ask us to delete them at any time. Support form
        messages are stored in the same database as the game data, but are not linked to
        your player ID. To limit spam, our server briefly holds your IP address in memory
        and does not store it in the database.
      </p>

      <h2 style={h2}>How long</h2>
      <p>
        On your device: until you delete it or your browser clears it. Game data in our database:
        we keep it only as long as it helps us run and balance the game. You can ask us to delete
        yours at any time (see How to delete). Visit statistics are kept by Vercel under its own retention rules.
      </p>

      <h2 style={h2}>How to delete</h2>
      <p>
        Clear this site's data in your browser settings to remove everything the game
        stores. To delete the game data we hold, email oblog6969@gmail.com with your player ID
        (the <code>lsg_player</code> value in this site's storage). The "Start fresh" button on the crash screen keeps a backup save on your
        device. Save files you exported stay wherever you saved them. An in-game delete
        button may be added later.
      </p>

      <h2 style={h2}>Possible future changes</h2>
      <p>
        These may be added later: error reporting, and AI-generated story events via an
        AI provider. If any of this is added, this page will be updated first.
      </p>

      <h2 style={h2}>Children</h2>
      <p>
        Paidout is not directed at children under 13, and we do not knowingly collect
        personal information from children under 13. If you believe a child under 13 has
        contacted us or given us personal information, email oblog6969@gmail.com and we will
        delete it. Where the age of digital consent in your country is higher than 13
        (up to 16 in some EU countries), please play with a parent or guardian's
        permission.
      </p>

      <h2 style={h2}>Changes</h2>
      <p>We may update this policy. The effective date above shows the latest version.</p>

      <h2 style={h2}>Contact</h2>
      <p>Oblog, oblog6969@gmail.com</p>
    </article>
  )
}

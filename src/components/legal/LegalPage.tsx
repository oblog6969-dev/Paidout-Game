import Privacy from './Privacy'
import Terms from './Terms'
import ContentNote from './ContentNote'
import { page, link } from './styles'

export type LegalKind = 'privacy' | 'terms' | 'content'

export default function LegalPage({ kind }: { kind: LegalKind }) {
  return (
    <main style={page}>
      <a href="/" style={link}>&larr; Back to game</a>
      {kind === 'privacy' && <Privacy />}
      {kind === 'terms' && <Terms />}
      {kind === 'content' && <ContentNote />}
    </main>
  )
}

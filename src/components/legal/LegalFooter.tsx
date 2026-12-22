import { link } from './styles'

export default function LegalFooter() {
  return (
    <footer style={{ fontSize: 12, textAlign: 'center', padding: 8 }}>
      <a href="/?page=privacy" style={link}>Privacy</a>
      {' · '}
      <a href="/?page=terms" style={link}>Terms</a>
      {' · '}
      <a href="/?page=content" style={link}>Content note</a>
      {' · '}
      <a href="/support" style={link}>Support</a>
    </footer>
  )
}

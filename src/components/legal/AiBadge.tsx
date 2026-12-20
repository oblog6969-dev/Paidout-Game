export default function AiBadge() {
  const text = 'This text was written by an AI system'
  return (
    <span
      title={text}
      aria-label={text}
      style={{
        display: 'inline-block', marginLeft: 6, padding: '0 6px', fontSize: 11,
        lineHeight: '16px', border: '1px solid #5f6368', borderRadius: 8,
        color: '#9aa0a6', verticalAlign: 'middle',
      }}
    >
      AI-written
    </span>
  )
}

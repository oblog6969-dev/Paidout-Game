// Draws the Record of 30 Days as a 1080x1350 PNG. No packages: plain canvas.
export interface CardData {
  city: string; ending: string; color: string; outcome: string; money: string; score: number; story: string
}

export async function shareCard(d: CardData): Promise<File> {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const g = canvas.getContext('2d')
  if (!g) throw new Error('No canvas')
  await document.fonts?.ready
  g.fillStyle = '#090b10'
  g.fillRect(0, 0, 1080, 1350)
  g.fillStyle = d.color
  g.fillRect(0, 0, 1080, 18)
  g.textAlign = 'center'

  const line = (text: string, y: number, font: string, fill: string) => {
    g.font = font
    g.fillStyle = fill
    g.fillText(text, 540, y, 920)
  }
  line('PAID OUT · RECORD OF 30 DAYS', 140, '30px "DM Mono", monospace', '#7d8494')
  line(d.city, 260, '600 64px Bitter, Georgia, serif', '#eef0f4')
  line(d.outcome, 330, '36px "DM Mono", monospace', '#c8ccd4')
  line(d.ending, 500, '700 76px Bitter, Georgia, serif', '#eef0f4')
  line(`${d.money} · Score ${d.score}`, 600, '44px "DM Mono", monospace', '#e3b341')

  const storyFont = 'italic 38px Bitter, Georgia, serif'
  g.font = storyFont
  let row = ''
  let y = 740
  for (const word of d.story.split(' ')) {
    if (row && g.measureText(`${row} ${word}`).width > 880) {
      line(row, y, storyFont, '#c8ccd4')
      y += 58
      row = word
    } else row = row ? `${row} ${word}` : word
  }
  line(row, y, storyFont, '#c8ccd4')
  line('Everyone gets paid. Few make it out.', 1270, '30px "DM Mono", monospace', '#4a9e8e')

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!blob) throw new Error('No image')
  return new File([blob], 'paid-out-record.png', { type: 'image/png' })
}

export function saveFile(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

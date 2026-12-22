import { COLORS, FONTS, LAYOUTS } from '../common/theme'
import { FIN_REACH } from '../stretching-line/motion'
import { draw, FIGURES } from '../stretching-line/scene'

// The link previews, in the size that social networks expect
export const CARD = { width: 1200, height: 630 }
export const ICON_SIZE = 64

export type CardText = { label: string; title: string; prompt: string }

// A still of a piece: the video frame at `seconds`, cut to the rows from `top` to `top + height`.
// The rows above hold the header and the captions. The video background is the card's color.
export type Piece = CardText & { seconds: number; top: number; height: number }

export const SITE: CardText = {
  label: 'OPTICAL ILLUSIONS',
  title: '目のふしぎの小さな実験室',
  prompt: 'どちらが長く見えますか？',
}

const piece = (number: string, title: string, prompt: string, still: Partial<Piece> & { seconds: number }) => ({
  label: `OPTICAL ILLUSIONS — No.${number}`,
  title,
  prompt,
  top: 190,
  height: 500,
  ...still,
})

// Titles and prompts from each page and the entry page. Moving pieces at a moment that shows what the figure is.
export const PIECES: Record<string, Piece> = {
  'walking-squares': piece('02', '歩く四角', '2つの四角の足どりを、見比べてください。', { seconds: 5 }),
  'straight-balls': piece('03', 'まっすぐな球', '1つだけ目で追うと、どうでしょう。', {
    seconds: 8,
    top: 170,
    height: 520,
  }),
  'vanishing-dots': piece('04', '消える点', 'まわりの点は、どう見えてくるでしょう。', {
    seconds: 11,
    top: 40,
    height: 660,
  }),
  'frozen-colors': piece('05', '止まる色', '輪が回りだすと、どう見えるでしょう。', { seconds: 5 }),
  'slanting-ball': piece('06', 'ななめに落ちる玉', '右の玉の落ち方を見てください。', { seconds: 6 }),
  'swelling-circle': piece('07', 'ふくらむ丸', '真ん中の丸の大きさを、見ていてください。', { seconds: 8 }),
  'stretching-line': piece('08', '入れかわる線', 'どちらが長く見えますか？', { seconds: 5.5 }),
  'climbing-stripes': piece('09', 'のぼる床屋の柱', 'どちらへ動いて見えるでしょう。', { seconds: 5 }),
}

// The part of the card below the text, for the figure
const AREA = { top: 245, bottom: 605 }
// Center of No.08's figure on the site card, and its size relative to the video
const SITE_FIGURE = { x: 600, y: 420, scale: 0.68 }

type Text = { font: keyof typeof FONTS; size: number; y: number; color: string; spacing?: number }

function drawCentered(ctx: CanvasRenderingContext2D, text: string, style: Text): void {
  ctx.save()
  ctx.font = FONTS[style.font].replace('{size}', String(style.size))
  ctx.letterSpacing = `${(style.spacing ?? 0) * style.size}px`
  ctx.textAlign = 'center'
  ctx.fillStyle = style.color
  ctx.fillText(text, CARD.width / 2, style.y)
  ctx.restore()
}

function drawCard(ctx: CanvasRenderingContext2D, text: CardText, drawFigure: () => void): void {
  ctx.fillStyle = COLORS.background
  ctx.fillRect(0, 0, CARD.width, CARD.height)
  // The figures fill their own background in the card's color, so they come before the text
  drawFigure()
  drawCentered(ctx, text.label, { font: 'label', size: 20, y: 70, color: COLORS.subtext, spacing: 0.3 })
  drawCentered(ctx, text.title, { font: 'japanese', size: 68, y: 150, color: COLORS.text, spacing: 0.05 })
  drawCentered(ctx, text.prompt, { font: 'japanese', size: 36, y: 212, color: COLORS.subtext, spacing: 0.03 })
}

// No.08 at rest, with the upper line looking longer
export function drawSiteCard(ctx: CanvasRenderingContext2D): void {
  drawCard(ctx, SITE, () => {
    const { x, y } = FIGURES.landscape
    ctx.save()
    ctx.translate(SITE_FIGURE.x - x * SITE_FIGURE.scale, SITE_FIGURE.y - y * SITE_FIGURE.scale)
    ctx.scale(SITE_FIGURE.scale, SITE_FIGURE.scale)
    draw(ctx, FIN_REACH, { lines: 1, fins: 1, ruler: 0 })
    ctx.restore()
  })
}

// `frame` is the landscape video frame of the piece at `piece.seconds`
export function drawPieceCard(ctx: CanvasRenderingContext2D, piece: Piece, frame: CanvasImageSource): void {
  drawCard(ctx, piece, () => {
    const { width } = LAYOUTS.landscape
    const scale = (AREA.bottom - AREA.top) / piece.height
    const left = (CARD.width - width * scale) / 2
    ctx.drawImage(frame, 0, piece.top, width, piece.height, left, AREA.top, width * scale, piece.height * scale)
  })
}

// The tab icon: one line with outward fins, in the colors of the videos
export function drawIcon(ctx: CanvasRenderingContext2D): void {
  const unit = ICON_SIZE / 16
  ctx.fillStyle = COLORS.background
  ctx.beginPath()
  ctx.roundRect(0, 0, ICON_SIZE, ICON_SIZE, 3 * unit)
  ctx.fill()
  ctx.strokeStyle = COLORS.terracotta
  ctx.lineWidth = 2 * unit
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(5.5 * unit, 8 * unit)
  ctx.lineTo(10.5 * unit, 8 * unit)
  for (const [end, tip] of [
    [5.5, 1.5],
    [10.5, 14.5],
  ]) {
    ctx.moveTo(tip * unit, 3.5 * unit)
    ctx.lineTo(end * unit, 8 * unit)
    ctx.lineTo(tip * unit, 12.5 * unit)
  }
  ctx.stroke()
}

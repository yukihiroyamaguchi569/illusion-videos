import { COLORS, FONTS } from '../common/theme'
import { FIN_REACH } from '../stretching-line/motion'
import { draw, FIGURES } from '../stretching-line/scene'

// The link preview of the whole site, in the size that social networks expect
export const CARD = { width: 1200, height: 630 }

const TITLE = '目のふしぎの小さな実験室'
const LABEL = 'OPTICAL ILLUSIONS'
const QUESTION = 'どちらが長く見えますか？'

// Center of No.08's figure on the card, and its size relative to the video
const FIGURE = { x: 600, y: 420, scale: 0.68 }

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

export function drawSiteCard(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = COLORS.background
  ctx.fillRect(0, 0, CARD.width, CARD.height)
  // No.08 at rest, with the upper line looking longer. It fills its own background in the card's color,
  // so it comes before the text.
  const { x, y } = FIGURES.landscape
  ctx.save()
  ctx.translate(FIGURE.x - x * FIGURE.scale, FIGURE.y - y * FIGURE.scale)
  ctx.scale(FIGURE.scale, FIGURE.scale)
  draw(ctx, FIN_REACH, { lines: 1, fins: 1, ruler: 0 })
  ctx.restore()
  drawCentered(ctx, LABEL, { font: 'label', size: 20, y: 70, color: COLORS.subtext, spacing: 0.3 })
  drawCentered(ctx, TITLE, { font: 'japanese', size: 68, y: 150, color: COLORS.text, spacing: 0.05 })
  drawCentered(ctx, QUESTION, { font: 'japanese', size: 36, y: 212, color: COLORS.subtext, spacing: 0.03 })
}

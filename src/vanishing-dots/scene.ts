import type { Film } from '../common/film'
import { drawBackground, drawClosing, drawHeader, drawTitleCard, type Caption } from '../common/text'
import { COLORS, FONTS, LAYOUTS, type Orientation } from '../common/theme'
import { ease, visibility, type Span } from '../common/timeline'
import { dotStrength, FIELDS, placeDots, type Dot } from './dots'

export type Settings = {
  // Opacity of the whole figure. The background stays as it is, so the screen never changes as a whole.
  alpha?: number
  // 1 shows a thin ring around each dot
  outline: number
  // Above 0 (sharp edge) and up to 1 (soft)
  blur: number
}

const GRADIENT_STEPS = 24
const DOTS = { landscape: placeDots(FIELDS.landscape), vertical: placeDots(FIELDS.vertical) }

export function draw(
  ctx: CanvasRenderingContext2D,
  { alpha = 1, outline, blur }: Settings,
  orientation: Orientation = 'landscape',
): void {
  const { x: centerX, y: centerY } = FIELDS[orientation]
  const dots = DOTS[orientation]
  drawBackground(ctx, LAYOUTS[orientation])
  ctx.save()
  ctx.globalAlpha = alpha
  dots.forEach((dot) => drawDot(ctx, dot, blur))
  // Small, dark and sharp, so that this one does not fade
  ctx.fillStyle = COLORS.terracotta
  ctx.beginPath()
  ctx.arc(centerX, centerY, LAYOUTS[orientation].width / 160, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = alpha * outline
  ctx.strokeStyle = COLORS.gray
  ctx.lineWidth = 1.5
  dots.forEach(({ x, y, radius }) => {
    ctx.beginPath()
    ctx.arc(x, y, radius * (1 + blur * 0.5), 0, Math.PI * 2)
    ctx.stroke()
  })
  ctx.restore()
}

function drawDot(ctx: CanvasRenderingContext2D, { x, y, radius, color }: Dot, blur: number): void {
  const reach = radius * (1 + blur)
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, reach)
  for (let step = 0; step <= GRADIENT_STEPS; step += 1) {
    const offset = step / GRADIENT_STEPS
    const alpha = Math.round(dotStrength(offset, blur) * 255)
    gradient.addColorStop(offset, `${color}${alpha.toString(16).padStart(2, '0')}`)
  }
  ctx.fillStyle = gradient
  ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2)
}

// `y` is measured from the center dot. The captions sit right below it, which leaves the edges to the dots
// and keeps the eyes near the center. Vertical: smaller than usual to fit between the dots on both sides.
const CAPTION_PLACES = {
  landscape: { main: { size: 32, y: 92 }, sub: { size: 20, y: 132 } },
  vertical: { main: { size: 46, y: 118 }, sub: { size: 32, y: 176 } },
}

function drawCaption(ctx: CanvasRenderingContext2D, orientation: Orientation, caption: Caption, seconds: number): void {
  const { x, y } = FIELDS[orientation]
  const { main, sub } = CAPTION_PLACES[orientation]
  ctx.save()
  ctx.globalAlpha = visibility(seconds, caption)
  ctx.textAlign = 'center'
  ctx.font = FONTS.japanese.replace('{size}', String(main.size))
  ctx.fillStyle = COLORS.text
  ctx.fillText(caption.main, x, y + main.y)
  ctx.font = FONTS.japanese.replace('{size}', String(sub.size))
  ctx.fillStyle = COLORS.subtext
  ctx.fillText(caption.sub, x, y + sub.y)
  ctx.restore()
}

const SERIES = { number: '04', title: 'The Vanishing Dots' }
const DURATION = 32

// Nothing on the screen changes in this time: any change would bring the faded dots back
export const STARE = { from: 7.8, to: 20.8 }

const TITLE: Span = { from: -1, to: 3.2, fade: 0.8 }
export const STAGE: Span = { from: 3.2, to: 29.2, fade: 1.2 }
const CLOSING = { from: 29.2, to: DURATION + 1, fade: 1, message: '変わるのは、見え方だけ。' }
const HEADERS: Span[] = [
  { from: 3.2, to: STARE.from, fade: 1.2 },
  { from: STARE.to, to: 29.2, fade: 1.2 },
]
const OUTLINE = { from: 24, fade: 2 }

export const CAPTIONS: Caption[] = [
  { from: 4, to: STARE.from, fade: 0.7, main: '真ん中の点を見つめてください。', sub: '13秒ほど、目を動かさずに。' },
  { from: STARE.to, to: 24.4, fade: 0.7, main: '目を動かすと、戻ってきます。', sub: '見え方には個人差があります。' },
  { from: 24.4, to: 28, fade: 0.7, main: '点は、ずっとここにありました。', sub: '色も濃さも、変えていません。' },
]

export const film: Film = {
  duration: DURATION,
  drawFrame: (ctx, seconds, orientation) => {
    const layout = LAYOUTS[orientation]
    const outline = ease((seconds - OUTLINE.from) / OUTLINE.fade)
    draw(ctx, { alpha: visibility(seconds, STAGE), outline, blur: 1 }, orientation)
    HEADERS.forEach((span) => drawHeader(ctx, layout, SERIES, visibility(seconds, span)))
    CAPTIONS.forEach((caption) => drawCaption(ctx, orientation, caption, seconds))
    drawTitleCard(ctx, layout, SERIES, visibility(seconds, TITLE))
    drawClosing(ctx, layout, { series: SERIES, message: CLOSING.message, alpha: visibility(seconds, CLOSING) })
  },
}

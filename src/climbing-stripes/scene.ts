import type { Film } from '../common/film'
import { drawBackground, drawCaption, drawClosing, drawHeader, drawTitleCard, type Caption } from '../common/text'
import { COLORS, LAYOUTS, type Orientation } from '../common/theme'
import { visibility, type Span } from '../common/timeline'
import { LONG_SIDE, markPosition, STRIPE_INDEXES, stripeEdge, windowSize } from './motion'

export type Settings = {
  // 0 is the tall window, 1 the wide one
  wide: number
  marks: number
  opacity: number
}

// Center of the window on the screen, and the size of one drawing unit in pixels.
// Vertical: both windows stay inside x = 144 to 936 and y = 585 to 1455.
export const FIGURES: Record<Orientation, { x: number; y: number; scale: number }> = {
  landscape: { x: 640, y: 444, scale: 1 },
  vertical: { x: 540, y: 1020, scale: 1.8 },
}

const LIGHT_STRIPE = '#E0D9CE'
// Softer than the terracotta and gray of the series, to keep the contrast low
const STRIPES = ['#CF8A6C', '#9C958B']

// Heights of the marks
const MARK_ROWS = [-132, 0, 132]

export function draw(
  ctx: CanvasRenderingContext2D,
  seconds: number,
  { wide, marks, opacity }: Settings,
  orientation: Orientation = 'landscape',
): void {
  const figure = FIGURES[orientation]
  const { width, height } = windowSize(wide)
  drawBackground(ctx, LAYOUTS[orientation])
  ctx.save()
  ctx.translate(figure.x, figure.y)
  ctx.scale(figure.scale, figure.scale)
  // The ends belong to the pole. Along the wide window they would seem to cover the ends of the stripes.
  ctx.globalAlpha = opacity * (1 - wide)
  ctx.fillStyle = COLORS.gray
  ctx.fillRect(-width / 2 - 10, -height / 2 - 18, width + 20, 18)
  ctx.fillRect(-width / 2 - 10, height / 2, width + 20, 18)
  // Still lines on both sides, at the heights of the marks
  clip(ctx, LONG_SIDE * 2, height)
  ctx.globalAlpha = opacity * marks
  ctx.fillStyle = COLORS.subtext
  MARK_ROWS.forEach((row) => ctx.fillRect(-width / 2 - 44, row - 1, width + 88, 2))
  clip(ctx, width, height)
  ctx.globalAlpha = 1
  drawStripes(ctx, seconds)
  ctx.globalAlpha = marks
  MARK_ROWS.forEach((row) => drawMarks(ctx, row, seconds))
  // Fades the stripes by covering the window only, so that the background keeps its brightness
  ctx.globalAlpha = 1 - opacity
  ctx.fillStyle = COLORS.background
  ctx.fillRect(-width / 2, -height / 2, width, height)
  ctx.restore()
}

function clip(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.beginPath()
  ctx.rect(-width / 2, -height / 2, width, height)
  ctx.clip()
}

function drawStripes(ctx: CanvasRenderingContext2D, seconds: number): void {
  const end = LONG_SIDE / 2
  ctx.fillStyle = LIGHT_STRIPE
  ctx.fillRect(-end, -end, LONG_SIDE, LONG_SIDE)
  for (const index of STRIPE_INDEXES) {
    ctx.fillStyle = index % 2 === 0 ? STRIPES[0] : STRIPES[1]
    ctx.beginPath()
    ctx.moveTo(stripeEdge(index, -end, seconds), -end)
    ctx.lineTo(stripeEdge(index + 0.5, -end, seconds), -end)
    ctx.lineTo(stripeEdge(index + 0.5, end, seconds), end)
    ctx.lineTo(stripeEdge(index, end, seconds), end)
    ctx.fill()
  }
}

function drawMarks(ctx: CanvasRenderingContext2D, row: number, seconds: number): void {
  ctx.fillStyle = COLORS.text
  for (const index of STRIPE_INDEXES) {
    const { x, y } = markPosition(index, row, seconds)
    ctx.beginPath()
    ctx.arc(x, y, 8, 0, Math.PI * 2)
    ctx.fill()
  }
}

const SERIES = { number: '09', title: 'The Climbing Stripes' }
const MESSAGE = 'のぼって見えたのは、窓のせい。'
const DURATION = 32

const STAGE: Span = { from: 3.2, to: 29, fade: 1.2 }
const TITLE: Span = { from: -1, to: 3.2, fade: 0.8 }
const MARKS: Span = { from: 10.2, to: 16.8, fade: 1.2 }
const WIDE: Span = { from: 16.8, to: 25.6, fade: 3 }
const CLOSING: Span = { from: 29, to: DURATION + 1, fade: 1 }

const fade = 0.7
const CAPTIONS: Caption[] = [
  { from: 4.2, to: 10.2, fade, main: 'しまが、上へのぼって見えます。', sub: '下から上へ、ゆっくりと。' },
  { from: 10.2, to: 16.6, fade, main: '印を付けると、真横に動いています。', sub: 'しまは、横に動かしているだけです。' },
  { from: 16.8, to: 22.6, fade, main: '横長の窓では、横へ流れて見えます。', sub: 'しまの動きは、同じままです。' },
  { from: 22.8, to: 28.8, fade, main: '縦長に戻すと、またのぼって見えます。', sub: '変えたのは、窓の形だけです。' },
]

export const film: Film = {
  duration: DURATION,
  drawFrame: (ctx, seconds, orientation) => {
    const layout = LAYOUTS[orientation]
    const stage = visibility(seconds, STAGE)
    const settings = { wide: visibility(seconds, WIDE), marks: visibility(seconds, MARKS), opacity: stage }
    draw(ctx, seconds, settings, orientation)
    drawHeader(ctx, layout, SERIES, stage)
    CAPTIONS.forEach((caption) => drawCaption(ctx, layout, caption, seconds))
    drawTitleCard(ctx, layout, SERIES, visibility(seconds, TITLE))
    drawClosing(ctx, layout, { series: SERIES, message: MESSAGE, alpha: visibility(seconds, CLOSING) })
  },
}

import type { Film } from '../common/film'
import { drawBackground, drawCaption, drawClosing, drawHeader, drawTitleCard, type Caption } from '../common/text'
import { COLORS, LAYOUTS, type Orientation } from '../common/theme'
import { ease, visibility, type Span } from '../common/timeline'
import { surroundCircles, TARGET_RADIUS, targetCircle, TRAVEL_ANGLE, type Circle } from './motion'

export type Settings = {
  // Opacity of each part, from 0 to 1.
  target: number
  surround: number
  // Two parallel lines that touch the center circle on both sides, all along its way
  rails: number
}

// Place of the surrounding circle that stays still, and the size of one drawing unit in pixels.
// Vertical: the figure spans x = 135 to 945 and y = 643 to 1377, inside the safe area.
const FIGURES: Record<Orientation, { x: number; y: number; scale: number }> = {
  landscape: { x: 545, y: 285, scale: 1 },
  vertical: { x: 397, y: 763, scale: 1.5 },
}

const RAIL = { from: 12, to: 244, width: 2 }

export function draw(
  ctx: CanvasRenderingContext2D,
  seconds: number,
  { target, surround, rails }: Settings,
  orientation: Orientation = 'landscape',
): void {
  const { x, y, scale } = FIGURES[orientation]
  drawBackground(ctx, LAYOUTS[orientation])
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.globalAlpha = surround
  surroundCircles(seconds).forEach((circle) => fillCircle(ctx, circle, COLORS.gray))
  ctx.globalAlpha = target
  fillCircle(ctx, targetCircle(seconds), COLORS.terracotta)
  ctx.globalAlpha = rails
  drawRails(ctx)
  ctx.restore()
}

function fillCircle(ctx: CanvasRenderingContext2D, { x, y, radius }: Circle, color: string): void {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
}

function drawRails(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.rotate(TRAVEL_ANGLE)
  ctx.strokeStyle = COLORS.text
  ctx.lineWidth = RAIL.width
  ctx.beginPath()
  for (const side of [-1, 1]) {
    const offset = side * (TARGET_RADIUS + RAIL.width / 2)
    ctx.moveTo(RAIL.from, offset)
    ctx.lineTo(RAIL.to, offset)
  }
  ctx.stroke()
  ctx.restore()
}

const SERIES = { number: '07', title: 'The Swelling Circle' }
const MESSAGE = 'ふくらんだのは、まわりだけ。'
const DURATION = 30

const TITLE: Span = { from: -1, to: 3.2, fade: 0.8 }
export const STAGE: Span = { from: 3.2, to: 26.8, fade: 1.2 }
export const RAILS: Span = { from: 13.8, to: 23, fade: 1.4 }
const CLOSING: Span = { from: 26.8, to: DURATION + 1, fade: 1 }
// The surrounding circles leave, and return while the rails are still there
const LEAVE = { from: 12, fade: 2 }
const RETURN = { from: 17.8, fade: 2 }

const CAPTIONS: Caption[] = [
  { from: 4, to: 7, main: '真ん中の丸を見てください。', sub: '大きさに注目します。' },
  { from: 7, to: 12, main: '真ん中が、伸び縮みして見えます。', sub: '見え方には個人差があります。' },
  { from: 12.4, to: 17.8, main: '真ん中は、ずっと同じ大きさです。', sub: '2本の平行な線に、いつも接しています。' },
  { from: 17.8, to: 22.4, main: 'まわりの丸が戻っても、同じです。', sub: '大きさが変わるのは、まわりの丸だけです。' },
  { from: 22.4, to: 26.6, main: 'もう一度、見てください。', sub: 'また、伸び縮みして見えます。' },
].map((caption) => ({ ...caption, fade: 0.7 }))

function surroundAlpha(seconds: number): number {
  return 1 - ease((seconds - LEAVE.from) / LEAVE.fade) + ease((seconds - RETURN.from) / RETURN.fade)
}

export const film: Film = {
  duration: DURATION,
  drawFrame: (ctx, seconds, orientation) => {
    const layout = LAYOUTS[orientation]
    const stage = visibility(seconds, STAGE)
    const settings = { target: stage, surround: stage * surroundAlpha(seconds), rails: visibility(seconds, RAILS) }
    draw(ctx, seconds - STAGE.from, settings, orientation)
    drawHeader(ctx, layout, SERIES, stage)
    CAPTIONS.forEach((caption) => drawCaption(ctx, layout, caption, seconds))
    drawTitleCard(ctx, layout, SERIES, visibility(seconds, TITLE))
    drawClosing(ctx, layout, { series: SERIES, message: MESSAGE, alpha: visibility(seconds, CLOSING) })
  },
}

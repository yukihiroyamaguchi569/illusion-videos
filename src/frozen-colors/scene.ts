import type { Film } from '../common/film'
import { drawBackground, drawCaption, drawClosing, drawHeader, drawTitleCard, type Caption } from '../common/text'
import { COLORS, LAYOUTS, type Orientation } from '../common/theme'
import { visibility, type Span } from '../common/timeline'
import { DOTS, hueAt, spinAngle } from './motion'

const DOT_RADIUS = 13

// Center of the ring on the screen, and the size of one drawing unit in pixels.
// Vertical: the ring spans x = 137 to 943 and y = 617 to 1423, inside the safe area.
export const FIGURES: Record<Orientation, { x: number; y: number; scale: number }> = {
  landscape: { x: 640, y: 432, scale: 1 },
  vertical: { x: 540, y: 1020, scale: 1.62 },
}

type Circle = { x: number; y: number; radius: number; color: string }

// Every hue has the same lightness, so nothing flickers. This is the strongest chroma that all hues can show.
const dotColor = (hue: number) => `lch(68% 40 ${hue})`

// `angle` is how far the ring has turned, in degrees
export function draw(
  ctx: CanvasRenderingContext2D,
  seconds: number,
  { angle, opacity }: { angle: number; opacity: number },
  orientation: Orientation = 'landscape',
): void {
  const figure = FIGURES[orientation]
  drawBackground(ctx, LAYOUTS[orientation])
  ctx.save()
  ctx.globalAlpha = opacity
  ctx.translate(figure.x, figure.y)
  ctx.scale(figure.scale, figure.scale)
  fillDot(ctx, { x: 0, y: 0, radius: 7, color: COLORS.terracotta })
  ctx.rotate((angle * Math.PI) / 180)
  for (const dot of DOTS) {
    const x = Math.cos(dot.angle) * dot.distance
    const y = Math.sin(dot.angle) * dot.distance
    fillDot(ctx, { x, y, radius: DOT_RADIUS, color: dotColor(hueAt(dot, seconds)) })
  }
  ctx.restore()
}

function fillDot(ctx: CanvasRenderingContext2D, { x, y, radius, color }: Circle): void {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

const SERIES = { number: '05', title: 'The Frozen Colors' }
const MESSAGE = '色は、変わり続けていました。'
const DURATION = 32

const STAGE: Span = { from: 3.2, to: 28.8, fade: 1.2 }
const TITLE: Span = { from: -1, to: 3.2, fade: 0.8 }
const CLOSING: Span = { from: 28.8, to: DURATION + 1, fade: 1 }
// The ring spins twice and rests in between
const SPINS: Span[] = [
  { from: 8.6, to: 16.6, fade: 1.4 },
  { from: 21.8, to: 30.2, fade: 1.4 },
]

const CAPTIONS: Caption[] = [
  {
    from: 4.2,
    to: 8.8,
    fade: 0.7,
    main: '真ん中の点を見つめてください。',
    sub: 'まわりの点は、色が次々と変わっています。',
  },
  {
    from: 9.4,
    to: 15.6,
    fade: 0.7,
    main: '輪が回ると、色が止まって見えます。',
    sub: 'または、変わり方がゆっくりに見えます。',
  },
  {
    from: 16.2,
    to: 21.8,
    fade: 0.7,
    main: '止まると、また変わって見えます。',
    sub: '実は、回っている間も同じ速さで変わっていました。',
  },
  { from: 22.4, to: 28.6, fade: 0.7, main: 'もう一度、回します。', sub: '色の変わる速さは、さっきと同じままです。' },
]

export const film: Film = {
  duration: DURATION,
  drawFrame: (ctx, seconds, orientation) => {
    const layout = LAYOUTS[orientation]
    const stage = visibility(seconds, STAGE)
    const angle = SPINS.reduce((sum, span) => sum + spinAngle(seconds, span), 0)
    draw(ctx, seconds, { angle, opacity: stage }, orientation)
    drawHeader(ctx, layout, SERIES, stage)
    CAPTIONS.forEach((caption) => drawCaption(ctx, layout, caption, seconds))
    drawTitleCard(ctx, layout, SERIES, visibility(seconds, TITLE))
    drawClosing(ctx, layout, { series: SERIES, message: MESSAGE, alpha: visibility(seconds, CLOSING) })
  },
}

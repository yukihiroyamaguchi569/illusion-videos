import type { Film } from '../common/film'
import { drawBackground, drawCaption, drawClosing, drawHeader, drawTitleCard, type Caption } from '../common/text'
import { COLORS, LAYOUTS, type Orientation } from '../common/theme'
import { visibility, type Span } from '../common/timeline'
import { FIN_HEIGHT, FIN_REACH, finReach, HOLD, LINE_LENGTH } from './motion'

// Strength of each part, from 0 to 1
export type Settings = { lines: number; fins: number; ruler: number }

// Center of the figure on the screen, and the size of one drawing unit in pixels.
// Vertical: the figure stays inside x = 60 to 950, the safe area.
export const FIGURES: Record<Orientation, { x: number; y: number; scale: number }> = {
  landscape: { x: 640, y: 440, scale: 1 },
  vertical: { x: 505, y: 960, scale: 0.82 },
}
// Height of the part of the landscape figure shown on the page, centered on the figure
export const VIEW_HEIGHT = 560

const LINE_WIDTH = 8
const LINE_GAP = 256
const LEFT = -LINE_LENGTH / 2
const RIGHT = LINE_LENGTH / 2

export function draw(
  ctx: CanvasRenderingContext2D,
  reach: number,
  { lines, fins, ruler }: Settings,
  orientation: Orientation = 'landscape',
): void {
  const { x, y, scale } = FIGURES[orientation]
  drawBackground(ctx, LAYOUTS[orientation])
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  if (fins > 0) {
    drawFins(ctx, -LINE_GAP / 2, reach, fins)
    drawFins(ctx, LINE_GAP / 2, -reach, fins)
  }
  drawRuler(ctx, ruler)
  // On top of everything, so that both lines are always drawn in full. Nothing here depends on the time.
  ctx.fillStyle = tint(lines)
  for (const lineY of [-LINE_GAP / 2, LINE_GAP / 2]) {
    ctx.fillRect(LEFT, lineY - LINE_WIDTH / 2, LINE_LENGTH, LINE_WIDTH)
  }
  ctx.restore()
}

// Solid, not translucent: lines and fins overlap, and the overlap would look darker during a fade
function tint(strength: number): string {
  return `color-mix(in srgb, ${COLORS.terracotta} ${strength * 100}%, ${COLORS.background})`
}

function drawFins(ctx: CanvasRenderingContext2D, y: number, reach: number, strength: number): void {
  ctx.strokeStyle = tint(strength)
  ctx.lineWidth = LINE_WIDTH
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  for (const [end, tip] of [
    [LEFT, LEFT - reach],
    [RIGHT, RIGHT + reach],
  ]) {
    ctx.moveTo(tip, y - FIN_HEIGHT)
    ctx.lineTo(end, y)
    ctx.lineTo(tip, y + FIN_HEIGHT)
  }
  ctx.stroke()
}

// Two upright lines through the ends of both lines
function drawRuler(ctx: CanvasRenderingContext2D, strength: number): void {
  ctx.save()
  ctx.globalAlpha = strength
  ctx.fillStyle = COLORS.text
  for (const end of [LEFT, RIGHT]) ctx.fillRect(end - 1, -LINE_GAP * 0.85, 2, LINE_GAP * 1.7)
  ctx.restore()
}

const SERIES = { number: '08', title: 'The Switching Lines' }
const MESSAGE = '入れかわったのは、見え方だけ。'
const DURATION = 38

export const STAGE: Span = { from: 3.2, to: 34.4, fade: 1.2 }
const TITLE: Span = { from: -1, to: 3.2, fade: 0.8 }
// The upper line looks longer until here. Then the two trade places every HOLD + SWITCH seconds.
const FIRST_SWITCH = 7.4
// Starts and ends while the fins rest with the upper line looking longer
const BARE: Span = { from: 13.6, to: 23.4, fade: 1.8 }
const RULER: Span = { from: 16, to: 21.4, fade: 1.2 }
// From here, where the fins rest with the upper line looking longer and would start a switch, they swing
// back and forth without a rest, then settle in the same shape
export const FINALE = 24.2
// Seconds for one round trip, upper line longer to lower line longer and back
export const FINALE_PERIOD = 2.8
export const FINALE_ROUNDS = 3
const CLOSING: Span = { from: 34.4, to: DURATION + 1, fade: 1 }

const CAPTIONS: Caption[] = [
  { from: 4.2, to: 7.6, fade: 0.6, main: 'どちらが長く見えますか？', sub: '上の線と、下の線。' },
  { from: 8.6, to: 11.9, fade: 0.5, main: '今度は、下が長く見えます。', sub: '上と下が、入れかわりました。' },
  { from: 14.8, to: 21.4, fade: 0.7, main: '2本は、ずっと同じ長さです。', sub: '端の位置も、変わっていません。' },
  { from: 22.4, to: 34.2, fade: 0.7, main: 'また、違う長さに見えます。', sub: '動いているのは、矢羽根だけです。' },
]

export const film: Film = {
  duration: DURATION,
  drawFrame: (ctx, seconds, orientation) => {
    const layout = LAYOUTS[orientation]
    const stage = visibility(seconds, STAGE)
    const fins = stage * (1 - visibility(seconds, BARE))
    const ruler = visibility(seconds, RULER)
    draw(ctx, finReachAt(seconds), { lines: stage, fins, ruler }, orientation)
    drawHeader(ctx, layout, SERIES, stage)
    CAPTIONS.forEach((caption) => drawCaption(ctx, layout, caption, seconds))
    drawTitleCard(ctx, layout, SERIES, visibility(seconds, TITLE))
    drawClosing(ctx, layout, { series: SERIES, message: MESSAGE, alpha: visibility(seconds, CLOSING) })
  },
}

function finReachAt(seconds: number): number {
  if (seconds < FINALE) return finReach(seconds - FIRST_SWITCH + HOLD)
  const finale = Math.min(seconds - FINALE, FINALE_ROUNDS * FINALE_PERIOD)
  return FIN_REACH * Math.cos((2 * Math.PI * finale) / FINALE_PERIOD)
}

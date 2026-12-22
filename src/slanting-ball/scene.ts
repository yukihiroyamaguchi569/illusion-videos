import type { Film } from '../common/film'
import { drawBackground, drawCaption, drawClosing, drawHeader, drawTitleCard } from '../common/text'
import { COLORS, LAYOUTS, type Orientation } from '../common/theme'
import { visibility, type Span } from '../common/timeline'
import { ballAt, CYCLE, FALL_HEIGHT, FALL_SECONDS, STRIPE_PERIOD, STRIPE_SPEED } from './motion'

export type Settings = {
  // Seconds for which the stripes have flowed. Separate from the time of the fall, so that they can rest.
  flow: number
  // 1 shows the straight line along the path of the ball
  line: number
  // 1 shows the figure, 0 shows only the background
  opacity: number
}

type Point = { x: number; y: number }
type Panel = [x: number, y: number, width: number, height: number]

// The panel behind the ball, the point to look at and the middle of the path, in pixels, and the size of
// one drawing unit. The illusion needs the ball far from the eyes, so the narrow screen uses its diagonal.
export const FIGURES: Record<Orientation, { panel: Panel; dot: Point; path: Point; scale: number }> = {
  landscape: { panel: [64, 196, 1152, 484], dot: { x: 190, y: 438 }, path: { x: 1040, y: 438 }, scale: 1 },
  vertical: { panel: [0, 600, 1080, 860], dot: { x: 90, y: 690 }, path: { x: 850, y: 1030 }, scale: 1.6 },
}

const LIGHT_STRIPE = [239, 227, 214]
const DARK_STRIPE = [154, 86, 61]
const SHADES = 2048

const toLight = (value: number) => ((value / 255 + 0.055) / 1.055) ** 2.4
const toValue = (light: number) => Math.round(255 * (1.055 * light ** (1 / 2.4) - 0.055))

// Mixes the physical light of the two stripes: 0 is the dark one, 1 is the light one
const mixStripes = (share: number) =>
  DARK_STRIPE.map((dark, i) => toValue(toLight(dark) * (1 - share) + toLight(LIGHT_STRIPE[i]) * share))

// The panel has the mean light of the stripes. The soft edge of the ball then gives few clues to its place.
const PANEL = `rgb(${mixStripes(0.5).join(' ')})`
// One opaque pixel (ABGR) for each step of the mix
const shades = Uint32Array.from({ length: SHADES + 1 }, (_, index) => {
  const [red, green, blue] = mixStripes(index / SHADES)
  return (255 << 24) | (blue << 16) | (green << 8) | red
})

// The window is nearly flat in the middle and fades to half at 0.83 of this distance from the center
const RADIUS = 54
// Wide enough for the window to fade out completely
const BALL_SIZE = RADIUS * 3.1
const image = document.createElement('canvas')
image.width = image.height = Math.ceil(BALL_SIZE * 2)

// Distance from the center of the ball to each column or row of pixels, and the strength of the window at each pixel
const offsets = Array.from({ length: image.width }, (_, i) => ((i + 0.5) / image.width - 0.5) * BALL_SIZE)
const softWindow = offsets.flatMap((y) => offsets.map((x) => Math.exp(-((Math.hypot(x, y) / RADIUS) ** 4))))

// Stripes flowing to the left behind a soft round window that stays in the middle of the image
function paintBall(flow: number, strength: number): void {
  const ctx = image.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is not available')
  const data = ctx.createImageData(image.width, image.height)
  const pixels = new Uint32Array(data.data.buffer)
  const wave = offsets.map((x) => strength * Math.cos(((x + flow * STRIPE_SPEED) / STRIPE_PERIOD) * Math.PI * 2))
  softWindow.forEach((opening, i) => {
    pixels[i] = shades[Math.round(((1 + opening * wave[i % image.width]) / 2) * SHADES)]
  })
  ctx.putImageData(data, 0, 0)
}

export function draw(
  ctx: CanvasRenderingContext2D,
  seconds: number,
  { flow, line, opacity }: Settings,
  orientation: Orientation = 'landscape',
): void {
  const { panel, dot, path, scale } = FIGURES[orientation]
  const ball = ballAt(seconds)
  drawBackground(ctx, LAYOUTS[orientation])
  ctx.fillStyle = PANEL
  ctx.save()
  ctx.beginPath()
  ctx.rect(...panel)
  ctx.fill()
  ctx.clip()
  ctx.translate(path.x, path.y)
  ctx.scale(scale, scale)
  paintBall(flow, ball.strength)
  ctx.drawImage(image, ball.x - BALL_SIZE / 2, ball.y - BALL_SIZE / 2, BALL_SIZE, BALL_SIZE)
  ctx.globalAlpha = line
  ctx.fillStyle = COLORS.text
  ctx.fillRect(-0.75, -FALL_HEIGHT / 2, 1.5, FALL_HEIGHT)
  ctx.restore()
  ctx.save()
  ctx.beginPath()
  ctx.arc(dot.x, dot.y, 8 * scale, 0, Math.PI * 2)
  ctx.fillStyle = COLORS.text
  ctx.fill()
  // Fade the figure by covering the panel only, so that the background around it never changes
  ctx.globalAlpha = 1 - opacity
  ctx.fillStyle = COLORS.background
  ctx.fillRect(...panel)
  ctx.restore()
}

const SERIES = { number: '06', title: 'The Slanting Ball' }
const MESSAGE = '玉は、まっすぐ落ちていました。'
const DURATION = 32

const FIRST_FALL = 4.6
// Start of each fall, counted from 0
const fall = (index: number) => FIRST_FALL + CYCLE * index

const TITLE: Span = { from: -1, to: 3.2, fade: 0.8 }
const STAGE: Span = { from: 3.2, to: 28.6, fade: 1.2 }
const CLOSING: Span = { from: 28.6, to: DURATION + 1, fade: 1 }
// The line joins for falls 2 to 4
const LINE: Span = { from: fall(2), to: fall(4) + FALL_SECONDS + 0.4, fade: 1.4 }
// The stripes rest during fall 4. They stop and start while the ball is not on the screen.
const REST_START = fall(4) - 0.2
const flowSeconds = (seconds: number) => seconds - Math.min(Math.max(0, seconds - REST_START), CYCLE)

const CAPTIONS: [from: number, to: number, main: string, sub: string][] = [
  [4, fall(2), '左の点を見つめてください。', '右の玉が、ななめに落ちて見えます。'],
  [fall(2) + 0.2, fall(4) - 0.3, '実は、まっすぐ落ちています。', '玉を見てください。横に流れるのは、中の模様だけ。'],
  [fall(4) - 0.3, fall(5) - 0.3, '模様の流れを止めました。', '落ち方は、さっきと同じです。'],
  [fall(5) - 0.3, 28.4, 'もう一度、左の点を見つめてください。', '模様が流れると、またななめに見えます。'],
]

export const film: Film = {
  duration: DURATION,
  drawFrame: (ctx, seconds, orientation) => {
    const layout = LAYOUTS[orientation]
    const stage = visibility(seconds, STAGE)
    const settings = { flow: flowSeconds(seconds), line: visibility(seconds, LINE), opacity: stage }
    draw(ctx, seconds - FIRST_FALL, settings, orientation)
    drawHeader(ctx, layout, SERIES, stage)
    CAPTIONS.forEach(([from, to, main, sub]) => drawCaption(ctx, layout, { from, to, fade: 0.7, main, sub }, seconds))
    drawTitleCard(ctx, layout, SERIES, visibility(seconds, TITLE))
    drawClosing(ctx, layout, { series: SERIES, message: MESSAGE, alpha: visibility(seconds, CLOSING) })
  },
}

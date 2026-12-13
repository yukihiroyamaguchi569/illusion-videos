import type { Film } from '../common/film'
import { drawBackground, drawCaption, drawClosing, drawHeader, drawTitleCard, type Caption } from '../common/text'
import { COLORS, LAYOUTS, type Orientation } from '../common/theme'
import { ease, visibility, type Span } from '../common/timeline'
import { pathAngle, REACH, spherePositions, type Point } from './motion'

// The first one is used in the video. Up to 12 spheres fit without touching each other.
export const COUNTS = [8, 12, 4]

export type Settings = {
  count: number
  // Opacity of the dish, each sphere and each path, from 0 to 1
  dish: number
  sphere: (index: number) => number
  path: (index: number) => number
}

export const SPHERE_RADIUS = 24
// The spheres come close to the rim at the end of their paths, but do not touch it
export const DISH_RADIUS = 250

// Center of the figure on the screen, and the size of one drawing unit in pixels.
// Vertical: the dish spans x = 135 to 945 and y = 615 to 1425, inside the safe area.
export const FIGURES: Record<Orientation, Point & { scale: number }> = {
  landscape: { x: 640, y: 432, scale: 1 },
  vertical: { x: 540, y: 1020, scale: 1.62 },
}

export function draw(
  ctx: CanvasRenderingContext2D,
  seconds: number,
  { count, dish, sphere, path }: Settings,
  orientation: Orientation = 'landscape',
): void {
  const figure = FIGURES[orientation]
  const positions = spherePositions(seconds, count)
  drawBackground(ctx, LAYOUTS[orientation])
  ctx.save()
  ctx.translate(figure.x, figure.y)
  ctx.scale(figure.scale, figure.scale)
  paint(ctx, CENTER, dish, () => drawDish(ctx))
  positions.forEach((_, index) => paint(ctx, CENTER, path(index), () => drawPath(ctx, pathAngle(index, count))))
  const shadowOf = ({ x, y }: Point) => ({ x: x - SPHERE_RADIUS * 0.4, y: y + SPHERE_RADIUS * 0.5 })
  positions.forEach((position, index) => paint(ctx, shadowOf(position), sphere(index), () => drawShadow(ctx)))
  positions.forEach((position, index) => paint(ctx, position, sphere(index), () => drawSphere(ctx)))
  ctx.restore()
}

// Opacity of one path. It stays faintly visible while its sphere is absent.
export function pathAlpha(sphere: number, faint = 1): number {
  return 0.2 * faint + 0.6 * sphere
}

const CENTER = { x: 0, y: 0 }

// Runs `shape` with its origin moved to the given point
function paint(ctx: CanvasRenderingContext2D, { x, y }: Point, alpha: number, shape: () => void): void {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  shape()
  ctx.restore()
}

// Colors by their place in the gradient, from 0 to 1
type Stops = Record<number, string>

function fillCircle(ctx: CanvasRenderingContext2D, radius: number, fill: CanvasGradient, stops: Stops): void {
  Object.entries(stops).forEach(([place, color]) => fill.addColorStop(Number(place), color))
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
}

// A shallow round dish, lit from the upper right like the spheres
function drawDish(ctx: CanvasRenderingContext2D): void {
  const shade = ctx.createLinearGradient(DISH_RADIUS * 0.6, -DISH_RADIUS * 0.8, -DISH_RADIUS * 0.6, DISH_RADIUS * 0.8)
  fillCircle(ctx, DISH_RADIUS, shade, { 0: '#D3CCC1', 1: '#E0D9CE' })
}

function drawPath(ctx: CanvasRenderingContext2D, angle: number): void {
  ctx.rotate(angle)
  ctx.strokeStyle = COLORS.gray
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(-REACH, 0)
  ctx.lineTo(REACH, 0)
  ctx.stroke()
}

function drawShadow(ctx: CanvasRenderingContext2D): void {
  const radius = SPHERE_RADIUS * 1.35
  const shade = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius)
  const stops = { 0: 'rgb(63 59 54 / 0.42)', 0.6: 'rgb(63 59 54 / 0.16)', 1: 'rgb(63 59 54 / 0)' }
  fillCircle(ctx, radius, shade, stops)
}

function drawSphere(ctx: CanvasRenderingContext2D): void {
  const light = SPHERE_RADIUS * 0.36
  const body = ctx.createRadialGradient(light, -light, 0, light * 0.5, -light * 0.5, SPHERE_RADIUS * 1.28)
  const stops = { 0: '#E9A585', 0.16: '#D98762', 0.42: COLORS.terracotta, 0.75: '#9A4F34', 1: '#6B3422' }
  fillCircle(ctx, SPHERE_RADIUS, body, stops)
}

const SERIES = { number: '03', title: 'The Straight Spheres' }
const MESSAGE = 'どの球も、まっすぐでした。'
const DURATION = 32

const STAGE: Span = { from: 3.2, to: 28.6, fade: 1.2 }
const TITLE: Span = { from: -1, to: 3.2, fade: 0.8 }
const PATHS: Span = { from: 10.2, to: 25, fade: 1.6 }
const CLOSING: Span = { from: 28.6, to: DURATION + 1, fade: 1 }
// All spheres but the first leave together, stay away for about one round trip, and return one by one
const LEAVE = { from: 11.8, fade: 1.6 }
const RETURN = { from: 19.2, step: 0.55, fade: 1 }

const CAPTIONS: Caption[] = [
  {
    from: 4.4,
    to: 10.8,
    fade: 0.7,
    main: '球の輪が、転がって見えます。',
    sub: '大きな円の内側を、ぐるりと回るように。',
  },
  { from: 12, to: 19, fade: 0.7, main: '1つだけ残すと、直線の往復です。', sub: '円を描いてはいません。' },
  {
    from: 20,
    to: 28.4,
    fade: 0.7,
    main: '球が戻ると、また転がって見えます。',
    sub: 'どの球も、自分の直線を往復しているだけです。',
  },
]

export function sphereAlpha(index: number, seconds: number): number {
  if (index === 0) return 1
  const left = ease((seconds - LEAVE.from) / LEAVE.fade)
  const returned = ease((seconds - RETURN.from - RETURN.step * (index - 1)) / RETURN.fade)
  return 1 - left + returned
}

export const film: Film = {
  duration: DURATION,
  drawFrame: (ctx, seconds, orientation) => {
    const layout = LAYOUTS[orientation]
    const stage = visibility(seconds, STAGE)
    // Fade the figure, not the whole frame: a translucent layer makes the plain background flicker by one level
    const sphere = (index: number) => stage * sphereAlpha(index, seconds)
    const path = (index: number) => visibility(seconds, PATHS) * pathAlpha(sphere(index))
    draw(ctx, seconds - STAGE.from, { count: COUNTS[0], dish: stage, sphere, path }, orientation)
    drawHeader(ctx, layout, SERIES, stage)
    CAPTIONS.forEach((caption) => drawCaption(ctx, layout, caption, seconds))
    drawTitleCard(ctx, layout, SERIES, visibility(seconds, TITLE))
    drawClosing(ctx, layout, { series: SERIES, message: MESSAGE, alpha: visibility(seconds, CLOSING) })
  },
}

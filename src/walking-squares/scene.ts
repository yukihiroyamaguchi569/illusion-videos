import type { Film } from '../common/film'
import { drawBackground, drawCaption, drawClosing, drawHeader, drawTitleCard, type Caption } from '../common/text'
import { COLORS, LAYOUTS, type Orientation } from '../common/theme'
import { visibility, type Span } from '../common/timeline'
import { BAND_WIDTH, SQUARE_LENGTH, squarePositions, STRIPE_PERIOD } from './motion'

export type Settings = {
  // 1 shows the stripes, 0 turns the band into one plain color
  stripes: number
  // 1 shows the lines that connect the two squares
  link: number
  // 1 shows the figure, 0 shows only the background
  opacity: number
}

export type Figure = {
  // Top left corner of the band on the screen, and the size of one drawing unit in pixels
  left: number
  top: number
  scale: number
  // In drawing units
  height: number
  rowOffset: number
  squareHeight: number
}

// The scale applies to stripe width, square length and speed alike, so the conditions of the illusion do
// not change. Only the heights are chosen for each screen.
// Vertical: 40px per stripe pair, and the squares stay left of x = 950 until the fade-out starts.
export const FIGURES: Record<Orientation, Figure> = {
  landscape: { left: 64, top: 240, scale: 1, height: 344, rowOffset: 84, squareHeight: 48 },
  vertical: { left: 60, top: 620, scale: 5 / 6, height: 840, rowOffset: 170, squareHeight: 84 },
}

// Each square has nearly the same luminance as one of the stripes (0.62 and 0.61, 0.14 and 0.14)
const PLAIN = '#A19B92'
const LIGHT_STRIPE = '#D3CCC1'
const LIGHT_SQUARE = '#F0C7A6'
const DARK_SQUARE = '#9A563D'

export function draw(
  ctx: CanvasRenderingContext2D,
  seconds: number,
  settings: Settings,
  orientation: Orientation = 'landscape',
): void {
  const figure = FIGURES[orientation]
  drawBackground(ctx, LAYOUTS[orientation])
  ctx.save()
  ctx.translate(figure.left, figure.top)
  ctx.scale(figure.scale, figure.scale)
  ctx.beginPath()
  ctx.rect(0, 0, BAND_WIDTH, figure.height)
  ctx.clip()
  drawStripes(ctx, figure, settings.stripes)
  ctx.translate(0, figure.height / 2)
  drawFixationDot(ctx)
  drawSquares(ctx, figure, squarePositions(seconds), settings.link)
  drawVeil(ctx, figure, 1 - settings.opacity)
  ctx.restore()
}

// Fades the figure by covering the band only. The shapes overlap, so lowering their own opacity would let
// the stripes show through, and covering the whole frame would make the brightness of the background waver.
function drawVeil(ctx: CanvasRenderingContext2D, figure: Figure, strength: number): void {
  ctx.globalAlpha = strength
  ctx.fillStyle = COLORS.background
  ctx.fillRect(0, -figure.height / 2, BAND_WIDTH, figure.height)
}

function drawStripes(ctx: CanvasRenderingContext2D, figure: Figure, strength: number): void {
  ctx.fillStyle = PLAIN
  ctx.fillRect(0, 0, BAND_WIDTH, figure.height)
  ctx.save()
  ctx.globalAlpha = strength
  for (let x = 0; x < BAND_WIDTH; x += STRIPE_PERIOD) {
    ctx.fillStyle = LIGHT_STRIPE
    ctx.fillRect(x, 0, STRIPE_PERIOD / 2, figure.height)
    ctx.fillStyle = COLORS.gray
    ctx.fillRect(x + STRIPE_PERIOD / 2, 0, STRIPE_PERIOD / 2, figure.height)
  }
  ctx.restore()
}

// Looking at a still point keeps the eyes from following the squares, which weakens the illusion
function drawFixationDot(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath()
  ctx.arc(BAND_WIDTH / 2, 0, 9, 0, Math.PI * 2)
  ctx.fillStyle = COLORS.terracotta
  ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = COLORS.background
  ctx.stroke()
}

function drawSquares(
  ctx: CanvasRenderingContext2D,
  { rowOffset, squareHeight }: Figure,
  { light, dark }: { light: number; dark: number },
  link: number,
): void {
  ctx.save()
  ctx.globalAlpha = link
  ctx.strokeStyle = COLORS.terracotta
  ctx.lineWidth = 4
  ctx.beginPath()
  for (const edge of [2, SQUARE_LENGTH - 2]) {
    ctx.moveTo(light + edge, -rowOffset)
    ctx.lineTo(dark + edge, rowOffset)
  }
  ctx.stroke()
  ctx.restore()
  ctx.fillStyle = LIGHT_SQUARE
  ctx.fillRect(light, -rowOffset - squareHeight / 2, SQUARE_LENGTH, squareHeight)
  ctx.fillStyle = DARK_SQUARE
  ctx.fillRect(dark, rowOffset - squareHeight / 2, SQUARE_LENGTH, squareHeight)
}

const SERIES = { number: '02', title: 'The Walking Squares' }
const DURATION = 30

export const MOTION_START = 3.2
export const STAGE: Span = { from: 3.2, to: 26.2, fade: 1.2 }
const TITLE: Span = { from: -1, to: 3.2, fade: 0.8 }
const PLAIN_BAND: Span = { from: 11.6, to: 19.6, fade: 2 }
const CLOSING: Span = { from: 26.2, to: DURATION + 1, fade: 1 }

const CAPTIONS: Caption[] = [
  {
    from: 4.4,
    to: 11.6,
    fade: 0.7,
    main: '真ん中の点を見つめてください。',
    sub: '2つの四角が、足のように交互に進んで見えます。',
  },
  { from: 13, to: 18, fade: 0.7, main: '実は、ずっと同じ速さです。', sub: '2つの位置は、一度もずれていません。' },
  {
    from: 19,
    to: 26,
    fade: 0.7,
    main: 'しまが戻ると、また歩きだします。',
    sub: '四角は、さっきと同じ動きのままです。',
  },
]

export const film: Film = {
  duration: DURATION,
  drawFrame: (ctx, seconds, orientation) => {
    const layout = LAYOUTS[orientation]
    const stage = visibility(seconds, STAGE)
    const stripes = 1 - visibility(seconds, PLAIN_BAND)
    draw(ctx, seconds - MOTION_START, { stripes, link: 0, opacity: stage }, orientation)
    drawHeader(ctx, layout, SERIES, stage)
    CAPTIONS.forEach((caption) => drawCaption(ctx, layout, caption, seconds))
    drawTitleCard(ctx, layout, SERIES, visibility(seconds, TITLE))
    const message = '歩いて見せたのは、しまでした。'
    drawClosing(ctx, layout, { series: SERIES, message, alpha: visibility(seconds, CLOSING) })
  },
}

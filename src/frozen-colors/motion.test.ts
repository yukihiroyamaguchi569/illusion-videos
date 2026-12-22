import { expect, test } from 'vitest'
import { FPS } from '../common/theme'
import { DOTS, hueAt, SPIN_SPEED, spinAngle } from './motion'
import { draw, film } from './scene'

// Degrees of hue per second, as the illusion is designed: one turn of the color wheel in 4 seconds
const DESIGNED_HUE_SPEED = 90

// The hues of the dots and the turn of the ring, as one drawing gives them to the canvas
function drawn(paint: (ctx: CanvasRenderingContext2D) => void): { hues: number[]; turn: number } {
  const hues: number[] = []
  let turn = 0
  const recorder: CanvasRenderingContext2D = new Proxy(Object.create(null), {
    get:
      (_, name) =>
      (...args: unknown[]) => {
        if (name === 'rotate') turn = Number(args[0])
        return recorder
      },
    set: (_, name, value) => {
      const hue = name === 'fillStyle' ? /^lch\(68% 40 (.+)\)$/.exec(String(value)) : null
      if (hue) hues.push(Number(hue[1]))
      return true
    },
  })
  paint(recorder)
  return { hues, turn }
}

// Signed difference of two angles in degrees, from -180 to 180
const turnBetween = (from: number, to: number) => ((to - from + 540) % 360) - 180

test('in every frame of the video, every color changes at the same speed, whether the ring turns or not', () => {
  const frames = Array.from({ length: film.duration * FPS }, (_, frame) =>
    drawn((ctx) => film.drawFrame(ctx, frame / FPS, 'landscape')),
  )
  const spinning = frames.slice(1).filter((frame, index) => frame.turn !== frames[index].turn)

  frames.slice(1).forEach((frame, index) => {
    expect(frame.hues).toHaveLength(DOTS.length)
    frame.hues.forEach((hue, dot) =>
      expect(turnBetween(frames[index].hues[dot], hue)).toBeCloseTo(DESIGNED_HUE_SPEED / FPS, 9),
    )
  })
  // The ring does turn for a good part of the video, and also stands still
  expect(spinning.length / FPS).toBeGreaterThan(10)
  expect(frames.length - 1 - spinning.length).toBeGreaterThan(5 * FPS)
})

test.each([0, 7.5, 12.25])(
  'on the page, the colors at %s seconds are the same however far the ring has turned',
  (seconds) => {
    const [still, ...turned] = [0, 1, 90, 359, 4000].map((angle) =>
      drawn((ctx) => draw(ctx, seconds, { angle, opacity: 1 })),
    )

    expect(still.hues).toHaveLength(DOTS.length)
    turned.forEach(({ hues, turn }) => {
      expect(turn).not.toBe(still.turn)
      expect(hues).toEqual(still.hues)
    })
  },
)

test('the ring speeds up and slows down softly, and never turns faster than its full speed', () => {
  const span = { from: 2, to: 10, fade: 1.4 }
  const angles = Array.from({ length: 12 * FPS }, (_, frame) => spinAngle(frame / FPS, span))
  const speeds = angles.slice(1).map((angle, index) => (angle - angles[index]) * FPS)
  const changes = speeds.slice(1).map((speed, index) => Math.abs(speed - speeds[index]) * FPS)

  expect(angles[span.from * FPS]).toBe(0)
  // It never turns backwards, apart from rounding
  expect(Math.min(...speeds)).toBeGreaterThan(-1e-9)
  expect(Math.max(...speeds)).toBeCloseTo(SPIN_SPEED, 9)
  // The steepest part of the soft start: 1.5 times the full speed per fade
  expect(Math.max(...changes)).toBeLessThan((1.5 * SPIN_SPEED) / span.fade + 1)
  expect(speeds.at(-1)).toBeCloseTo(0, 9)
})

test.each([0, 0.5, 13.25, 31.9])(
  'at %s seconds, every hue is on the color wheel and comes back after 4 seconds',
  (seconds) => {
    for (const dot of DOTS) {
      const hue = hueAt(dot, seconds)
      expect(hue).toBeGreaterThanOrEqual(0)
      expect(hue).toBeLessThan(360)
      expect(turnBetween(hue, hueAt(dot, seconds + 360 / DESIGNED_HUE_SPEED))).toBeCloseTo(0, 9)
    }
  },
)

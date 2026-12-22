import { expect, test } from 'vitest'
import { FPS, type Orientation } from '../common/theme'
import { finReach, HOLD, LINE_LENGTH, SWITCH } from './motion'
import { film } from './scene'

// Every canvas call made while one frame is drawn
function record(seconds: number, orientation: Orientation): unknown[][] {
  const log: unknown[][] = []
  const recorder: CanvasRenderingContext2D = new Proxy(Object.create(null), {
    get:
      (_, name) =>
      (...args: unknown[]) => {
        log.push([name, ...args])
        return recorder
      },
    set: () => true,
  })
  film.drawFrame(recorder, seconds, orientation)
  return log
}

const frames = Array.from({ length: film.duration * FPS }, (_, index) => index / FPS)

test.each(['landscape', 'vertical'] as const)(
  'the two lines keep the same length and position in every video frame (%s)',
  (orientation) => {
    const lines = frames.map((seconds) =>
      record(seconds, orientation).filter(([name, , , width]) => name === 'fillRect' && width === LINE_LENGTH),
    )
    const shown = lines.filter((calls) => calls.length > 0)

    expect(shown.length).toBeGreaterThan(film.duration * FPS * 0.7)
    shown.forEach((calls) => expect(calls).toEqual(shown[0]))
    expect(shown[0]).toHaveLength(2)
    // Same left end, upper and lower
    expect(shown[0][0][1]).toBe(shown[0][1][1])
  },
)

test('the fins rest, then the longer looking line switches from upper to lower and back', () => {
  const step = HOLD + SWITCH
  const reach = finReach(0)
  const resting = Array.from({ length: Math.floor(HOLD * FPS) }, (_, index) => finReach(index / FPS))

  expect(reach).toBeGreaterThan(0)
  resting.forEach((value) => expect(value).toBe(reach))
  expect(finReach(step)).toBeCloseTo(-reach, 9)
  expect(finReach(2 * step)).toBeCloseTo(reach, 9)
  // Halfway through a switch, the fins of both lines point straight up and down
  expect(finReach(HOLD + SWITCH / 2)).toBeCloseTo(0, 9)
})

// Rounding at a cycle boundary once flipped the fins for one frame, at 12.6 seconds and in video frame 897
test('the fins move smoothly, with no jump between two frames, also at cycle boundaries', () => {
  const reach = finReach(0)
  const values = Array.from({ length: 20 * FPS }, (_, index) => finReach(index / FPS))
  const steps = values.slice(1).map((value, index) => Math.abs(value - values[index]))

  expect(Math.max(...steps)).toBeLessThan(reach * 0.1)
  expect(finReach(12.6)).toBeCloseTo(-reach, 9)
})

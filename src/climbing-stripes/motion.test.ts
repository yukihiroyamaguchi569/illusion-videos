import { expect, test } from 'vitest'
import { FPS } from '../common/theme'
import {
  LONG_SIDE,
  markPosition,
  SHORT_SIDE,
  SPEED,
  STRIPE_INDEXES,
  STRIPE_PERIOD,
  stripeEdge,
  windowSize,
} from './motion'
import { film } from './scene'

const frames = Array.from({ length: film.duration * FPS }, (_, frame) => frame / FPS)
const end = LONG_SIDE / 2
const heights = [-end, -end / 2, 0, end / 2, end]

test('in every frame, each stripe is only shifted sideways, by the same amount at every height', () => {
  for (const seconds of frames) {
    const shift = stripeEdge(0, 0, seconds) - stripeEdge(0, 0, 0)
    for (const index of STRIPE_INDEXES) {
      heights.forEach((y) => expect(stripeEdge(index, y, seconds) - stripeEdge(index, y, 0)).toBeCloseTo(shift, 9))
    }
  }
})

test('the stripes lean by 45 degrees and keep their spacing', () => {
  heights.forEach((y) => {
    expect(stripeEdge(0, y + 10, 3) - stripeEdge(0, y, 3)).toBeCloseTo(10, 9)
    expect(stripeEdge(1, y, 3) - stripeEdge(0, y, 3)).toBeCloseTo(STRIPE_PERIOD, 9)
  })
})

test('the stripes move to the right at a steady speed between two restarts', () => {
  const seconds = (STRIPE_PERIOD * 2) / SPEED / 3
  expect(stripeEdge(0, 0, seconds * 2) - stripeEdge(0, 0, seconds)).toBeCloseTo(SPEED * seconds, 9)
})

test('the pattern starts over on a stripe of the same color, so nothing jumps', () => {
  const restart = (STRIPE_PERIOD * 2) / SPEED
  const before = stripeEdge(0, 0, restart - 1e-9)
  // Index 2 has the same color as index 0, as the colors alternate
  const after = stripeEdge(2, 0, restart)

  expect(after).toBeCloseTo(before, 5)
})

test('the marks never change their height and move with the stripes', () => {
  const rows = [-132, 0, 132]
  for (const seconds of frames) {
    rows.forEach((row) => {
      const mark = markPosition(0, row, seconds)
      expect(mark.y).toBe(row)
      expect(mark.x - stripeEdge(0, row, seconds)).toBeCloseTo(STRIPE_PERIOD * 0.75, 9)
    })
  }
})

test('the stripes always cover the whole square they are drawn in', () => {
  for (const seconds of frames) {
    for (const y of [-end, end]) {
      const edges = STRIPE_INDEXES.map((index) => stripeEdge(index, y, seconds))
      expect(Math.min(...edges)).toBeLessThanOrEqual(-end)
      expect(Math.max(...edges) + STRIPE_PERIOD).toBeGreaterThanOrEqual(end)
    }
  }
})

test('the wide window is the tall window turned', () => {
  expect(windowSize(0)).toEqual({ width: SHORT_SIDE, height: LONG_SIDE })
  expect(windowSize(1)).toEqual({ width: LONG_SIDE, height: SHORT_SIDE })
  expect(windowSize(0.5).width).toBeCloseTo(windowSize(0.5).height, 9)
})

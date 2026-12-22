import { expect, test } from 'vitest'
import { FPS } from '../common/theme'
import { LONG_SIDE, SPEED, STRIPE_PERIOD } from './motion'
import { draw, type Settings } from './scene'

type Point = { x: number; y: number }

// Collects the corners of the stripes and the centers of the marks that one frame draws
function record(seconds: number, settings: Settings): { corners: Point[]; marks: Point[] } {
  const corners: Point[] = []
  const marks: Point[] = []
  const recorder: CanvasRenderingContext2D = new Proxy(Object.create(null), {
    get:
      (_, name) =>
      (...args: number[]) => {
        if (name === 'moveTo' || name === 'lineTo') corners.push({ x: args[0], y: args[1] })
        if (name === 'arc') marks.push({ x: args[0], y: args[1] })
        return recorder
      },
    set: () => true,
  })
  draw(recorder, seconds, settings)
  return { corners, marks }
}

const tall: Settings = { wide: 0, marks: 1, opacity: 1 }
// Frames before the pattern first starts over
const cycle = Array.from({ length: Math.floor(((STRIPE_PERIOD * 2) / SPEED) * FPS) }, (_, frame) => frame / FPS)
const first = record(0, tall)

test('every drawn corner of the stripes moves only sideways, all by the same amount', () => {
  expect(first.corners.length).toBeGreaterThan(0)
  first.corners.forEach(({ y }) => expect(Math.abs(y)).toBe(LONG_SIDE / 2))
  for (const seconds of cycle) {
    const { corners } = record(seconds, tall)
    expect(corners).toHaveLength(first.corners.length)
    corners.forEach(({ x, y }, index) => {
      expect(y).toBe(first.corners[index].y)
      expect(x - first.corners[index].x).toBeCloseTo(SPEED * seconds, 9)
    })
  }
})

test('every drawn mark keeps its height and moves sideways with the stripes', () => {
  expect(new Set(first.marks.map(({ y }) => y))).toEqual(new Set([-132, 0, 132]))
  for (const seconds of cycle) {
    const { marks } = record(seconds, tall)
    expect(marks).toHaveLength(first.marks.length)
    marks.forEach(({ x, y }, index) => {
      expect(y).toBe(first.marks[index].y)
      expect(x - first.marks[index].x).toBeCloseTo(SPEED * seconds, 9)
    })
  }
})

test('the stripes are drawn the same in the tall and the wide window', () => {
  for (const seconds of [0, 1.3, 2.5]) {
    expect(record(seconds, { ...tall, wide: 1 }).corners).toEqual(record(seconds, tall).corners)
  }
})

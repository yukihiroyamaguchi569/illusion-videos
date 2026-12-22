import { expect, test } from 'vitest'
import { FPS } from '../common/theme'
import { ballAt, CYCLE, FALL_HEIGHT, FALL_SECONDS, FALL_SPEED } from './motion'

const frames = Array.from({ length: Math.ceil(CYCLE * 5 * FPS) }, (_, index) => ballAt(index / FPS))
const pairs = frames.slice(1).map((ball, index) => [frames[index], ball] as const)

test('the ball never moves sideways and falls straight down at one steady speed while it is seen', () => {
  const seen = pairs.filter(([before, after]) => before.strength > 0 && after.strength > 0)

  expect(new Set(frames.map(({ x }) => x))).toEqual(new Set([0]))
  expect(seen.length).toBeGreaterThan(frames.length / 2)
  seen.forEach(([before, after]) => expect(after.y - before.y).toBeCloseTo(FALL_SPEED / FPS, 9))
})

test('each fall runs the whole path from top to bottom', () => {
  const heights = frames.map(({ y }) => y)

  expect(Math.min(...heights)).toBeCloseTo(-FALL_HEIGHT / 2, 9)
  expect(Math.max(...heights)).toBeCloseTo(FALL_HEIGHT / 2, 9)
})

test('the ball is hidden whenever it goes back to the top, so it is never seen to jump', () => {
  const restarts = pairs.filter(([before, after]) => after.y < before.y)

  expect(restarts.length).toBeGreaterThanOrEqual(4)
  restarts.forEach(([before]) => expect(before.strength).toBe(0))
  // Exactly at the top and at the bottom of each fall
  ;[0, 1, 2].forEach((index) => {
    expect(ballAt(CYCLE * index).strength).toBeCloseTo(0, 9)
    expect(ballAt(CYCLE * index + FALL_SECONDS).strength).toBeCloseTo(0, 9)
  })
  // Canvas silently ignores an opacity outside this range
  frames.forEach(({ strength }) => {
    expect(strength).toBeGreaterThanOrEqual(0)
    expect(strength).toBeLessThanOrEqual(1)
  })
})

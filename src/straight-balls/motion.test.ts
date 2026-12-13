import { expect, test } from 'vitest'
import { FPS } from '../common/theme'
import { pathAngle, PERIOD, REACH, spherePositions } from './motion'
import { COUNTS, DISH_RADIUS, film, SPHERE_RADIUS, sphereAlpha } from './scene'

const roundTrip = (count: number) =>
  Array.from({ length: PERIOD * FPS }, (_, index) => spherePositions(index / FPS, count))

test.each(COUNTS)('with %i spheres, none leaves its own straight path during a round trip', (count) => {
  const frames = roundTrip(count)

  for (let index = 0; index < count; index += 1) {
    const angle = pathAngle(index, count)
    const path = frames.map((positions) => positions[index])
    const along = path.map(({ x, y }) => x * Math.cos(angle) + y * Math.sin(angle))
    path.forEach(({ x, y }) => expect(y * Math.cos(angle) - x * Math.sin(angle)).toBeCloseTo(0, 9))
    // It does travel the path from end to end
    expect(Math.max(...along)).toBeCloseTo(REACH, 0)
    expect(Math.min(...along)).toBeCloseTo(-REACH, 0)
  }
})

test('a sphere reaches the far end after half a period and returns after a full one', () => {
  const x = [0, PERIOD / 4, PERIOD / 2, PERIOD].map((seconds) => spherePositions(seconds, 8)[0].x)

  expect(x[0]).toBe(REACH)
  expect(x[1]).toBeCloseTo(0, 9)
  expect(x[2]).toBeCloseTo(-REACH, 9)
  expect(x[3]).toBeCloseTo(REACH, 9)
})

test.each(COUNTS)('%i spheres always form one ring, inside the dish and without touching', (count) => {
  for (const positions of roundTrip(count)) {
    const center = {
      x: positions.reduce((sum, { x }) => sum + x, 0) / count,
      y: positions.reduce((sum, { y }) => sum + y, 0) / count,
    }
    positions.forEach(({ x, y }, index) => {
      const next = positions[(index + 1) % count]
      expect(Math.hypot(x - center.x, y - center.y)).toBeCloseTo(REACH / 2, 9)
      expect(Math.hypot(x - next.x, y - next.y)).toBeGreaterThan(SPHERE_RADIUS * 2)
      expect(Math.hypot(x, y) + SPHERE_RADIUS).toBeLessThan(DISH_RADIUS)
    })
  }
})

test('in the video, one sphere stays alone for most of a round trip, then all come back', () => {
  const indexes = Array.from({ length: COUNTS[0] }, (_, index) => index)
  const frames = Array.from({ length: film.duration * FPS }, (_, frame) =>
    indexes.map((index) => sphereAlpha(index, frame / FPS)),
  )
  const alone = frames.filter(([first, ...others]) => first === 1 && others.every((alpha) => alpha === 0))

  expect(alone.length / FPS).toBeGreaterThan(PERIOD * 0.9)
  expect(frames[0]).toEqual(indexes.map(() => 1))
  expect(frames.at(-1)).toEqual(indexes.map(() => 1))
  // Canvas silently ignores an opacity outside this range
  expect(Math.min(...frames.flat())).toBeGreaterThanOrEqual(0)
  expect(Math.max(...frames.flat())).toBeLessThanOrEqual(1)
})

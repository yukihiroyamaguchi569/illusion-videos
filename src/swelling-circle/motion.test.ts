import { expect, test } from 'vitest'
import { FPS } from '../common/theme'
import { PERIOD, surroundCircles, TARGET_RADIUS, targetCircle, TRAVEL_ANGLE } from './motion'
import { film } from './scene'

const frames = Array.from({ length: film.duration * FPS }, (_, index) => index / FPS)

test('the center circle keeps the same size in every video frame, while the surrounding circles change', () => {
  const targetRadii = new Set(frames.map((seconds) => targetCircle(seconds).radius))
  const surroundRadii = frames.map((seconds) => surroundCircles(seconds)[0].radius)

  expect(targetRadii).toEqual(new Set([TARGET_RADIUS]))
  expect(Math.max(...surroundRadii) - Math.min(...surroundRadii)).toBeGreaterThan(TARGET_RADIUS)
  expect(Math.min(...surroundRadii)).toBeLessThan(TARGET_RADIUS)
  expect(Math.max(...surroundRadii)).toBeGreaterThan(TARGET_RADIUS)
})

test('the center circle only moves along one straight line, so it always touches the two rails', () => {
  frames.forEach((seconds) => {
    const { x, y } = targetCircle(seconds)
    expect(y * Math.cos(TRAVEL_ANGLE) - x * Math.sin(TRAVEL_ANGLE)).toBeCloseTo(0, 9)
  })
})

test('the surrounding circles all share one size and stay evenly spaced around the center circle', () => {
  frames.forEach((seconds) => {
    const center = targetCircle(seconds)
    const circles = surroundCircles(seconds)
    const distances = circles.map(({ x, y }) => Math.hypot(x - center.x, y - center.y))
    circles.forEach(({ radius }) => expect(radius).toBe(circles[0].radius))
    distances.forEach((distance) => expect(distance).toBeCloseTo(distances[0], 9))
    circles.forEach(({ x, y }, index) => {
      const next = circles[(index + 1) % circles.length]
      expect(Math.hypot(x - next.x, y - next.y)).toBeCloseTo(distances[0], 9)
    })
  })
})

test('one surrounding circle stays still while the whole figure moves', () => {
  frames.forEach((seconds) => {
    const [still] = surroundCircles(seconds)
    expect(still.x).toBeCloseTo(0, 9)
    expect(still.y).toBeCloseTo(0, 9)
  })
})

test('the figure returns to where it started after one period', () => {
  expect(targetCircle(PERIOD).x).toBeCloseTo(targetCircle(0).x, 9)
  expect(surroundCircles(PERIOD)[3].radius).toBeCloseTo(surroundCircles(0)[3].radius, 9)
})

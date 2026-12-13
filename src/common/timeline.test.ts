import { expect, test } from 'vitest'
import { ease, visibility } from './timeline'

test('ease stays between 0 and 1 outside the fade', () => {
  expect([-1, 0, 0.5, 1, 2].map(ease)).toEqual([0, 0, 0.5, 1, 1])
})

test('visibility fades in after `from` and has faded out by `to`', () => {
  const span = { from: 2, to: 10, fade: 1 }
  const at = (seconds: number) => visibility(seconds, span)

  expect([0, 2, 10, 12].map(at)).toEqual([0, 0, 0, 0])
  expect([3, 6, 9].map(at)).toEqual([1, 1, 1])
  expect(at(2.5)).toBeCloseTo(0.5)
  expect(at(9.5)).toBeCloseTo(0.5)
})

test('visibility does not jump when the span is shorter than two fades', () => {
  const values = Array.from({ length: 101 }, (_, index) => visibility(index / 100, { from: 0, to: 1, fade: 1 }))
  const steps = values.slice(1).map((value, index) => Math.abs(value - values[index]))

  expect(Math.max(...values)).toBeCloseTo(0.5)
  expect(Math.max(...steps)).toBeLessThan(0.02)
})

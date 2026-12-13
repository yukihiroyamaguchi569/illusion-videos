import { expect, test } from 'vitest'
import { FPS } from '../common/theme'
import { BAND_WIDTH, SPEED, SQUARE_LENGTH, squarePositions } from './motion'
import { film, MOTION_START, STAGE } from './scene'

test('the two squares keep the same distance and the same speed in every video frame', () => {
  const frames = Array.from({ length: film.duration * FPS }, (_, index) => index / FPS)
  const visible = frames.filter((seconds) => seconds >= STAGE.from && seconds <= STAGE.to)
  const positions = visible.map((seconds) => squarePositions(seconds - MOTION_START))

  expect(positions.length).toBeGreaterThan(0)
  expect(new Set(positions.map(({ light, dark }) => light - dark))).toEqual(new Set([0]))
  positions.slice(1).forEach(({ light, dark }, index) => {
    expect(light - positions[index].light).toBeCloseTo(SPEED / FPS, 6)
    expect(dark - positions[index].dark).toBeCloseTo(SPEED / FPS, 6)
  })
})

test('past the right end, both squares come back from the left together', () => {
  const beforeEnd = (BAND_WIDTH - squarePositions(0).light) / SPEED - 0.01
  const before = squarePositions(beforeEnd)
  const after = squarePositions(beforeEnd + 0.02)

  expect(before.light).toBeCloseTo(BAND_WIDTH, 0)
  expect(after.light).toBeCloseTo(-SQUARE_LENGTH, 0)
  expect(after.dark).toBe(after.light)
})

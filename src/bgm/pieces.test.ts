import { expect, test } from 'vitest'
import { film as straightBallsFilm } from '../straight-balls/scene'
import { film as vanishingDotsFilm, STARE } from '../vanishing-dots/scene'
import { SPEED, squarePositions, STRIPE_PERIOD } from '../walking-squares/motion'
import { film as walkingSquaresFilm, MOTION_START } from '../walking-squares/scene'
import { piece as climbingStripes } from './climbing-stripes'
import { piece as frozenColors } from './frozen-colors'
import { piece as slantingBall } from './slanting-ball'
import { piece as straightBalls } from './straight-balls'
import { piece as stretchingLine } from './stretching-line'
import { piece as swellingCircle } from './swelling-circle'
import { render, SAMPLE_RATE, type Stereo, toPcm } from './synth'
import { piece as vanishingDots } from './vanishing-dots'
import { piece as walkingSquares } from './walking-squares'

// Rendering takes a second or two, so each piece is rendered only once, before the tests and their time limit
const vanishingDotsSound = render(vanishingDots)

function level([left, right]: Stereo, from: number, to: number): number {
  let sum = 0
  for (let i = from * SAMPLE_RATE; i < to * SAMPLE_RATE; i += 1) sum += left[i] ** 2 + right[i] ** 2
  return Math.sqrt(sum / ((to - from) * SAMPLE_RATE * 2))
}

test.each([
  { name: 'walking-squares', stereo: render(walkingSquares), film: walkingSquaresFilm },
  { name: 'straight-balls', stereo: render(straightBalls), film: straightBallsFilm },
  { name: 'vanishing-dots', stereo: vanishingDotsSound, film: vanishingDotsFilm },
  // The lengths of these films, until their scenes are in this branch
  { name: 'frozen-colors', stereo: render(frozenColors), film: { duration: 32 } },
  { name: 'slanting-ball', stereo: render(slantingBall), film: { duration: 32 } },
  { name: 'swelling-circle', stereo: render(swellingCircle), film: { duration: 30 } },
  { name: 'stretching-line', stereo: render(stretchingLine), film: { duration: 32 } },
  { name: 'climbing-stripes', stereo: render(climbingStripes), film: { duration: 32 } },
])('$name: the music is as long as the film, does not clip, and starts and ends in silence', ({ stereo, film }) => {
  // As loud as the finished videos: an average of -20 dB
  const samples = toPcm(stereo, 0.1 / level(stereo, 0, film.duration))
  const edge = SAMPLE_RATE * 2 * 0.05

  expect(samples).toHaveLength(film.duration * SAMPLE_RATE * 2)
  expect(samples.subarray(0, edge).every((value) => value === 0)).toBe(true)
  expect(samples.subarray(-edge).every((value) => value === 0)).toBe(true)
})

test('walking squares: while they walk, a note sounds at every step of the squares', () => {
  const half = STRIPE_PERIOD / 2
  const position = (time: number) => squarePositions(time - MOTION_START).light / half
  const onEdge = (time: number) => Math.abs(position(time) - Math.round(position(time))) < 1e-6
  // The stripes start to fade at 11.6 s
  const times = new Set(
    walkingSquares.notes.map(({ time }) => time).filter((time) => time > MOTION_START && time < 11.6),
  )
  const steps = [...times].filter(onEdge).sort((a, b) => a - b)

  expect(steps).toHaveLength(Math.floor(position(11.6)))
  steps.slice(1).forEach((time, index) => expect(time - steps[index]).toBeCloseTo(half / SPEED, 6))
})

test('vanishing dots: no note starts while the viewer stares, and the sound stays level', () => {
  const starts = vanishingDots.notes.map(({ time }) => time)
  const seconds = Array.from(
    { length: Math.floor(STARE.to) - Math.ceil(STARE.from) },
    (_, i) => Math.ceil(STARE.from) + i,
  )
  const levels = seconds.map((second) => level(vanishingDotsSound, second, second + 1))

  expect(starts.filter((time) => time >= STARE.from && time <= STARE.to)).toEqual([])
  expect(Math.min(...levels)).toBeGreaterThan(0)
  // About 1 dB, including the last bells that still fade out
  expect(Math.max(...levels) / Math.min(...levels)).toBeLessThan(1.12)
})

import { expect, test } from 'vitest'
import { FPS, LAYOUTS, type Orientation } from '../common/theme'
import { FIN_REACH, finReach, HOLD, LINE_LENGTH, SWITCH } from './motion'
import { FIGURES, film, FINALE, FINALE_PERIOD, FINALE_ROUNDS, STAGE, VIEW_HEIGHT } from './scene'

type Call = [string, ...number[]]

// The canvas calls of the figure itself in one frame: from its translate to the restore that ends it
function recordFigure(seconds: number, orientation: Orientation): Call[] {
  const log: Call[] = []
  const recorder: CanvasRenderingContext2D = new Proxy(Object.create(null), {
    get:
      (_, name) =>
      (...args: number[]) => {
        log.push([String(name), ...args])
        return recorder
      },
    set: () => true,
  })
  film.drawFrame(recorder, seconds, orientation)
  const start = log.findIndex(([name]) => name === 'translate')
  // The ruler saves and restores inside the figure, so the figure ends at the second restore
  const end = log.map(([name], index) => (name === 'restore' && index > start ? index : -1)).filter((i) => i >= 0)[1]
  return log.slice(start, end + 1)
}

const frames = Array.from({ length: film.duration * FPS }, (_, index) => index / FPS)

test.each(['landscape', 'vertical'] as const)(
  'the two lines and the ruler keep the same length and position in every video frame (%s)',
  (orientation) => {
    const fixed = frames.map((seconds) =>
      recordFigure(seconds, orientation).filter(([name]) => ['translate', 'scale', 'fillRect'].includes(name)),
    )
    const lines = fixed[0].filter(([name, , , width]) => name === 'fillRect' && width === LINE_LENGTH)

    fixed.forEach((calls) => expect(calls).toEqual(fixed[0]))
    expect(lines).toHaveLength(2)
    // Same left end, upper and lower
    expect(lines[0][1]).toBe(lines[1][1])
    expect(lines[0][2]).not.toBe(lines[1][2])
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
test('the drawn fins never jump between two video frames, also at cycle boundaries', () => {
  const reach = finReach(0)
  const tips = frames.map((seconds) => recordFigure(seconds, 'landscape').find(([name]) => name === 'moveTo')?.[1])
  const steps = tips.slice(1).flatMap((tip, index) => {
    const previous = tips[index]
    return tip === undefined || previous === undefined ? [] : [Math.abs(tip - previous)]
  })

  expect(steps.length).toBeGreaterThan(film.duration * FPS * 0.5)
  expect(Math.max(...steps)).toBeLessThan(reach * 0.1)
  expect(finReach(12.6)).toBeCloseTo(-reach, 9)
})

test('the playback page shows only the part of the figure that has a background', () => {
  const top = FIGURES.landscape.y - VIEW_HEIGHT / 2

  expect(top).toBeGreaterThanOrEqual(0)
  expect(top + VIEW_HEIGHT).toBeLessThanOrEqual(LAYOUTS.landscape.height)
})

// How far the drawn fins of the upper line reach outward, read from the tip of its left fin
const drawnReach = (seconds: number) => {
  const tip = recordFigure(seconds, 'landscape').find(([name]) => name === 'moveTo')?.[1]
  if (tip === undefined) throw new Error(`No fins at ${seconds} seconds`)
  return -LINE_LENGTH / 2 - tip
}

const finaleEnd = FINALE + FINALE_ROUNDS * FINALE_PERIOD
const finale = frames.filter((seconds) => seconds >= FINALE && seconds <= finaleEnd).map(drawnReach)

test('in the last scene, the longer looking line switches back and forth three times', () => {
  const lowerLonger = finale.filter((reach, index) => {
    const [before, after] = [finale[index - 1], finale[index + 1]]
    return reach < 0 && before !== undefined && after !== undefined && reach <= before && reach < after
  })
  const crossings = finale.slice(1).filter((reach, index) => Math.sign(reach) !== Math.sign(finale[index]))

  expect(FINALE_ROUNDS).toBe(3)
  expect(lowerLonger).toHaveLength(FINALE_ROUNDS)
  lowerLonger.forEach((reach) => expect(reach).toBeCloseTo(-FIN_REACH, 0))
  expect(crossings).toHaveLength(2 * FINALE_ROUNDS)
})

test('in the last scene, the fins never rest until they settle', () => {
  const window = Math.round(0.4 * FPS)
  const moves = finale.slice(window).map((_, index) => {
    const part = finale.slice(index, index + window + 1)
    return Math.max(...part) - Math.min(...part)
  })

  expect(FINALE_PERIOD).toBeGreaterThanOrEqual(2.4)
  expect(Math.min(...moves)).toBeGreaterThan(10)
})

test('the fins settle with the upper line looking longer and stay so until the figure is gone', () => {
  const settled = frames.filter((seconds) => seconds >= finaleEnd && seconds < STAGE.to).map(drawnReach)

  expect(drawnReach(FINALE)).toBeCloseTo(FIN_REACH, 6)
  expect(settled.length).toBeGreaterThan(FPS)
  settled.forEach((reach) => expect(reach).toBeCloseTo(FIN_REACH, 6))
})

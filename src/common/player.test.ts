import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createPlayer } from './player'

let pending: FrameRequestCallback | undefined
let now = 0

// Runs one animation frame after `milliseconds`
function advance(milliseconds: number): void {
  now += milliseconds
  const callback = pending
  pending = undefined
  callback?.(now)
}

function setup() {
  const onFrame = vi.fn<(seconds: number, elapsed: number) => void>()
  const onPlayingChange = vi.fn<(playing: boolean) => void>()
  const player = createPlayer({ onFrame, onPlayingChange })
  const position = () => onFrame.mock.lastCall?.[0]
  return { player, onFrame, onPlayingChange, position }
}

beforeEach(() => {
  now = 1000
  vi.stubGlobal('performance', { now: () => now })
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending = callback
    return 1
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('does not start by itself, but keeps drawing so that fades can run', () => {
  const { onFrame, onPlayingChange } = setup()
  advance(50)
  advance(50)

  expect(onFrame.mock.calls).toEqual([
    [0, 0.05],
    [0, 0.05],
  ])
  expect(onPlayingChange).not.toHaveBeenCalled()
})

test('stops at the current position and resumes from it', () => {
  const { player, onPlayingChange, position } = setup()
  player.toggle()
  advance(50)
  player.toggle()
  advance(50)
  expect(position()).toBeCloseTo(0.05)

  player.toggle()
  advance(50)
  expect(position()).toBeCloseTo(0.1)
  expect(onPlayingChange.mock.calls).toEqual([[true], [false], [true]])
})

test('keeps the position when the rate changes', () => {
  const { player, position } = setup()
  player.toggle()
  advance(100)
  player.setRate(0.5)
  advance(100)

  expect(position()).toBeCloseTo(0.15)
})

test('does not jump after a long pause between frames or a clock that goes back', () => {
  const { player, position } = setup()
  player.toggle()
  advance(60_000)
  expect(position()).toBeCloseTo(0.1)

  advance(-10)
  expect(position()).toBeCloseTo(0.1)
})

test('reset goes back to the start and stops', () => {
  const { player, onPlayingChange, position } = setup()
  player.toggle()
  advance(100)
  player.reset()
  advance(100)

  expect(position()).toBe(0)
  expect(onPlayingChange).toHaveBeenLastCalledWith(false)
})

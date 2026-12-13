import { expect, test } from 'vitest'
import { type Piece, playLine, withSound } from './score'
import { frequency, render, SAMPLE_RATE, toPcm } from './synth'

const piece: Piece = {
  duration: 2,
  notes: [
    ...withSound({ instrument: 'kalimba', length: 4 }, [['A4', 0.2, 0.5]]),
    // Still sounding at the end of the piece
    ...withSound({ instrument: 'bell', length: 4 }, [['E5', 1.5, 0.5]]),
  ],
}

test('the same notes give the same samples', () => {
  expect(toPcm(render(piece), 0.5)).toEqual(toPcm(render(piece), 0.5))
})

test('the music starts and ends in silence, also when a note is cut off', () => {
  const samples = toPcm(render(piece), 0.5)
  const edge = SAMPLE_RATE * 2 * 0.05

  expect(samples).toHaveLength(SAMPLE_RATE * 2 * piece.duration)
  expect(samples.some((value) => value !== 0)).toBe(true)
  expect(samples.subarray(0, edge).every((value) => value === 0)).toBe(true)
  expect(samples.subarray(-edge).every((value) => value === 0)).toBe(true)
})

test('samples are interleaved, and too loud ones stop the export instead of clipping', () => {
  const stereo: [Float64Array, Float64Array] = [new Float64Array([1, 0]), new Float64Array([-1, 0.5])]

  expect([...toPcm(stereo, 1)]).toEqual([32767, -32767, 0, 16384])
  expect(() => toPcm(stereo, 1.01)).toThrow('too loud')
})

test('pitch names turn into frequencies', () => {
  expect(frequency('A4')).toBe(440)
  expect(frequency('C4')).toBeCloseTo(261.63, 2)
  expect(frequency('Bb3')).toBe(frequency('A#3'))
  expect(() => frequency('H4')).toThrow('Unknown pitch: H4')
})

test('a rest takes up its step but gives no note', () => {
  expect(playLine('C4 . E4', (step) => ({ time: step, gain: 1 }))).toEqual([
    ['C4', 0, 1],
    ['E4', 2, 1],
  ])
})

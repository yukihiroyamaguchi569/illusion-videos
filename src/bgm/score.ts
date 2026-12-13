import type { InstrumentName } from './synth.ts'

// `time` and `length` are in seconds, `pan` goes from -1 (left) to 1 (right)
export type Note = {
  instrument: InstrumentName
  pitch: string
  time: number
  length: number
  gain: number
  pan: number
}

export type Piece = { duration: number; notes: Note[] }

export type Played = [pitch: string, time: number, gain: number]

// A line of pitches, one per step. '.' is a rest.
export function playLine(line: string, play: (step: number) => { time: number; gain: number }): Played[] {
  return line.split(' ').flatMap((pitch, step): Played[] => {
    if (pitch === '.') return []
    const { time, gain } = play(step)
    return [[pitch, time, gain]]
  })
}

type Sound = { instrument: InstrumentName; length: number; pan?: (time: number) => number }

export const withSound = ({ instrument, length, pan = () => 0 }: Sound, played: Played[]): Note[] =>
  played.map(([pitch, time, gain]) => ({ instrument, pitch, time, length, gain, pan: pan(time) }))

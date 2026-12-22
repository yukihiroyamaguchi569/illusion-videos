import { type Piece, type Played, playLine, withSound } from './score.ts'

// The stripes move right by one colored and one light stripe every 72 / 54 s. Four notes to that time.
const STRIPE_SECONDS = 72 / 54
const STEP = STRIPE_SECONDS / 4

// Three octaves of A flat pentatonic. The highest and lowest notes are the quietest, so the ladder can
// start again at the bottom unnoticed: it seems to climb for ever, like the stripes in the tall window.
const LADDER = ['Ab3', 'Bb3', 'C4', 'Eb4', 'F4', 'Ab4', 'Bb4', 'C5', 'Eb5', 'F5', 'Ab5', 'Bb5', 'C6', 'Eb6', 'F6']

const climb = (from: number, to: number, gain: number): Played[] =>
  Array.from({ length: Math.round((to - from) / STEP) }, (_, step) => {
    const place = step % LADDER.length
    return [LADDER[place], from + step * STEP, gain * Math.sin((Math.PI * (place + 0.5)) / LADDER.length) ** 2]
  })

// In the wide window the stripes seem to flow sideways: the same two notes, without climbing
const sideways = (from: number, to: number, gain: number) =>
  Array.from({ length: Math.round((to - from) / STRIPE_SECONDS) }, (_, index) =>
    playLine('C5 . Eb5 .', (step) => ({ time: from + index * STRIPE_SECONDS + step * STEP, gain })),
  ).flat()

// The stripes really move to the right all the time, and so do the notes
const rightward = (time: number) => (((time / STRIPE_SECONDS) % 1) - 0.5) * 0.8

// A flat pentatonic, quick and light. The window turns wide from 16.8 s and tall again by 25.6 s.
export const piece: Piece = {
  duration: 32,
  notes: [
    ...withSound({ instrument: 'tine', length: 2.5, pan: rightward }, [
      ...climb(1.2, 3.2, 0.35),
      ...climb(3.2, 10.2, 0.6),
      // Marks show that the stripes only move sideways
      ...climb(10.2, 18.2, 0.45),
      ...sideways(18.2, 23.5, 0.4),
      ...climb(23.5, 29, 0.6),
    ]),
    ...withSound({ instrument: 'thumb', length: 4 }, [
      ...Array.from({ length: 10 }, (_, index): Played => ['Ab3', 3.2 + index * STRIPE_SECONDS * 2, 0.4]),
      // The closing words come at 29 s
      ...playLine('Ab3 Eb4 Bb4 C5', (note) => ({ time: 29.1 + note * 0.08, gain: 0.5 })),
    ]),
    ...withSound({ instrument: 'tine', length: 3 }, [['F5', 29.4, 0.3]]),
  ],
}

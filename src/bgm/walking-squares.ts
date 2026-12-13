import { SPEED, STRIPE_PERIOD } from '../walking-squares/motion.ts'
import { type Piece, playLine, withSound } from './score.ts'

// The two squares seem to step in turn, each time their edges cross into the next stripe.
// The motion starts at 3.2 s in the middle of a stripe, so the first step comes half a step later.
const STEP = STRIPE_PERIOD / 2 / SPEED
const FIRST_STEP = 3.2 + STEP / 2

// Four steps. Between two steps there is room for one late, light note: a skipping walk.
const bar = (index: number, gain: number, line: string) =>
  playLine(line, (half) => ({
    time: FIRST_STEP + (index * 4 + Math.floor(half / 2) + (half % 2 === 0 ? 0 : 2 / 3)) * STEP,
    gain: gain * (half % 2 === 0 ? 1 : 0.65),
  }))

// Left foot, right foot
const footPan = (time: number) => (Math.floor((time - FIRST_STEP) / STEP + 0.01) % 2 === 0 ? -0.35 : 0.35)

const CLOSING = FIRST_STEP + 42 * STEP

// B flat with a raised fourth and a lowered seventh: playful, and the bars on A flat float in whole tones
export const piece: Piece = {
  duration: 30,
  notes: [
    ...withSound({ instrument: 'marimba', length: 2, pan: footPan }, [
      // Feet
      ...bar(-1, 0.6, 'Bb3 . F4 . Bb3 . F4 .'),
      ...[0, 7].flatMap((first) => [
        ...bar(first, 0.8, 'Bb3 . F4 . Bb3 . D4 .'),
        ...bar(first + 1, 0.8, 'C4 . G4 . C4 . E4 .'),
        ...bar(first + 2, 0.8, 'Ab3 . E4 . Ab3 . C4 .'),
      ]),
      ...bar(3, 0.7, 'Bb3 . F4 . D4 . F4 .'),
      ...bar(10, 0.7, 'Bb3 . F4 . . . . .'),
      // Tune
      ...bar(0, 0.7, '. . D5 F5 . G5 . E5'),
      ...bar(1, 0.7, 'E5 . . G5 . E5 D5 .'),
      ...bar(2, 0.7, 'C5 . E5 . . Ab5 . C5'),
      ...bar(3, 0.6, 'F5 . D5 . . C5 . .'),
      // Without stripes nothing steps: the same even note again and again
      ...[4, 5, 6].flatMap((index) => bar(index, 0.5, 'D5 . . . D5 . . .')),
      ...bar(4, 0.4, 'Bb3 . . . . . . .'),
      ...bar(5, 0.4, 'C4 . . . . . . .'),
      ...bar(6, 0.4, 'Ab3 . . . . . . .'),
      ...bar(7, 0.7, '. . D5 F5 . G5 . Bb5'),
      ...bar(8, 0.7, 'G5 . E5 . . C5 D5 E5'),
      ...bar(9, 0.7, 'Ab5 . E5 . . C5 . D5'),
      ...bar(10, 0.6, 'F5 . D5 C5 . . . .'),
      // Closing chord, then a few last steps that walk away
      ...playLine('Bb3 F4 C5 D5', (note) => ({ time: CLOSING + note * 0.05, gain: 0.5 })),
      ...bar(11, 0.5, 'F5 . D5 . Bb4 . E5 .'),
    ]),
  ],
}

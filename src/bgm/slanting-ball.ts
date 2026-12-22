import { type Piece, playLine, withSound } from './score.ts'

// The ball falls for 377 / 130 = 2.9 s, rests 0.5 s and falls again, the first time at 4.6 s
const CYCLE = 377 / 130 + 0.5
const FIRST_FALL = 4.6
// Falls are counted from 0, as in the film
const fallTime = (index: number) => FIRST_FALL + index * CYCLE

// Eight notes to a fall. The ball seems to slide sideways as it falls, and so does the sound:
// from the right toward the middle. In fall 4 (18.2 s) the stripes rest
// and it falls straight, at one place.
const fall = (index: number, gain: number, line: string) =>
  withSound(
    { instrument: 'mbira', length: 3, pan: (time) => (index === 4 ? 0.3 : 0.5 - 0.15 * (time - fallTime(index))) },
    playLine(line, (step) => ({
      time: fallTime(index) + (step * CYCLE) / 8,
      gain: gain * (step % 2 === 0 ? 1 : 0.75),
    })),
  )

const G = 'D5 A4 B4 G4 A4 E4 . .'
const F = 'C5 A4 C5 F4 A4 D4 . .'
const C = 'E5 C5 D5 A4 C5 G4 . .'
// One step down at a time, without the zigzag
const STRAIGHT = 'D5 B4 A4 G4 E4 D4 . .'

// G with a lowered seventh (F): a step-by-step fall that leans to one side
export const piece: Piece = {
  duration: 32,
  notes: [
    ...withSound({ instrument: 'mbira', length: 3, pan: () => 0.3 }, [
      ...playLine('D5 . B4 . G4', (step) => ({ time: 1.2 + (step * CYCLE) / 8, gain: 0.4 })),
      // The closing words come at 28.6 s
      ...playLine('G3 D4 A4 B4 D5', (note) => ({ time: 28.7 + note * 0.07, gain: 0.5 })),
    ]),
    ...fall(0, 0.7, G),
    ...fall(1, 0.7, F),
    ...fall(2, 0.6, C),
    ...fall(3, 0.6, G),
    ...fall(4, 0.55, STRAIGHT),
    ...fall(5, 0.7, G),
    ...fall(6, 0.7, F),
    ...withSound(
      { instrument: 'thumb', length: 3 },
      ['G3', 'F3', 'E3', 'G3', 'G3', 'G3', 'F3'].map((pitch, index): [string, number, number] => [
        pitch,
        fallTime(index),
        0.45,
      ]),
    ),
  ],
}

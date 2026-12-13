import { type Piece, type Played, playLine, withSound } from './score.ts'

// The ring of spheres appears at 3.2 s and turns once in 6 s, so one bar is half a turn.
// Eight spheres reach the rim one after another in that time: one eighth note each.
const BAR = 3
const EIGHTH = BAR / 8
const FIRST_BAR = 3.2 - BAR

const barTime = (bar: number) => FIRST_BAR + bar * BAR

// The sound moves from side to side together with the ring
const ringPan = (time: number) => 0.55 * Math.cos(((time - 3.2) / 6) * Math.PI * 2)

// Accents on 1, 4 and 7 make the line skip
const bar = (index: number, gain: number, line: string) =>
  playLine(line, (step) => ({ time: barTime(index) + step * EIGHTH, gain: gain * (step % 3 === 0 ? 1 : 0.68) }))

// Seven spheres return 0.55 s apart. Three sixteenths are 0.5625 s, so the notes stay on the grid.
const FIRST_RETURN = barTime(6) + 3.5 * EIGHTH
const returning = (line: string) =>
  playLine(line, (step) => ({ time: FIRST_RETURN + step * 1.5 * EIGHTH, gain: 0.5 + step * 0.04 }))

const kalimba = { instrument: 'kalimba', length: 4, pan: ringPan } as const

// F lydian (the B above F is the odd color). One sphere alone floats over D flat, then D, G and back to F.
export const piece: Piece = {
  duration: 32,
  notes: [
    ...withSound(kalimba, [
      ...bar(0, 0.7, '. C5 . G5 . C5 E5 .'),
      ...bar(1, 0.75, 'F4 . A4 E5 . B4 G5 .'),
      ...bar(2, 0.75, 'G4 . B4 D5 . G5 D5 .'),
      ...bar(3, 0.7, 'A4 . C5 G5 . E5 . C5'),
      // The lone sphere: one note at each end of its path, a soft one when it crosses the center
      ...bar(4, 0.6, 'C5 . . . F4 . . .'),
      ...bar(5, 0.6, 'G5 . . . F4 . . .'),
      ...bar(6, 0.6, 'C5 . . . . . . .'),
      ...returning('A4 C5 D5 E5 G5 A5 B5'),
      ...bar(8, 0.8, 'F4 C5 A4 E5 G5 B4 E5 G5'),
      ...bar(9, 0.65, 'G4 D5 B4 G5 . . . .'),
    ]),
    // Soft second voice where all spheres roll
    ...withSound(kalimba, [
      ...bar(2, 0.35, '. . . G4 . . B4 .'),
      ...bar(8, 0.4, 'A4 . . A4 . . G4 .'),
      ...bar(9, 0.35, 'B4 . . B4 . . . .'),
      // Closing chord, rolled upward as the closing words appear, and one last high note
      ...playLine('C4 G4 A4 E5', (step) => ({ time: 28.7 + step * 0.07, gain: 0.6 })),
      ['B5', 29.825, 0.28],
    ]),
    ...withSound({ instrument: 'bass', length: 5 }, [
      ...[0.6, 0.5, 0.55, 0.45, 0.3].map((gain, i): Played => [
        ['F3', 'G3', 'F3', 'C#3', 'G#3'][i],
        barTime(i + 1),
        gain,
      ]),
      ['D3', FIRST_RETURN, 0.45],
      ['G3', barTime(6) + 9.5 * EIGHTH, 0.45],
      ['F3', barTime(8), 0.6],
      ['G3', barTime(9), 0.45],
      ['F3', 28.7, 0.6],
    ]),
  ],
}

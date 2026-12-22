import { type Piece, playLine, withSound } from './score.ts'

// The colors of the ring go round the color wheel once every 4 s, so one bar is one turn of the wheel.
// Twelve notes to a bar, with the ring appearing at 3.2 s.
const BAR = 4
const bar = (start: number, gain: number, line: string) =>
  playLine(line, (step) => ({ time: start + (step * BAR) / 12, gain: gain * (step % 3 === 0 ? 1 : 0.7) }))
const barTime = (index: number) => 3.2 + index * BAR

// The notes circle around the listener with the color wheel
const wheelPan = (time: number) => 0.5 * Math.cos((time / BAR) * Math.PI * 2)

const E_FLAT = 'Eb4 . G4 Bb4 . D5 F5 . D5 A4 . G4'
const F = 'F4 . A4 C5 . G5 A5 . G5 D5 . A4'
const C_MINOR = 'C4 . Eb4 G4 . Bb4 D5 . Bb4 G4 . Eb4'
const B_FLAT = 'Bb3 . F4 Bb4 . C5 D5 . C5 F4 . D4'

// E flat with a raised fourth (A). While the ring turns (8.6 to 16.6 s and from 21.8 s) the colors seem
// to stop, and the music stops changing too: the same bar again and again.
export const piece: Piece = {
  duration: 32,
  notes: [
    ...withSound({ instrument: 'tine', length: 4, pan: wheelPan }, [
      ...bar(-0.8, 0.4, '. . . Bb4 . D5 F5 . D5 A4 . G4'),
      ...bar(barTime(0), 0.6, E_FLAT),
      ...[1, 2, 3].flatMap((index) => bar(barTime(index), 0.55, F)),
      ...bar(barTime(4), 0.6, C_MINOR),
      ...[5, 6].flatMap((index) => bar(barTime(index), 0.55, B_FLAT)).filter(([, time]) => time < 28.8),
      // The closing words come at 28.8 s
      ...playLine('Eb4 Bb4 D5 F5 A5', (note) => ({ time: 28.87 + note * 0.08, gain: 0.45 })),
    ]),
    ...withSound({ instrument: 'thumb', length: 4 }, [
      ...['Eb3', 'Eb3', 'Eb3', 'Eb3', 'C3', 'Bb2', 'Bb2']
        .map((pitch, index) => playLine(pitch, () => ({ time: barTime(index), gain: 0.5 })))
        .flat(),
      ['Eb3', 28.87, 0.5],
    ]),
  ],
}

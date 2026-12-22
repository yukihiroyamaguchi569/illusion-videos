import { type Piece, playLine, withSound } from './score.ts'

// The circles around the center grow and shrink once every 2 s: small at 3.2 s, large 1 s later.
// One bar is one breath, six notes long, and the highest note comes when the circles are largest.
const BAR = 2
const barTime = (index: number) => 3.2 + index * BAR
const bar = (start: number, gain: number, line: string) =>
  playLine(line, (step) => ({ time: start + (step * BAR) / 6, gain: gain * (step % 3 === 0 ? 1 : 0.75) }))

const BREATHS = ['A3 . E4 C#5 . E4', 'F#3 . C#4 A4 . C#4', 'D3 . A3 F#4 . A3', 'E3 . B3 G#4 . B3']
// From 12 s to about 19 s the circles around are gone, and the center stays the same size.
// So does the music: one note, at one height.
const STILL = 'C#4 . . C#4 . .'

const breathing = (from: number, to: number, gain: number) =>
  Array.from({ length: to - from }, (_, offset) =>
    bar(barTime(from + offset), gain, BREATHS[(from + offset) % BREATHS.length]),
  ).flat()

// A major, low and warm, in a slow three
export const piece: Piece = {
  duration: 30,
  notes: [
    ...withSound({ instrument: 'thumb', length: 3, pan: (time) => 0.2 * Math.sin((time / BAR) * Math.PI) }, [
      ...bar(barTime(-1), 0.4, '. . . E4 . C#4'),
      ...breathing(0, 5, 0.7),
      ...[5, 6, 7].flatMap((index) => bar(barTime(index), 0.55, STILL)),
      ...breathing(8, 12, 0.7),
      // The closing words come at 26.8 s
      ...playLine('A2 E3 B3 C#4', (note) => ({ time: 27.2 + note * 0.08, gain: 0.45 })),
    ]),
    ...withSound({ instrument: 'tine', length: 3 }, [['E5', 27.45, 0.3]]),
  ],
}

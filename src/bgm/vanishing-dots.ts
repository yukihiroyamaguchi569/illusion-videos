import { type Piece, playLine, withSound } from './score.ts'

// Bars of six slow notes. They begin with the first caption (4 s) and with the end of the staring (20.8 s).
const BAR = 2.4
const bar = (start: number, gain: number, line: string) =>
  playLine(line, (step) => ({ time: start + (step * BAR) / 6, gain: gain * (step % 3 === 0 ? 1 : 0.75) }))

const CLOSING = 29.2

// The bells turn slowly around the still point
const bellPan = (time: number) => 0.5 * Math.sin((time / (BAR * 2)) * Math.PI * 2)

// E major colors with a raised fourth (A sharp) after the dots come back
export const piece: Piece = {
  duration: 32,
  notes: [
    ...withSound({ instrument: 'bell', length: 5, pan: bellPan }, [
      ...bar(0.4, 0.4, 'F#5 . .'),
      ...bar(1.6, 0.55, 'E5 . G#5 B5 . F#5'),
      ...bar(4, 0.5, 'C#5 . G#5 F#5 . .'),
      // No bells while the viewer stares. They return softly.
      ...bar(20.8, 0.38, '. B4 . E5 . F#5'),
      ...bar(23.2, 0.42, 'F#4 . A#4 C#5 . F#5'),
      ...bar(25.6, 0.48, 'C#5 E5 G#5 B5 . G#5'),
      ...bar(28, 0.42, 'F#5 . E5'),
      ...playLine('E4 B4 F#5 G#5 B5', (note) => ({ time: CLOSING + note * 0.09, gain: 0.24 })),
    ]),
    // One unchanging sound from before the staring (7.8 s) until after it. Any event would move the eyes.
    ...['E3', 'B3', 'F#4', 'C#5'].flatMap((pitch, voice) => {
      const pan = () => [0, -0.3, 0.3, 0][voice]
      return withSound({ instrument: 'pad', length: 19.6, pan }, [[pitch, 4.4, 0.13]])
    }),
  ],
}

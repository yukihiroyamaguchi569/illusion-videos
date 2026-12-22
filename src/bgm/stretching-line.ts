import { type Piece, type Played, playLine, withSound } from './score.ts'

// The fins switch sides every 4.2 s (2.7 s still, 1.5 s moving), from 7.4 s on. So the bars begin at 3.2 s,
// each with six notes, and in each bar one line looks longer than the other.
const BAR = 4.2
const barTime = (index: number) => 3.2 + index * BAR
const bar = (index: number, gain: number, line: string) =>
  playLine(line, (step) => ({ time: barTime(index) + (step * BAR) / 6, gain }))

// Two voices, an upper and a lower one, as the two lines. The one that looks longer takes the wide leaps.
const UPPER_LONGER = { upper: 'D5 A5 . E5 B5 .', lower: 'F#3 G#3 . F#3 E3 .' }
const LOWER_LONGER = { upper: 'F#5 E5 . F#5 G#5 .', lower: 'D3 A3 . E3 B3 .' }
// Without fins (from 13.6 to 23.4 s) the two lines are plainly the same, and the voices play the same tune
const SAME = { upper: 'E5 . A4 . E5 .', lower: 'E4 . A3 . E4 .' }

const BARS = [UPPER_LONGER, LOWER_LONGER, UPPER_LONGER, SAME, SAME]

// From 24.2 s the fins swing without rest, three times there and back in 2.8 s each, until 32.6 s.
// Every 1.4 s the other line looks longer, and the leaps go to the other voice, three notes each time.
const SWING_START = 24.2
const HALF_SWING = 1.4
const SWINGS = [
  { upper: 'D5 A5 E5', lower: 'F#3 G#3 F#3' },
  { upper: 'F#5 E5 F#5', lower: 'D3 A3 E3' },
]
const swinging = (voice: 'upper' | 'lower', gain: number) =>
  Array.from({ length: 6 }, (_, half) =>
    playLine(SWINGS[half % 2][voice], (step) => ({
      time: SWING_START + (half + step / 3) * HALF_SWING,
      gain,
    })),
  ).flat()

// The fins come to rest at 32.6 s, the figure is gone by 34.4 s, and the closing words follow
const REST = 32.6
const CLOSING = 34.4

// D with a raised fourth (G sharp)
export const piece: Piece = {
  duration: 38,
  notes: [
    ...withSound({ instrument: 'kalimba', length: 4, pan: () => -0.25 }, [
      ...bar(-1, 0.4, '. . . A4 . E5'),
      ...BARS.flatMap(({ upper }, index) => bar(index, 0.6, upper)),
      ...swinging('upper', 0.5),
      ['D5', REST, 0.45] satisfies Played,
      ...playLine('A4 C#5 F#5', (note) => ({ time: CLOSING + 0.2 + note * 0.08, gain: 0.35 })),
    ]),
    ...withSound({ instrument: 'thumb', length: 4, pan: () => 0.25 }, [
      ...BARS.flatMap(({ lower }, index) => bar(index, 0.65, lower)),
      ...swinging('lower', 0.55),
      ['F#3', REST, 0.5] satisfies Played,
      ...playLine('D3 A3 E4', (note) => ({ time: CLOSING + note * 0.08, gain: 0.4 })),
    ]),
  ],
}

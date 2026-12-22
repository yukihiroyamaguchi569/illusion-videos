import { type Piece, playLine, withSound } from './score.ts'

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

const BARS = [UPPER_LONGER, LOWER_LONGER, UPPER_LONGER, SAME, SAME, LOWER_LONGER]

// D with a raised fourth (G sharp)
export const piece: Piece = {
  duration: 32,
  notes: [
    ...withSound({ instrument: 'kalimba', length: 4, pan: () => -0.25 }, [
      ...bar(-1, 0.4, '. . . A4 . E5'),
      ...BARS.flatMap(({ upper }, index) => bar(index, 0.6, upper)),
      // The closing words come at 28.4 s
      ...playLine('A4 C#5 F#5', (note) => ({ time: 28.6 + note * 0.08, gain: 0.45 })),
    ]),
    ...withSound({ instrument: 'thumb', length: 4, pan: () => 0.25 }, [
      ...BARS.flatMap(({ lower }, index) => bar(index, 0.65, lower)),
      ...playLine('D3 A3 E4', (note) => ({ time: 28.4 + note * 0.08, gain: 0.55 })),
    ]),
  ],
}

// Turns notes into stereo samples. No randomness: the same notes always give the same samples.
import { ease } from '../common/timeline.ts'
import type { Note, Piece } from './score.ts'

export const SAMPLE_RATE = 48000

export type Stereo = [left: Float64Array, right: Float64Array]

type Partial = [ratio: number, level: number, decay: number]

// `decay` is the time constant in seconds at 440 Hz. Higher partials die away first, as in struck metal and wood.
// `detune` (cents) splits each partial into two strands that beat slowly, one more to each side.
type Instrument = { partials: Partial[]; attack: number; release: number; detune: number }

const INSTRUMENTS = {
  kalimba: {
    partials: [
      [1, 1, 0.85],
      [2, 0.2, 0.4],
      [3.01, 0.1, 0.2],
      [5.4, 0.06, 0.06],
    ],
    attack: 0.006,
    release: 0.5,
    detune: 2.5,
  },
  marimba: {
    partials: [
      [1, 1, 0.3],
      [3.98, 0.16, 0.09],
      [9.2, 0.05, 0.03],
    ],
    attack: 0.004,
    release: 0.4,
    detune: 1.5,
  },
  // The half is the low hum of a bell
  bell: {
    partials: [
      [0.5, 0.25, 1.3],
      [1, 1, 1.3],
      [2, 0.28, 0.8],
      [3.01, 0.12, 0.4],
      [4.17, 0.08, 0.2],
    ],
    attack: 0.008,
    release: 0.8,
    detune: 2,
  },
  bass: {
    partials: [
      [1, 1, 0.9],
      [2, 0.35, 0.6],
      [3, 0.1, 0.35],
    ],
    attack: 0.03,
    release: 0.8,
    detune: 1.5,
  },
  // Kalimba relatives for the other films. A clear tine that rings longer,
  tine: {
    partials: [
      [1, 1, 1.6],
      [2.01, 0.08, 0.5],
      [5.9, 0.05, 0.07],
    ],
    attack: 0.006,
    release: 0.8,
    detune: 1.2,
  },
  // one with a faint buzz from two close overtones,
  mbira: {
    partials: [
      [1, 1, 0.7],
      [2, 0.25, 0.4],
      [3.98, 0.08, 0.2],
      [4.1, 0.08, 0.2],
    ],
    attack: 0.005,
    release: 0.5,
    detune: 4,
  },
  // and a low, woody one plucked a little more softly
  thumb: {
    partials: [
      [1, 1, 0.55],
      [2, 0.4, 0.3],
      [3, 0.12, 0.15],
    ],
    attack: 0.012,
    release: 0.5,
    detune: 3,
  },
  // No detuning: two strands would beat, and this sound has to stay level
  pad: {
    partials: [1, 2, 3, 4, 5].map((ratio): Partial => [ratio, 0.5 / ratio ** 1.7, Infinity]),
    attack: 2.8,
    release: 3,
    detune: 0,
  },
} satisfies Record<string, Instrument>

export type InstrumentName = keyof typeof INSTRUMENTS

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

export function frequency(pitch: string): number {
  const match = /^([A-G])([#b]?)(\d)$/.exec(pitch)
  if (!match) throw new Error(`Unknown pitch: ${pitch}`)
  const [, letter, accidental, octave] = match
  const shift = { '#': 1, b: -1 }[accidental] ?? 0
  return 440 * 2 ** ((SEMITONES[letter] + shift - 9) / 12 + Number(octave) - 4)
}

function addNote([left, right]: Stereo, note: Note): void {
  const { partials, attack, release, detune }: Instrument = INSTRUMENTS[note.instrument]
  const base = frequency(note.pitch)
  const start = Math.round(note.time * SAMPLE_RATE)
  const count = Math.min(Math.round(note.length * SAMPLE_RATE), left.length - start)
  partials.forEach(([ratio, level, decay]) => {
    for (const side of [-1, 1]) {
      const hertz = base * ratio * 2 ** ((side * detune) / 1200)
      const decaySeconds = decay * Math.sqrt(440 / base)
      // Rounds off high partials so that high notes do not sting
      const strength = (note.gain * level) / 2 / (1 + (hertz / 2200) ** 2)
      const angle = ((Math.max(-1, Math.min(1, note.pan + side * 0.3)) + 1) * Math.PI) / 4
      const [toLeft, toRight] = [Math.cos(angle) * strength, Math.sin(angle) * strength]
      for (let i = 0; i < count; i += 1) {
        const t = i / SAMPLE_RATE
        const envelope = ease(t / attack) * ease((note.length - t) / release) * Math.exp(-t / decaySeconds)
        const value = Math.sin(t * hertz * Math.PI * 2) * envelope
        left[start + i] += value * toLeft
        right[start + i] += value * toRight
      }
    }
  })
}

// A small soft room: eight delay lines that feed each other and lose their highs on the way
const ROOM_DELAYS = [1499, 1693, 1951, 2203, 2477, 2753, 3061, 3371]
const ROOM_SECONDS = 1.5

function addRoom([left, right]: Stereo, wet: number): void {
  const lines = ROOM_DELAYS.map((size) => new Float64Array(size))
  const losses = ROOM_DELAYS.map((size) => 10 ** ((-3 * size) / (ROOM_SECONDS * SAMPLE_RATE)))
  const damped = ROOM_DELAYS.map(() => 0)
  for (let i = 0; i < left.length; i += 1) {
    let sum = 0
    lines.forEach((line, n) => {
      damped[n] += 0.35 * (line[i % line.length] * losses[n] - damped[n])
      sum += damped[n]
    })
    const dry = [left[i], right[i]]
    lines.forEach((line, n) => {
      line[i % line.length] = dry[n % 2] + damped[n] - sum / 4
    })
    left[i] += wet * (damped[0] + damped[2] - damped[4] - damped[6])
    right[i] += wet * (damped[1] + damped[3] - damped[5] - damped[7])
  }
}

const ROOM_LEVEL = 0.16
const FADE_SECONDS = 1.2
const END_SILENCE = 0.05

export function render({ duration, notes }: Piece): Stereo {
  const length = Math.round(duration * SAMPLE_RATE)
  const stereo: Stereo = [new Float64Array(length), new Float64Array(length)]
  notes.forEach((note) => addNote(stereo, note))
  addRoom(stereo, ROOM_LEVEL)
  for (const channel of stereo) {
    for (let i = 0; i < length; i += 1) channel[i] *= ease((duration - END_SILENCE - i / SAMPLE_RATE) / FADE_SECONDS)
  }
  return stereo
}

// Interleaved 16-bit samples. Throws instead of clipping.
export function toPcm([left, right]: Stereo, gain: number): Int16Array {
  return Int16Array.from({ length: left.length * 2 }, (_, i) => {
    const value = Math.round((i % 2 === 0 ? left : right)[i >> 1] * gain * 32767)
    if (Math.abs(value) > 32767) throw new Error('The music is too loud for 16 bits')
    return value
  })
}

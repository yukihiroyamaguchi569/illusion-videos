import type { Span } from '../common/timeline'

export type Dot = {
  // Distance from the center in drawing units, and direction in radians
  distance: number
  angle: number
  // Hue at the start, in degrees
  hue: number
}

// Degrees per second. Suchow & Alvarez (2011) tested up to about 120, and 60 already has most of the effect.
export const SPIN_SPEED = 60

// Degrees of hue per second. One turn of the color wheel takes 4 seconds.
export const HUE_SPEED = 90

const DOT_COUNT = 100
const INNER = 145
const OUTER = 236
// Turning by the golden angle spreads the dots evenly without lining them up
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

export const DOTS: Dot[] = Array.from({ length: DOT_COUNT }, (_, index) => {
  const area = (index + 0.5) / DOT_COUNT
  return {
    distance: Math.sqrt(INNER ** 2 + (OUTER ** 2 - INNER ** 2) * area),
    angle: index * GOLDEN_ANGLE,
    // An irrational step keeps the hues of neighbors apart
    hue: ((index * Math.sqrt(3)) % 1) * 360,
  }
})

// Depends on the time only. The spin has no way to change it: this is the trick of the illusion.
export function hueAt(dot: Dot, seconds: number): number {
  return (dot.hue + seconds * HUE_SPEED) % 360
}

// Share of the full spin speed, from 0 to 1, integrated over time. `progress` is 1 at the end of the ramp.
function rampDistance(progress: number): number {
  const t = Math.min(1, Math.max(0, progress))
  return t ** 3 - t ** 4 / 2 + Math.max(0, progress - 1)
}

// Degrees turned so far, for a ring that speeds up and slows down softly within the span
export function spinAngle(seconds: number, { from, to, fade }: Span): number {
  const started = rampDistance((seconds - from) / fade)
  const stopped = rampDistance((seconds - (to - fade)) / fade)
  return SPIN_SPEED * fade * (started - stopped)
}

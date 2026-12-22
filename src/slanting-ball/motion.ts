import { ease } from '../common/timeline'

// All lengths here are in drawing units. Each screen scales the ball, its stripes and both speeds alike.
export const FALL_HEIGHT = 377
export const FALL_SPEED = 130

const FADE_SECONDS = 0.5
const PAUSE_SECONDS = 0.5
export const FALL_SECONDS = FALL_HEIGHT / FALL_SPEED
// From the start of one fall to the start of the next
export const CYCLE = FALL_SECONDS + PAUSE_SECONDS

// Flowing as fast as the ball falls. The stripes pass any point of the ball fewer than 3 times per second.
export const STRIPE_PERIOD = 44
export const STRIPE_SPEED = FALL_SPEED

// Straight down at a steady speed. The ball fades out at the bottom before it starts again from the top,
// so it is never seen to jump.
export function ballAt(seconds: number): { x: number; y: number; strength: number } {
  const time = ((seconds % CYCLE) + CYCLE) % CYCLE
  const strength = Math.min(ease(time / FADE_SECONDS), ease((FALL_SECONDS - time) / FADE_SECONDS))
  return { x: 0, y: Math.min(time, FALL_SECONDS) * FALL_SPEED - FALL_HEIGHT / 2, strength }
}

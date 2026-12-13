// All lengths here are in the units of the landscape video. The vertical video scales the whole figure.
export const BAND_WIDTH = 1152

// One light stripe plus one dark stripe
export const STRIPE_PERIOD = 48

// A whole number of periods, so that the front and back edges of a square meet
// the same stripe color at the same time. Otherwise it stretches instead of stepping.
export const SQUARE_LENGTH = STRIPE_PERIOD * 2

// Pixels per second. A little under one step per second for each square.
export const SPEED = 44

const START = 12

// Left edges measured from the left end of the band. Past the right end, both come back
// from the left together. Both squares share one position: this is the trick of the illusion.
export function squarePositions(seconds: number): { light: number; dark: number } {
  const loop = BAND_WIDTH + SQUARE_LENGTH
  const x = ((START + SQUARE_LENGTH + seconds * SPEED) % loop) - SQUARE_LENGTH
  return { light: x, dark: x }
}

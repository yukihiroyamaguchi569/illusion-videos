// Lengths are in the units of the landscape video, measured from the center of the window.
// One colored stripe plus one light stripe, measured sideways. The stripes lean by 45 degrees,
// so neither direction is favored and only the shape of the window decides.
export const STRIPE_PERIOD = 72

// Pixels per second to the right. Less than one pair of stripes per second.
export const SPEED = 54

// The tall and the wide window are the same one, turned
export const LONG_SIDE = 440
export const SHORT_SIDE = 130

// Enough to cover the window at any time
export const STRIPE_INDEXES = Array.from({ length: 18 }, (_, offset) => offset - 10)

// Left edge of a colored stripe at height `y`. The time only moves it sideways. The two colors
// alternate, so the pattern repeats after two periods and starts over without a visible jump.
export function stripeEdge(index: number, y: number, seconds: number): number {
  return y + index * STRIPE_PERIOD + ((seconds * SPEED) % (STRIPE_PERIOD * 2))
}

// A mark sits in the middle of a light stripe and moves with it. Its height never depends on the time.
export function markPosition(index: number, row: number, seconds: number): { x: number; y: number } {
  return { x: stripeEdge(index, row, seconds) + STRIPE_PERIOD * 0.75, y: row }
}

// From the tall window (0) to the wide one (1)
export function windowSize(wide: number): { width: number; height: number } {
  const change = (LONG_SIDE - SHORT_SIDE) * wide
  return { width: SHORT_SIDE + change, height: LONG_SIDE - change }
}

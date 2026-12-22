// All lengths here are in the units of the landscape video. The vertical video scales the whole figure.
export type Circle = { x: number; y: number; radius: number }

// The center circle. Its size is this one constant: nothing in this film changes it.
export const TARGET_RADIUS = 42

// The surrounding circles swing between small and near, and large and far. Relative to the center circle,
// this is close to the stimulus of Mruczek et al. (2015), where the far end is about 10% farther and larger.
const NEAR = { distance: 64, radius: 15 }
const FAR = { distance: 190, radius: 80 }
export const SURROUND_COUNT = 6

// Seconds for one cycle. The study used 1.4. This is slower, to keep the large circles calm.
export const PERIOD = 2

// Direction in which the whole figure moves, seen from the still surrounding circle
export const TRAVEL_ANGLE = Math.PI / 3

function swing(seconds: number): number {
  return (1 - Math.cos((seconds / PERIOD) * Math.PI * 2)) / 2
}

const between = (from: number, to: number, ratio: number) => from + (to - from) * ratio

// Distance from the origin to the center circle
function travel(seconds: number): number {
  return between(NEAR.distance, FAR.distance, swing(seconds))
}

// The figure moves exactly as far as its surrounding circles spread. This keeps the center of the first one
// still at the origin. The movement made the illusion far stronger in the study.
export function targetCircle(seconds: number): Circle {
  const distance = travel(seconds)
  return { x: distance * Math.cos(TRAVEL_ANGLE), y: distance * Math.sin(TRAVEL_ANGLE), radius: TARGET_RADIUS }
}

export function surroundCircles(seconds: number): Circle[] {
  const center = targetCircle(seconds)
  const distance = travel(seconds)
  const radius = between(NEAR.radius, FAR.radius, swing(seconds))
  return Array.from({ length: SURROUND_COUNT }, (_, index) => {
    const angle = TRAVEL_ANGLE + Math.PI + (index * Math.PI * 2) / SURROUND_COUNT
    return { x: center.x + distance * Math.cos(angle), y: center.y + distance * Math.sin(angle), radius }
  })
}

import { ease } from '../common/timeline'

// In the units of the landscape video. The vertical video scales the whole figure.
export const LINE_LENGTH = 700

// Studies of still figures report the strongest effect with fins of about 25 to 33 percent of the line,
// and sharp angles of about 30 degrees.
const FIN_LENGTH = LINE_LENGTH * 0.3
const FIN_ANGLE = Math.PI / 6
export const FIN_HEIGHT = FIN_LENGTH * Math.sin(FIN_ANGLE)
const FIN_REACH = FIN_LENGTH * Math.cos(FIN_ANGLE)

// Seconds. The fins rest before each switch, because the illusion is stronger on a still figure than on a
// moving one (Takao et al., 2021, doi.org/10.1167/jov.21.6.4).
export const HOLD = 2.7
export const SWITCH = 1.5

// How far the fin tips of the upper line reach outward. The lower line has the same with the sign changed.
// The tips slide sideways at a fixed height, so the fins of the two lines never touch each other.
export function finReach(seconds: number, hold = HOLD, switchTime = SWITCH): number {
  const step = hold + switchTime
  const time = Math.max(0, seconds)
  // Phase and side from the same cycle, so that rounding at a cycle boundary cannot flip the fins for a frame
  const cycle = Math.floor(time / step)
  const turn = ease((time - cycle * step - hold) / switchTime)
  const side = cycle % 2 === 0 ? 1 : -1
  return FIN_REACH * side * (1 - 2 * turn)
}

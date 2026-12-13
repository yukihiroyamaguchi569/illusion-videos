// All lengths here are in the units of the landscape video. The vertical video scales the whole figure.
// Each sphere travels this far to both sides of the center.
export const REACH = 218

// Seconds for one round trip
export const PERIOD = 6

export type Point = { x: number; y: number }

// Direction of the straight path of one sphere
export function pathAngle(index: number, count: number): number {
  return (index * Math.PI) / count
}

// Every sphere only swings along its own straight path. Delaying each swing by the angle of its path
// puts all spheres on a circle half as large, which seems to roll inside the large one.
export function spherePositions(seconds: number, count: number): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = pathAngle(index, count)
    const swing = REACH * Math.cos((seconds / PERIOD) * Math.PI * 2 - angle)
    return { x: swing * Math.cos(angle), y: swing * Math.sin(angle) }
  })
}

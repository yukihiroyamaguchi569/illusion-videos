import type { Orientation } from '../common/theme'
import { ease } from '../common/timeline'

export type Dot = { x: number; y: number; radius: number; color: string }
export type Field = { x: number; y: number; reachX: number; reachY: number }

// Center and size of the ellipse that holds the dots. The dots sit as far out as they fit,
// because the fading needs distance from the point you look at.
// Vertical: everything including the blur stays inside 130 < x < 950 and 340 < y < 1520.
export const FIELDS: Record<Orientation, Field> = {
  landscape: { x: 640, y: 370, reachX: 520, reachY: 255 },
  vertical: { x: 540, y: 930, reachX: 335, reachY: 495 },
}

const DOT_COUNT = 12

// Pale terracotta, sand, sage and gray, all nearly as light as the background
const DOT_COLORS = ['#E8C1AE', '#E0CDA3', '#C6D0BD', '#CBC8CC']

const PATH_STEPS = 3600

// Points at equal distances along the ellipse. Equal angles would crowd the dots at its narrow ends.
function evenPoints({ reachX, reachY }: Field): { x: number; y: number }[] {
  const path = Array.from({ length: PATH_STEPS + 1 }, (_, step) => {
    const angle = (step / PATH_STEPS) * Math.PI * 2
    return { x: Math.cos(angle) * reachX, y: Math.sin(angle) * reachY }
  })
  let length = 0
  const lengths = path.map(({ x, y }, step) => {
    const previous = path[Math.max(0, step - 1)]
    length += Math.hypot(x - previous.x, y - previous.y)
    return length
  })
  const distances = Array.from({ length: DOT_COUNT }, (_, index) => (index * length) / DOT_COUNT)
  return distances.map((distance) => path[lengths.findIndex((walked) => walked >= distance)])
}

// `radius` is where a dot has half of its strength. It grows with the distance from the center,
// since the eye needs a wider blur there.
export function placeDots(field: Field): Dot[] {
  return evenPoints(field).map(({ x, y }, index) => ({
    x: field.x + x,
    y: field.y + y,
    radius: 16 + Math.hypot(x, y) * 0.06,
    color: DOT_COLORS[index % DOT_COLORS.length],
  }))
}

// Strength of a dot at `offset`, from 0 (its center) to 1 (the end of its blur, at radius * (1 + blur))
export function dotStrength(offset: number, blur: number): number {
  const distance = offset * (1 + blur)
  return 1 - ease((distance - (1 - blur)) / (2 * blur))
}

import { expect, test } from 'vitest'
import { dotStrength, FIELDS, placeDots } from './dots'

test.each([
  { orientation: 'landscape', area: { left: 0, right: 1280, top: 0, bottom: 720 } },
  // Outside this area, apps cover the vertical video. The header ends at y = 340.
  { orientation: 'vertical', area: { left: 60, right: 950, top: 340, bottom: 1520 } },
] as const)('every dot fits in the usable area, blur included ($orientation)', ({ orientation, area }) => {
  for (const { x, y, radius } of placeDots(FIELDS[orientation])) {
    const reach = radius * 2
    expect(x - reach).toBeGreaterThanOrEqual(area.left)
    expect(x + reach).toBeLessThanOrEqual(area.right)
    expect(y - reach).toBeGreaterThanOrEqual(area.top)
    expect(y + reach).toBeLessThanOrEqual(area.bottom)
  }
})

test.each([1, 0.5, 0.03])('a dot is full at its center, half at its radius and gone at its end (blur %s)', (blur) => {
  expect(dotStrength(0, blur)).toBe(1)
  expect(dotStrength(1 / (1 + blur), blur)).toBeCloseTo(0.5, 6)
  expect(dotStrength(1, blur)).toBeCloseTo(0, 6)
})

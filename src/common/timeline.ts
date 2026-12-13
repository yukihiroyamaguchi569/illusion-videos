// Seconds. `fade` must be longer than 0: nothing in these videos appears at once.
export type Span = { from: number; to: number; fade: number }

// 0 to 1 with a soft start and end
export function ease(value: number): number {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

// Opacity of something that fades in after `from` and has faded out by `to`
export function visibility(seconds: number, { from, to, fade }: Span): number {
  return Math.min(ease((seconds - from) / fade), ease((to - seconds) / fade))
}

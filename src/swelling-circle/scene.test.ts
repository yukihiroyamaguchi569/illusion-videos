import { expect, test } from 'vitest'
import { COLORS, FPS, type Orientation } from '../common/theme'
import { SURROUND_COUNT, TRAVEL_ANGLE } from './motion'
import { film, RAILS, STAGE } from './scene'

type Call = [string, ...unknown[]]

// Records every value and call that reaches the canvas while one frame is drawn
function record(seconds: number, orientation: Orientation): Call[] {
  const log: Call[] = []
  const recorder: CanvasRenderingContext2D = new Proxy(Object.create(null), {
    get:
      (_, name) =>
      (...args: unknown[]) => {
        log.push([String(name), ...args])
        return recorder
      },
    set: (_, name, value) => {
      log.push([String(name), value])
      return true
    },
  })
  film.drawFrame(recorder, seconds, orientation)
  return log
}

type Point = { x: number; y: number }
// An affine transform, in the order of CanvasRenderingContext2D.transform(a, b, c, d, e, f)
type Matrix = [number, number, number, number, number, number]
type State = { matrix: Matrix; fill: unknown; alpha: number; lineWidth: number }
// Everything below is in pixels on the screen
type Circle = Point & { radius: number; alpha: number; color: unknown }
type Line = { from: Point; to: Point; width: number; alpha: number }
type Replay = {
  state: State
  stack: State[]
  arcs: { center: Point; radius: number }[]
  segments: { from: Point; to: Point }[]
  start: Point
  circles: Circle[]
  lines: Line[]
}

const multiply = ([a, b, c, d, e, f]: Matrix, [g, h, i, j, k, l]: Matrix): Matrix => [
  a * g + c * h,
  b * g + d * h,
  a * i + c * j,
  b * i + d * j,
  a * k + c * l + e,
  b * k + d * l + f,
]
const apply = ([a, b, c, d, e, f]: Matrix, x: unknown, y: unknown): Point => ({
  x: a * Number(x) + c * Number(y) + e,
  y: b * Number(x) + d * Number(y) + f,
})
// The scene scales evenly, so one length factor is enough
const lengthScale = ([a, b]: Matrix) => Math.hypot(a, b)
const transform = (state: State, by: Matrix) => (state.matrix = multiply(state.matrix, by))

// Replays the calls the scene makes, so that the test sees what lands on the screen
const HANDLERS: Record<string, (replay: Replay, args: unknown[]) => void> = {
  translate: ({ state }, [x, y]) => transform(state, [1, 0, 0, 1, Number(x), Number(y)]),
  scale: ({ state }, [x, y]) => transform(state, [Number(x), 0, 0, Number(y), 0, 0]),
  rotate: ({ state }, [angle]) => {
    const [cos, sin] = [Math.cos(Number(angle)), Math.sin(Number(angle))]
    transform(state, [cos, sin, -sin, cos, 0, 0])
  },
  fillStyle: ({ state }, [value]) => (state.fill = value),
  globalAlpha: ({ state }, [value]) => (state.alpha = Number(value)),
  lineWidth: ({ state }, [value]) => (state.lineWidth = Number(value) * lengthScale(state.matrix)),
  save: (replay) => replay.stack.push({ ...replay.state }),
  restore: (replay) => (replay.state = replay.stack.pop() ?? replay.state),
  beginPath: (replay) => {
    replay.arcs = []
    replay.segments = []
  },
  arc: ({ state, arcs }, [x, y, radius]) =>
    arcs.push({ center: apply(state.matrix, x, y), radius: Number(radius) * lengthScale(state.matrix) }),
  moveTo: (replay, [x, y]) => (replay.start = apply(replay.state.matrix, x, y)),
  lineTo: (replay, [x, y]) => {
    const to = apply(replay.state.matrix, x, y)
    replay.segments.push({ from: replay.start, to })
    replay.start = to
  },
  fill: ({ state, arcs, circles }) =>
    arcs.forEach(({ center, radius }) => circles.push({ ...center, radius, alpha: state.alpha, color: state.fill })),
  stroke: ({ state, segments, lines }) =>
    segments.forEach((segment) => lines.push({ ...segment, width: state.lineWidth, alpha: state.alpha })),
}

function replay(log: Call[]): { circles: Circle[]; lines: Line[] } {
  const initial: State = { matrix: [1, 0, 0, 1, 0, 0], fill: undefined, alpha: 1, lineWidth: 1 }
  const replayed: Replay = {
    state: initial,
    stack: [],
    arcs: [],
    segments: [],
    start: { x: 0, y: 0 },
    circles: [],
    lines: [],
  }
  for (const [name, ...args] of log) HANDLERS[name]?.(replayed, args)
  return replayed
}

const ofColor = (circles: Circle[], color: string, minAlpha: number) =>
  circles.filter((circle) => circle.color === color && circle.alpha > minAlpha)

const framesIn = ({ from, to }: { from: number; to: number }) =>
  Array.from({ length: film.duration * FPS }, (_, index) => index / FPS).filter(
    (seconds) => seconds > from && seconds < to,
  )

test.each(['landscape', 'vertical'] as const)(
  'one center circle and six surrounding circles are drawn in every frame of the stage; the center keeps its size on screen (%s)',
  (orientation) => {
    const frames = framesIn(STAGE).map((seconds) => replay(record(seconds, orientation)).circles)
    const centers = frames.map((circles) => ofColor(circles, COLORS.terracotta, 0))
    // Only circles that are clearly visible count as the surround that changes
    const surround = frames.flatMap((circles) => ofColor(circles, COLORS.gray, 0.9)).map(({ radius }) => radius)
    const sizes = new Set(centers.flat().map(({ radius }) => radius.toFixed(9)))
    const size = centers[0][0].radius

    centers.forEach((drawn) => expect(drawn).toHaveLength(1))
    frames.forEach((circles) => expect(ofColor(circles, COLORS.gray, -1)).toHaveLength(SURROUND_COUNT))
    expect(sizes.size).toBe(1)
    expect(Math.min(...surround)).toBeLessThan(size)
    expect(Math.max(...surround)).toBeGreaterThan(size)
  },
)

test.each(['landscape', 'vertical'] as const)(
  'while the rails are fully shown, the drawn center circle touches both of them along their length (%s)',
  (orientation) => {
    const frames = framesIn({ from: RAILS.from + RAILS.fade, to: RAILS.to - RAILS.fade })

    expect(frames.length).toBeGreaterThan(0)
    frames.forEach((seconds) => {
      const { circles, lines } = replay(record(seconds, orientation))
      const [center] = ofColor(circles, COLORS.terracotta, 0)
      // The rails are the stroked lines that run in the direction of travel
      const rails = lines.filter(({ from, to }) => {
        const angle = Math.atan2(to.y - from.y, to.x - from.x)
        return Math.abs(Math.sin(angle - TRAVEL_ANGLE)) < 1e-9
      })
      const sides = rails.map(({ from, to, width, alpha }) => {
        const length = Math.hypot(to.x - from.x, to.y - from.y)
        const [dx, dy] = [(to.x - from.x) / length, (to.y - from.y) / length]
        const [cx, cy] = [center.x - from.x, center.y - from.y]
        const along = cx * dx + cy * dy
        const across = cy * dx - cx * dy

        expect(alpha).toBe(1)
        expect(Math.abs(across) - width / 2).toBeCloseTo(center.radius, 9)
        expect(along).toBeGreaterThanOrEqual(center.radius)
        expect(along).toBeLessThanOrEqual(length - center.radius)
        return Math.sign(across)
      })

      expect(rails).toHaveLength(2)
      expect(sides[0]).toBe(-sides[1])
    })
  },
)

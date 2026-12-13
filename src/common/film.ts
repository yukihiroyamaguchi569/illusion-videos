import type { Orientation } from './theme'

export type Film = {
  // Length of the video in seconds
  duration: number
  // Draws the whole frame. Must depend on the arguments only.
  drawFrame: (ctx: CanvasRenderingContext2D, seconds: number, orientation: Orientation) => void
}

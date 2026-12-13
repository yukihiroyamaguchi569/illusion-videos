import { expect, test } from 'vitest'
import { FPS, type Orientation } from '../common/theme'
import { CAPTIONS, film, STAGE, STARE } from './scene'

// Records every value and call that reaches the canvas while one frame is drawn
function record(seconds: number, orientation: Orientation): string {
  const log: unknown[] = []
  const recorder: CanvasRenderingContext2D = new Proxy(Object.create(null), {
    get:
      (_, name) =>
      (...args: unknown[]) => {
        log.push([name, ...args])
        return recorder
      },
    set: (_, name, value) => {
      log.push([name, value === recorder ? 'gradient' : value])
      return true
    },
  })
  film.drawFrame(recorder, seconds, orientation)
  return JSON.stringify(log)
}

test.each(['landscape', 'vertical'] as const)('nothing changes while the viewer stares (%s)', (orientation) => {
  const first = Math.ceil(STARE.from * FPS)
  const last = Math.floor(STARE.to * FPS)
  const frames = Array.from({ length: last - first + 1 }, (_, index) => record((first + index) / FPS, orientation))

  expect(STARE.to - STARE.from).toBeGreaterThanOrEqual(12)
  expect(frames[0]).toContain('addColorStop')
  expect(new Set(frames).size).toBe(1)
  // The recorder does notice a change: the caption is still fading out just before
  expect(record((first - 3) / FPS, orientation)).not.toBe(frames[0])
})

test.each([3.8, 28.6])('a fade at %s seconds leaves the background alone', (seconds) => {
  const fullScreen = record(seconds, 'landscape').match(/\["fillRect",0,0,1280,720\]/g)

  expect(fullScreen).toHaveLength(1)
})

test('the last caption says that the dots never changed, so it is gone before they fade out', () => {
  expect(CAPTIONS.at(-1)?.to).toBeLessThanOrEqual(STAGE.to - STAGE.fade)
})

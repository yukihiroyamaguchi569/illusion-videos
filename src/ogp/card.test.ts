import { globSync, readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import type { Film } from '../common/film'
import { LAYOUTS } from '../common/theme'
import { CARD, PIECES } from './card'

const pages = globSync('*/index.html', { exclude: ['dist/**', 'node_modules/**'] }).map((path) => path.split('/')[0])
const films = import.meta.glob<Film>('../*/scene.ts', { import: 'film' })

type Rows = { top: number; bottom: number }

// A 2D context that draws nothing, and keeps the rows of every visible fillText, from the top of
// the tallest glyph to the bottom of the lowest descender
function recorder(rows: Rows[]): CanvasRenderingContext2D {
  const alphas = [1]
  let size = 0
  const ctx: CanvasRenderingContext2D = new Proxy(Object.create(null), {
    get:
      (_, key) =>
      (...args: number[]) => {
        if (key === 'save') alphas.push(alphas[alphas.length - 1])
        if (key === 'restore') alphas.pop()
        if (key === 'fillText' && alphas[alphas.length - 1] > 0)
          rows.push({ top: args[2] - size, bottom: args[2] + size * 0.3 })
        if (key === 'createImageData') return { data: new Uint8ClampedArray(args[0] * args[1] * 4) }
        return ctx
      },
    set: (_, key, value: unknown) => {
      if (key === 'globalAlpha') alphas[alphas.length - 1] = Number(value)
      // For example '300 32px "Noto Sans JP"'
      if (key === 'font') size = Number(String(value).split('px')[0].split(' ').at(-1))
      return true
    },
  })
  return ctx
}

// Some scenes prepare an offscreen canvas when they load
vi.stubGlobal('document', { createElement: () => ({ getContext: () => recorder([]) }) })

// Where text is drawn in one frame
async function textRows(name: string, seconds: number): Promise<Rows[]> {
  const rows: Rows[] = []
  const film = await films[`../${name}/scene.ts`]()
  film.drawFrame(recorder(rows), seconds, 'landscape')
  return rows
}

test('there is one card for every playback page, with its number and title', () => {
  expect(Object.keys(PIECES).sort()).toEqual(pages.sort())
  for (const [name, piece] of Object.entries(PIECES)) {
    const html = readFileSync(`${name}/index.html`, 'utf8')
    expect(html).toContain(`<h1>${piece.title}</h1>`)
    expect(html).toContain(`optical illusion No.${piece.label.slice(-2)}</title>`)
    expect(piece.prompt.length).toBeGreaterThan(0)
  }
})

test.each(Object.keys(PIECES))('the still of %s lies inside its video and fits the card', async (name) => {
  const { seconds, top, height } = PIECES[name]
  const { width, height: frameHeight } = LAYOUTS.landscape

  expect(seconds).toBeGreaterThan(0)
  expect(seconds).toBeLessThan((await films[`../${name}/scene.ts`]()).duration)
  expect(top).toBeGreaterThanOrEqual(0)
  expect(top + height).toBeLessThanOrEqual(frameHeight)
  // Scaled to the height of the figure area, the full frame width stays inside the card
  expect((width * 360) / height).toBeLessThanOrEqual(CARD.width)
})

test.each(Object.keys(PIECES))('no header or caption of %s is cut into its still', async (name) => {
  const { seconds, top, height } = PIECES[name]
  const rows = await textRows(name, seconds)

  rows.forEach((row) => expect(row.bottom < top || row.top > top + height).toBe(true))
})

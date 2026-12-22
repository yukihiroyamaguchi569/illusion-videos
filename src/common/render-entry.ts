import { CARD, drawIcon, drawPieceCard, drawSiteCard, ICON_SIZE, PIECES } from '../ogp/card'
import type { Film } from './film'
import { loadFonts } from './fonts'
import { FPS, LAYOUTS, type Orientation } from './theme'

declare global {
  interface Window {
    // Returns the number of frames
    prepareFilm: (name: string, orientation: Orientation) => Promise<number>
    // Returns the frame as a PNG data URL
    renderFrame: (index: number) => string
    // Returns the link previews and the tab icon as PNG data URLs, by file name without extension
    renderCards: () => Promise<Record<string, string>>
  }
}

const films = import.meta.glob<Film>('../*/scene.ts', { import: 'film' })
const canvas = document.createElement('canvas')

async function loadFilm(name: string): Promise<Film> {
  const load = films[`../${name}/scene.ts`]
  if (!load) throw new Error(`Unknown film: ${name}`)
  return load()
}

function context2d(target: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  target.width = width
  target.height = height
  const ctx = target.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is not available')
  return ctx
}

window.prepareFilm = async (name, orientation) => {
  const film = await loadFilm(name)
  const ctx = context2d(canvas, LAYOUTS[orientation].width, LAYOUTS[orientation].height)
  await loadFonts()
  window.renderFrame = (index) => {
    film.drawFrame(ctx, index / FPS, orientation)
    return canvas.toDataURL('image/png')
  }
  return Math.round(film.duration * FPS)
}

window.renderCards = async () => {
  await loadFonts()
  const frame = document.createElement('canvas')
  const frameCtx = context2d(frame, LAYOUTS.landscape.width, LAYOUTS.landscape.height)
  const ctx = context2d(canvas, CARD.width, CARD.height)
  drawSiteCard(ctx)
  const images: Record<string, string> = { site: canvas.toDataURL('image/png') }
  for (const [name, piece] of Object.entries(PIECES)) {
    const film = await loadFilm(name)
    film.drawFrame(frameCtx, piece.seconds, 'landscape')
    drawPieceCard(ctx, piece, frame)
    images[name] = canvas.toDataURL('image/png')
  }
  drawIcon(context2d(canvas, ICON_SIZE, ICON_SIZE))
  images.icon = canvas.toDataURL('image/png')
  return images
}

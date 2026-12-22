import { CARD, drawSiteCard } from '../ogp/card'
import type { Film } from './film'
import { loadFonts } from './fonts'
import { FPS, LAYOUTS, type Orientation } from './theme'

declare global {
  interface Window {
    // Returns the number of frames
    prepareFilm: (name: string, orientation: Orientation) => Promise<number>
    // Returns the frame as a PNG data URL
    renderFrame: (index: number) => string
    // Returns the link preview of the site as a PNG data URL
    renderCard: () => Promise<string>
  }
}

const films = import.meta.glob<Film>('../*/scene.ts', { import: 'film' })
const canvas = document.createElement('canvas')

window.prepareFilm = async (name, orientation) => {
  const load = films[`../${name}/scene.ts`]
  if (!load) throw new Error(`Unknown film: ${name}`)
  const film = await load()
  canvas.width = LAYOUTS[orientation].width
  canvas.height = LAYOUTS[orientation].height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is not available')
  await loadFonts()
  window.renderFrame = (index) => {
    film.drawFrame(ctx, index / FPS, orientation)
    return canvas.toDataURL('image/png')
  }
  return Math.round(film.duration * FPS)
}

window.renderCard = async () => {
  canvas.width = CARD.width
  canvas.height = CARD.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is not available')
  await loadFonts()
  drawSiteCard(ctx)
  return canvas.toDataURL('image/png')
}

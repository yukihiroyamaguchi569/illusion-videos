import '@fontsource/cormorant-garamond/latin-400-italic.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/noto-sans-jp/300.css'

// Canvas text silently falls back when a font is missing, so load every subset before rendering.
export async function loadFonts(): Promise<void> {
  await Promise.all([...document.fonts].map((face) => face.load()))
}

export const FPS = 30

export const COLORS = {
  background: '#ECE7DF',
  gray: '#6E6962',
  terracotta: '#C8714F',
  text: '#3F3B36',
  subtext: '#7A746B',
  faint: '#A49D92',
} as const

export const FONTS = {
  title: 'italic 400 {size}px "Cormorant Garamond"',
  japanese: '300 {size}px "Noto Sans JP"',
  label: '400 {size}px "Inter"',
} as const

// `y` is the text baseline
type Place = { size: number; y: number }

export type Layout = {
  width: number
  height: number
  // Left and right limits of the header and captions
  left: number
  right: number
  cardLabel: Place
  cardTitle: Place
  headerLabel: Place
  headerTitle: Place
  captionMain: Place
  captionSub: Place
  closingMessage: Place
  closingRule: number
  closingLabel: Place
}

export type Orientation = 'landscape' | 'vertical'

// In the vertical video, apps cover the top 250px, the bottom 400px and the right 130px.
// Keep text and the key part of the illusion inside x < 950 and 250 < y < 1520.
export const LAYOUTS: Record<Orientation, Layout> = {
  landscape: {
    width: 1280,
    height: 720,
    left: 64,
    right: 1216,
    cardLabel: { size: 12, y: 286 },
    cardTitle: { size: 68, y: 372 },
    headerLabel: { size: 11, y: 66 },
    headerTitle: { size: 24, y: 68 },
    captionMain: { size: 32, y: 126 },
    captionSub: { size: 20, y: 166 },
    closingMessage: { size: 40, y: 356 },
    closingRule: 396,
    closingLabel: { size: 12, y: 432 },
  },
  vertical: {
    width: 1080,
    height: 1920,
    left: 60,
    right: 940,
    cardLabel: { size: 26, y: 800 },
    cardTitle: { size: 98, y: 930 },
    headerLabel: { size: 22, y: 322 },
    headerTitle: { size: 42, y: 324 },
    captionMain: { size: 50, y: 440 },
    captionSub: { size: 36, y: 512 },
    closingMessage: { size: 52, y: 900 },
    closingRule: 966,
    closingLabel: { size: 26, y: 1036 },
  },
}

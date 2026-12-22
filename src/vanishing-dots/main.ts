import '../common/fonts'
import '../common/page.css'
import { findElement, reducedMotion } from '../common/dom'
import { addLikeButton } from '../common/like'
import { addShareButton } from '../common/share'
import { createPlayer } from '../common/player'
import { LAYOUTS } from '../common/theme'
import { ease } from '../common/timeline'
import { draw } from './scene'

const BLURS = [
  { label: 'つよい', blur: 1 },
  { label: 'よわい', blur: 0.5 },
  { label: 'なし', blur: 0.03 },
]
const FADE_SECONDS = 1.2
// Backing pixels per drawing unit, for sharp edges on high density screens
const SCALE = 2

const canvas = findElement('#figure', HTMLCanvasElement)
const stareButton = findElement('#stare', HTMLButtonElement)
const outlineButton = findElement('#outline', HTMLButtonElement)
const blurButton = findElement('#blur', HTMLButtonElement)
const resetButton = findElement('#reset', HTMLButtonElement)
const result = findElement('#result', HTMLParagraphElement)

canvas.width = LAYOUTS.landscape.width * SCALE
canvas.height = LAYOUTS.landscape.height * SCALE
const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Canvas 2D is not available')
ctx.scale(SCALE, SCALE)

let staring = false
let stared = 0
let outlined = false
let blur = 0
// Fade progress of the outline, from 0 to 1
let outline = 0

const player = createPlayer({
  onFrame: (seconds, elapsed) => {
    stared = seconds
    const step = reducedMotion.matches ? 1 : elapsed / FADE_SECONDS
    outline = Math.min(1, Math.max(0, outline + (outlined ? step : -step)))
    draw(ctx, { outline: ease(outline), blur: BLURS[blur].blur })
  },
  onPlayingChange: (playing) => {
    staring = playing
    stareButton.textContent = playing ? 'やめる' : '見つめはじめる'
    stareButton.dataset.on = String(playing)
    // The time appears only after the stare: a running counter beside the figure would draw the eyes
    result.textContent = playing ? '' : `${stared.toFixed(1)}秒、見つめました。`
  },
})

function update(): void {
  outlineButton.textContent = outlined ? '輪郭を消す' : '点に輪郭を付ける'
  outlineButton.dataset.on = String(outlined)
  blurButton.textContent = `ぼかしを変える（${BLURS[blur].label}）`
}

stareButton.addEventListener('click', () => {
  if (!staring) player.reset()
  player.toggle()
})
outlineButton.addEventListener('click', () => {
  outlined = !outlined
  update()
})
blurButton.addEventListener('click', () => {
  blur = (blur + 1) % BLURS.length
  update()
})
resetButton.addEventListener('click', () => {
  outlined = false
  blur = 0
  player.reset()
  result.textContent = ''
  update()
})
addShareButton(findElement('main > video', HTMLVideoElement))
void addLikeButton('vanishing-dots')

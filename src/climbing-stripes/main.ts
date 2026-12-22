import '../common/fonts'
import '../common/page.css'
import { findElement, reducedMotion } from '../common/dom'
import { addLikeButton } from '../common/like'
import { addShareButton } from '../common/share'
import { createPlayer } from '../common/player'
import { ease } from '../common/timeline'
import { draw, FIGURES } from './scene'

const SLOW_RATE = 0.5
const MARK_SECONDS = 1.2
const WINDOW_SECONDS = 3
const VIEW = { width: 640, height: 520 }
// Backing pixels per drawing unit, for sharp edges on high density screens
const SCALE = 2

const canvas = findElement('#figure', HTMLCanvasElement)
const playButton = findElement('#play', HTMLButtonElement)
const windowButton = findElement('#window', HTMLButtonElement)
const marksButton = findElement('#marks', HTMLButtonElement)
const resetButton = findElement('#reset', HTMLButtonElement)

const { x, y } = FIGURES.landscape
canvas.width = VIEW.width * SCALE
canvas.height = VIEW.height * SCALE
const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Canvas 2D is not available')
ctx.setTransform(SCALE, 0, 0, SCALE, (VIEW.width / 2 - x) * SCALE, (VIEW.height / 2 - y) * SCALE)

const INITIAL = { widened: false, marked: false }
let switches = INITIAL
// What is on the screen now. It follows the switches above slowly, from 0 to 1.
let wide = 0
let marks = 0

const approach = (value: number, on: boolean, step: number) => Math.min(1, Math.max(0, value + (on ? step : -step)))

const player = createPlayer({
  onFrame: (seconds, elapsed) => {
    wide = approach(wide, switches.widened, elapsed / WINDOW_SECONDS)
    marks = approach(marks, switches.marked, elapsed / MARK_SECONDS)
    draw(ctx, seconds, { wide: ease(wide), marks: ease(marks), opacity: 1 })
  },
  onPlayingChange: (playing) => {
    playButton.textContent = playing ? '止める' : '再生'
  },
})

function change(next: Partial<typeof INITIAL>): void {
  switches = { ...switches, ...next }
  const { widened, marked } = switches
  windowButton.textContent = widened ? '窓を縦長に戻す' : '窓を横長にする'
  windowButton.dataset.on = String(widened)
  marksButton.textContent = marked ? '印を消す' : 'しまに印を付ける'
  marksButton.dataset.on = String(marked)
}

function applyMotionPreference(): void {
  player.stop()
  player.setRate(reducedMotion.matches ? SLOW_RATE : 1)
}

playButton.addEventListener('click', player.toggle)
windowButton.addEventListener('click', () => change({ widened: !switches.widened }))
marksButton.addEventListener('click', () => change({ marked: !switches.marked }))
resetButton.addEventListener('click', () => {
  player.reset()
  change(INITIAL)
})
reducedMotion.addEventListener('change', applyMotionPreference)
applyMotionPreference()
change(INITIAL)
addShareButton(findElement('main > video', HTMLVideoElement))
void addLikeButton('climbing-stripes')

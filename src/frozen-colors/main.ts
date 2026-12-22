import '../common/fonts'
import '../common/page.css'
import { findElement, reducedMotion } from '../common/dom'
import { addLikeButton } from '../common/like'
import { addShareButton } from '../common/share'
import { createPlayer } from '../common/player'
import { ease } from '../common/timeline'
import { SPIN_SPEED } from './motion'
import { draw, FIGURES } from './scene'

const SLOW_RATE = 0.5
const RAMP_SECONDS = 1.4
// Part of the landscape figure shown on the page
const VIEW = { width: 720, height: 560 }
// Backing pixels per drawing unit, for sharp edges on high density screens
const SCALE = 2

const canvas = findElement('#figure', HTMLCanvasElement)
const playButton = findElement('#play', HTMLButtonElement)
const spinButton = findElement('#spin', HTMLButtonElement)
const resetButton = findElement('#reset', HTMLButtonElement)

const { x, y } = FIGURES.landscape
canvas.width = VIEW.width * SCALE
canvas.height = VIEW.height * SCALE
const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Canvas 2D is not available')
ctx.setTransform(SCALE, 0, 0, SCALE, (VIEW.width / 2 - x) * SCALE, (VIEW.height / 2 - y) * SCALE)

let running = false
let spinning = false
// Progress of the speed-up, from 0 (still) to 1 (full speed)
let level = 0
let angle = 0
let previous = 0

const player = createPlayer({
  onFrame: (seconds) => {
    // Time of the figure, so that the ring and the colors stop and slow down together
    const elapsed = seconds - previous
    previous = seconds
    level = Math.min(1, Math.max(0, level + (spinning ? elapsed : -elapsed) / RAMP_SECONDS))
    angle += SPIN_SPEED * ease(level) * elapsed
    draw(ctx, seconds, { angle, opacity: 1 })
  },
  onPlayingChange: (playing) => {
    running = playing
    playButton.textContent = playing ? '止める' : '再生'
  },
})

function setSpinning(next: boolean): void {
  spinning = next
  spinButton.textContent = spinning ? '輪の回転を止める' : '輪を回す'
  spinButton.dataset.on = String(spinning)
}

function applyMotionPreference(): void {
  player.stop()
  player.setRate(reducedMotion.matches ? SLOW_RATE : 1)
}

playButton.addEventListener('click', player.toggle)
spinButton.addEventListener('click', () => {
  setSpinning(!spinning)
  if (spinning && !running) player.toggle()
})
resetButton.addEventListener('click', () => {
  player.reset()
  previous = 0
  level = 0
  angle = 0
  setSpinning(false)
})
reducedMotion.addEventListener('change', applyMotionPreference)
applyMotionPreference()
setSpinning(false)
addShareButton(findElement('main > video', HTMLVideoElement))
void addLikeButton('frozen-colors')

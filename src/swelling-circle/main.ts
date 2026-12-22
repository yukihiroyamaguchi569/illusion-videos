import '../common/fonts'
import '../common/page.css'
import { findElement, reducedMotion } from '../common/dom'
import { addLikeButton } from '../common/like'
import { addShareButton } from '../common/share'
import { createPlayer } from '../common/player'
import { ease } from '../common/timeline'
import { draw } from './scene'

const SLOW_RATE = 0.5
const FADE_SECONDS = 1.6
// Part of the landscape figure shown on the page
const VIEW = { left: 320, top: 180, width: 640, height: 540 }
// Backing pixels per drawing unit, for sharp edges on high density screens
const SCALE = 2

const canvas = findElement('#figure', HTMLCanvasElement)
const playButton = findElement('#play', HTMLButtonElement)
const surroundButton = findElement('#surround', HTMLButtonElement)
const resetButton = findElement('#reset', HTMLButtonElement)

canvas.width = VIEW.width * SCALE
canvas.height = VIEW.height * SCALE
const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Canvas 2D is not available')
ctx.setTransform(SCALE, 0, 0, SCALE, -VIEW.left * SCALE, -VIEW.top * SCALE)

let hidden = false
// Fade progress of the surrounding circles, from 0 to 1. It follows the switch above.
let surround = 1

const player = createPlayer({
  onFrame: (seconds, elapsed) => {
    const step = elapsed / FADE_SECONDS
    surround = Math.min(1, Math.max(0, surround + (hidden ? -step : step)))
    draw(ctx, seconds, { target: 1, surround: ease(surround), rails: 0 })
  },
  onPlayingChange: (playing) => {
    playButton.textContent = playing ? '止める' : '再生'
  },
})

function setHidden(next: boolean): void {
  hidden = next
  surroundButton.textContent = hidden ? 'まわりの丸を戻す' : 'まわりの丸を消す'
  surroundButton.dataset.on = String(hidden)
}

function applyMotionPreference(): void {
  player.stop()
  player.setRate(reducedMotion.matches ? SLOW_RATE : 1)
}

playButton.addEventListener('click', player.toggle)
surroundButton.addEventListener('click', () => setHidden(!hidden))
resetButton.addEventListener('click', () => {
  player.reset()
  setHidden(false)
})
reducedMotion.addEventListener('change', applyMotionPreference)
applyMotionPreference()
addShareButton(findElement('main > video', HTMLVideoElement))
void addLikeButton('swelling-circle')

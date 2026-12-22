import '../common/fonts'
import '../common/page.css'
import { findElement, reducedMotion } from '../common/dom'
import { addLikeButton } from '../common/like'
import { addShareButton } from '../common/share'
import { createPlayer } from '../common/player'
import { LAYOUTS } from '../common/theme'
import { ease } from '../common/timeline'
import { draw, FIGURES } from './scene'

const SPEEDS = [
  { label: 'ふつう', rate: 1 },
  { label: 'はやい', rate: 1.6 },
  { label: 'ゆっくり', rate: 0.5 },
]
const SLOW = 2
const FADE_SECONDS = 1.2
// Space above and below the band
const PADDING = 64
// Backing pixels per drawing unit, for sharp edges on high density screens
const SCALE = 2

const canvas = findElement('#figure', HTMLCanvasElement)
const playButton = findElement('#play', HTMLButtonElement)
const stripesButton = findElement('#stripes', HTMLButtonElement)
const linkButton = findElement('#link', HTMLButtonElement)
const speedButton = findElement('#speed', HTMLButtonElement)
const resetButton = findElement('#reset', HTMLButtonElement)

const figure = FIGURES.landscape
canvas.width = LAYOUTS.landscape.width * SCALE
canvas.height = (figure.height + PADDING * 2) * SCALE
const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Canvas 2D is not available')
ctx.setTransform(SCALE, 0, 0, SCALE, 0, (PADDING - figure.top) * SCALE)

const initialSpeed = () => (reducedMotion.matches ? SLOW : 0)
let hidden = false
let linked = false
let speed = initialSpeed()
// Fade progress of the two switches, from 0 to 1
let plain = 0
let link = 0

const approach = (value: number, on: boolean, elapsed: number) =>
  Math.min(1, Math.max(0, value + (on ? elapsed : -elapsed) / FADE_SECONDS))

const player = createPlayer({
  onFrame: (seconds, elapsed) => {
    plain = approach(plain, hidden, elapsed)
    link = approach(link, linked, elapsed)
    draw(ctx, seconds, { stripes: 1 - ease(plain), link: ease(link), opacity: 1 })
  },
  onPlayingChange: (playing) => {
    playButton.textContent = playing ? '止める' : '再生'
  },
})

function update(): void {
  stripesButton.textContent = hidden ? 'しまを戻す' : 'しまを消す'
  stripesButton.dataset.on = String(hidden)
  linkButton.textContent = linked ? '線を消す' : '2つを線でつなぐ'
  linkButton.dataset.on = String(linked)
  speedButton.textContent = `速さを変える（${SPEEDS[speed].label}）`
  player.setRate(SPEEDS[speed].rate)
}

playButton.addEventListener('click', player.toggle)
stripesButton.addEventListener('click', () => {
  hidden = !hidden
  update()
})
linkButton.addEventListener('click', () => {
  linked = !linked
  update()
})
speedButton.addEventListener('click', () => {
  speed = (speed + 1) % SPEEDS.length
  update()
})
resetButton.addEventListener('click', () => {
  hidden = false
  linked = false
  speed = initialSpeed()
  // The switches still fade back, so that the brightness never changes at once
  player.reset()
  update()
})
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) player.stop()
})
update()
addShareButton(findElement('main > video', HTMLVideoElement))
void addLikeButton('walking-squares')

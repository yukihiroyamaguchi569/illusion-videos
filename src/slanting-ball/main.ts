import '../common/fonts'
import '../common/page.css'
import { findElement, reducedMotion } from '../common/dom'
import { addLikeButton } from '../common/like'
import { addShareButton } from '../common/share'
import { createPlayer } from '../common/player'
import { ease } from '../common/timeline'
import { draw, FIGURES } from './scene'

const FADE_SECONDS = 1.2
// The page opens with the ball on its way down, not with an empty panel
const START = 1.2

const canvas = findElement('#figure', HTMLCanvasElement)
const playButton = findElement('#play', HTMLButtonElement)
const flowButton = findElement('#flow', HTMLButtonElement)
const lineButton = findElement('#line', HTMLButtonElement)
const resetButton = findElement('#reset', HTMLButtonElement)

// The vertical figure keeps the ball far from the point to look at, on a phone too
const [x, y, width, height] = FIGURES.vertical.panel
canvas.width = width
canvas.height = height
const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Canvas 2D is not available')
ctx.translate(-x, -y)

const INITIAL = { still: false, traced: false }
let switches = INITIAL
// What is on the screen now. It follows the switches above with soft fades, from 0 to 1.
let speed = 1
let line = 0
let flow = 0
let previous = 0

const approach = (value: number, on: boolean, elapsed: number) =>
  Math.min(1, Math.max(0, value + (on ? elapsed : -elapsed) / FADE_SECONDS))

const player = createPlayer({
  onFrame: (seconds, elapsed) => {
    speed = approach(speed, !switches.still, elapsed)
    line = approach(line, switches.traced, elapsed)
    flow += Math.max(0, seconds - previous) * ease(speed)
    previous = seconds
    draw(ctx, seconds + START, { flow, line: ease(line), opacity: 1 }, 'vertical')
  },
  onPlayingChange: (playing) => {
    playButton.textContent = playing ? '止める' : '再生'
  },
})

function change(next: typeof INITIAL): void {
  switches = next
  flowButton.textContent = next.still ? '模様の流れを動かす' : '模様の流れを止める'
  flowButton.dataset.on = String(next.still)
  lineButton.textContent = next.traced ? 'まっすぐな線を消す' : 'まっすぐな線を出す'
  lineButton.dataset.on = String(next.traced)
}

function applyMotionPreference(): void {
  player.stop()
  player.setRate(reducedMotion.matches ? 0.5 : 1)
}

playButton.addEventListener('click', player.toggle)
flowButton.addEventListener('click', () => change({ ...switches, still: !switches.still }))
lineButton.addEventListener('click', () => change({ ...switches, traced: !switches.traced }))
resetButton.addEventListener('click', () => {
  player.reset()
  change(INITIAL)
})
reducedMotion.addEventListener('change', applyMotionPreference)
applyMotionPreference()
change(INITIAL)
addShareButton(findElement('main > video', HTMLVideoElement))
void addLikeButton('slanting-ball')

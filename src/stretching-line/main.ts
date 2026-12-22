import '../common/fonts'
import '../common/page.css'
import { findElement, reducedMotion } from '../common/dom'
import { addLikeButton } from '../common/like'
import { addShareButton } from '../common/share'
import { createPlayer } from '../common/player'
import { LAYOUTS } from '../common/theme'
import { ease } from '../common/timeline'
import { finReach, HOLD } from './motion'
import { draw, FIGURES, VIEW_HEIGHT } from './scene'

const FADE_SECONDS = 1.2
// Just before the first switch, so that something moves soon after the play button is pressed
const START = HOLD - 0.4
// Backing pixels per drawing unit, for sharp edges on high density screens
const SCALE = 2

const canvas = findElement('#figure', HTMLCanvasElement)
const playButton = findElement('#play', HTMLButtonElement)
const finsButton = findElement('#fins', HTMLButtonElement)
const rulerButton = findElement('#ruler', HTMLButtonElement)
const resetButton = findElement('#reset', HTMLButtonElement)

canvas.width = LAYOUTS.landscape.width * SCALE
canvas.height = VIEW_HEIGHT * SCALE
const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Canvas 2D is not available')
ctx.setTransform(SCALE, 0, 0, SCALE, 0, (VIEW_HEIGHT / 2 - FIGURES.landscape.y) * SCALE)

const INITIAL = { bare: false, measured: false }
let switches = INITIAL
// What is on the screen now. It follows the switches above with soft fades, from 0 to 1.
let fins = 1
let ruler = 0

const approach = (value: number, on: boolean, elapsed: number) =>
  Math.min(1, Math.max(0, value + (on ? elapsed : -elapsed) / FADE_SECONDS))

const player = createPlayer({
  onFrame: (seconds, elapsed) => {
    fins = approach(fins, !switches.bare, elapsed)
    ruler = approach(ruler, switches.measured, elapsed)
    draw(ctx, finReach(START + seconds), { lines: 1, fins: ease(fins), ruler: ease(ruler) })
  },
  onPlayingChange: (playing) => {
    playButton.textContent = playing ? '止める' : '再生'
  },
})

function change(next: Partial<typeof INITIAL>): void {
  switches = { ...switches, ...next }
  finsButton.textContent = switches.bare ? '矢羽根を戻す' : '矢羽根を消す'
  finsButton.dataset.on = String(switches.bare)
  rulerButton.textContent = switches.measured ? 'ものさしを外す' : 'ものさしを当てる'
  rulerButton.dataset.on = String(switches.measured)
}

const applyMotionPreference = () => {
  player.stop()
  player.setRate(reducedMotion.matches ? 0.5 : 1)
}

playButton.addEventListener('click', player.toggle)
finsButton.addEventListener('click', () => change({ bare: !switches.bare }))
rulerButton.addEventListener('click', () => change({ measured: !switches.measured }))
resetButton.addEventListener('click', () => {
  player.reset()
  change(INITIAL)
})
reducedMotion.addEventListener('change', applyMotionPreference)
applyMotionPreference()
change(INITIAL)
addShareButton(findElement('main > video', HTMLVideoElement))
void addLikeButton('stretching-line')

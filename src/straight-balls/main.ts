import '../common/fonts'
import '../common/page.css'
import { findElement, reducedMotion } from '../common/dom'
import { addLikeButton } from '../common/like'
import { addShareButton } from '../common/share'
import { createPlayer } from '../common/player'
import { ease } from '../common/timeline'
import { COUNTS, draw, FIGURES, pathAlpha } from './scene'

const SLOW_RATE = 0.5
const FADE_SECONDS = 1.2
// Part of the landscape figure shown on the page. Its lower edge is the lower edge of the video frame.
const VIEW = { width: 720, height: 576 }
// Backing pixels per drawing unit, for sharp edges on high density screens
const SCALE = 2

const canvas = findElement('#figure', HTMLCanvasElement)
const playButton = findElement('#play', HTMLButtonElement)
const soloButton = findElement('#solo', HTMLButtonElement)
const pathsButton = findElement('#paths', HTMLButtonElement)
const countButton = findElement('#count', HTMLButtonElement)
const resetButton = findElement('#reset', HTMLButtonElement)

const { x, y } = FIGURES.landscape
canvas.width = VIEW.width * SCALE
canvas.height = VIEW.height * SCALE
const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Canvas 2D is not available')
ctx.setTransform(SCALE, 0, 0, SCALE, (VIEW.width / 2 - x) * SCALE, (VIEW.height / 2 - y) * SCALE)

const INITIAL = { alone: false, traced: false, choice: 0 }
let switches = INITIAL
// What is on the screen now. It follows the switches above with soft fades, from 0 to 1.
let others = 1
let paths = 0
let shown = 1
let count = COUNTS[INITIAL.choice]

const approach = (value: number, on: boolean, elapsed: number) =>
  Math.min(1, Math.max(0, value + (on ? elapsed : -elapsed) / FADE_SECONDS))

const player = createPlayer({
  onFrame: (seconds, elapsed) => {
    const { alone, traced, choice } = switches
    others = approach(others, !alone, elapsed)
    paths = approach(paths, traced, elapsed)
    // A new number of spheres takes over while everything is faded out
    shown = approach(shown, count === COUNTS[choice], elapsed)
    if (shown === 0) count = COUNTS[choice]
    const sphere = (index: number) => ease(shown) * (index === 0 ? 1 : ease(others))
    const path = (index: number) => ease(paths) * pathAlpha(sphere(index), ease(shown))
    draw(ctx, seconds, { count, dish: 1, sphere, path })
  },
  onPlayingChange: (playing) => {
    playButton.textContent = playing ? '止める' : '再生'
  },
})

function change(next: Partial<typeof INITIAL>): void {
  switches = { ...switches, ...next }
  const { alone, traced, choice } = switches
  soloButton.textContent = alone ? 'ほかの球を戻す' : '1つだけ残す'
  soloButton.dataset.on = String(alone)
  pathsButton.textContent = traced ? '通り道を消す' : '通り道を出す'
  pathsButton.dataset.on = String(traced)
  countButton.textContent = `球の数を変える（${COUNTS[choice]}個）`
}

function applyMotionPreference(): void {
  player.stop()
  player.setRate(reducedMotion.matches ? SLOW_RATE : 1)
}

playButton.addEventListener('click', player.toggle)
soloButton.addEventListener('click', () => change({ alone: !switches.alone }))
pathsButton.addEventListener('click', () => change({ traced: !switches.traced }))
countButton.addEventListener('click', () => change({ choice: (switches.choice + 1) % COUNTS.length }))
resetButton.addEventListener('click', () => {
  player.reset()
  change(INITIAL)
})
reducedMotion.addEventListener('change', applyMotionPreference)
applyMotionPreference()
change(INITIAL)
addShareButton(findElement('main > video', HTMLVideoElement))
void addLikeButton('straight-balls')

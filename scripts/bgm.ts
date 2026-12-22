// Usage: npm run bgm -- <name> [vertical]
// Puts the music in src/bgm/<name>.ts into public/videos/<name>.mp4 or <name>-vertical.mp4.
// The picture is copied as it is. Music that is already in the video is replaced.
import { spawnSync } from 'node:child_process'
import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { piece as climbingStripes } from '../src/bgm/climbing-stripes.ts'
import { piece as frozenColors } from '../src/bgm/frozen-colors.ts'
import { piece as slantingBall } from '../src/bgm/slanting-ball.ts'
import { piece as straightBalls } from '../src/bgm/straight-balls.ts'
import { piece as stretchingLine } from '../src/bgm/stretching-line.ts'
import { piece as swellingCircle } from '../src/bgm/swelling-circle.ts'
import { render, SAMPLE_RATE, toPcm } from '../src/bgm/synth.ts'
import { piece as vanishingDots } from '../src/bgm/vanishing-dots.ts'
import { piece as walkingSquares } from '../src/bgm/walking-squares.ts'

const FFMPEG = '/opt/homebrew/bin/ffmpeg'
const TARGET_LUFS = -18
// Low enough that no piece clips before its loudness is known
const QUIET_GAIN = 0.1

const PIECES = new Map([
  ['walking-squares', walkingSquares],
  ['straight-balls', straightBalls],
  ['vanishing-dots', vanishingDots],
  ['frozen-colors', frozenColors],
  ['slanting-ball', slantingBall],
  ['swelling-circle', swellingCircle],
  ['stretching-line', stretchingLine],
  ['climbing-stripes', climbingStripes],
])

function ffmpeg(args: string[]): string {
  const { status, stderr, error } = spawnSync(FFMPEG, ['-hide_banner', '-nostdin', ...args], { encoding: 'utf8' })
  if (error) throw error
  if (status !== 0) throw new Error(stderr)
  return stderr
}

const [name, orientation = 'landscape'] = process.argv.slice(2)
const piece = PIECES.get(name)
if (!piece || (orientation !== 'landscape' && orientation !== 'vertical')) {
  throw new Error('Usage: npm run bgm -- <name> [vertical]')
}

const fileName = orientation === 'vertical' ? `${name}-vertical` : name
const samples = `.render/${fileName}.pcm`
const partial = `.render/${fileName}-bgm.mp4`
const video = `public/videos/${fileName}.mp4`
const audio = ['-f', 's16le', '-ar', String(SAMPLE_RATE), '-ac', '2', '-i', samples]
mkdirSync('.render', { recursive: true })

const stereo = render(piece)
writeFileSync(samples, toPcm(stereo, QUIET_GAIN))
const summary = ffmpeg([...audio, '-af', 'ebur128', '-f', 'null', '-']).split('Summary:')[1] ?? ''
const lufs = Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1])
if (!Number.isFinite(lufs)) throw new Error('Could not measure the loudness')
writeFileSync(samples, toPcm(stereo, QUIET_GAIN * 10 ** ((TARGET_LUFS - lufs) / 20)))

const streams = ['-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k']
ffmpeg(['-y', '-i', video, ...audio, ...streams, '-movflags', '+faststart', partial])
renameSync(partial, video)
console.log(video)

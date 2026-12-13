// Usage: npm run render -- <name> [vertical]
// Draws src/<name>/scene.ts frame by frame and writes public/videos/<name>.mp4 or <name>-vertical.mp4
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, renameSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { FPS } from '../src/common/theme.ts'

const FFMPEG = '/opt/homebrew/bin/ffmpeg'

const [name, orientation = 'landscape'] = process.argv.slice(2)
if (!name || (orientation !== 'landscape' && orientation !== 'vertical')) {
  throw new Error('Usage: npm run render -- <name> [vertical]')
}

const fileName = orientation === 'vertical' ? `${name}-vertical.mp4` : `${name}.mp4`
const partial = `.render/${fileName}`
const output = `public/videos/${fileName}`
mkdirSync('.render', { recursive: true })
mkdirSync('public/videos', { recursive: true })

// No reload on file changes: it would break off a render in progress
const serverOptions = { host: '127.0.0.1', port: 0, hmr: false, watch: null }
const server = await createServer({ server: serverOptions, logLevel: 'error' })
const browser = await chromium.launch()
try {
  await server.listen()
  const origin = server.resolvedUrls?.local[0]
  if (!origin) throw new Error('The dev server did not start')
  const page = await browser.newPage()
  await page.goto(`${origin}render.html`)
  await page.waitForFunction(() => 'prepareFilm' in window)
  const frameCount = await page.evaluate(([film, side]) => window.prepareFilm(film, side), [name, orientation] as const)

  const input = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(FPS), '-i', '-']
  // PNG is RGB. Convert and tag as BT.709 so that players show the same colors.
  const tags = 'setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709'
  const color = ['-vf', `scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,${tags}`]
  const codec = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-movflags', '+faststart']
  // One keyframe at the start only. Another one would slightly change the shades of a still picture.
  const keyframes = ['-g', String(frameCount + 1), '-sc_threshold', '0']
  const ffmpeg = spawn(FFMPEG, [...input, ...color, ...codec, ...keyframes, partial], {
    stdio: ['pipe', 'inherit', 'inherit'],
  })
  const closed = once(ffmpeg, 'close')

  for (let index = 0; index < frameCount; index += 1) {
    const dataUrl = await page.evaluate((i) => window.renderFrame(i), index)
    const png = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64')
    if (!ffmpeg.stdin.write(png)) await once(ffmpeg.stdin, 'drain')
  }
  ffmpeg.stdin.end()
  const [code] = await closed
  if (code !== 0) throw new Error(`ffmpeg exited with ${code}`)
  renameSync(partial, output)
  console.log(`${output} (${frameCount} frames)`)
} finally {
  await browser.close()
  await server.close()
}

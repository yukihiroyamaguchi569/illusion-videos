// Usage: npm run ogp
// Draws the link previews of the site and of each piece, and the tab icon (src/ogp/card.ts), into public/ogp/
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

mkdirSync('public/ogp', { recursive: true })

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
})
const browser = await chromium.launch()
try {
  await server.listen()
  const origin = server.resolvedUrls?.local[0]
  if (!origin) throw new Error('The dev server did not start')
  const page = await browser.newPage()
  await page.goto(`${origin}render.html`)
  await page.waitForFunction(() => 'renderCards' in window)
  const images = await page.evaluate(() => window.renderCards())
  for (const [name, dataUrl] of Object.entries(images)) {
    const output = `public/ogp/${name}.png`
    writeFileSync(output, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'))
    console.log(output)
  }
} finally {
  await browser.close()
  await server.close()
}

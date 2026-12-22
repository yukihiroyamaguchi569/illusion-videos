import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { build } from 'vite'
import { PIECES } from './card'

// Where the site is published. Link previews need absolute addresses.
const SITE = 'https://yukihiroyamaguchi569.github.io/illusion-videos/'
const PAGES = [
  { html: 'index.html', image: 'site', url: SITE },
  ...Object.keys(PIECES).map((name) => ({ html: `${name}/index.html`, image: name, url: `${SITE}${name}/` })),
]

let out = ''
beforeAll(async () => {
  out = mkdtempSync(join(tmpdir(), 'meta-'))
  await build({ logLevel: 'error', build: { outDir: out, emptyOutDir: true } })
}, 60_000)
afterAll(() => rmSync(out, { recursive: true, force: true }))

const content = (html: string, key: string) =>
  new RegExp(`<meta\\s+(?:property|name)="${key}"\\s+content="([^"]*)"`).exec(html)?.[1]

test.each(PAGES)('the built $html keeps its link preview and tab icon', ({ html, image, url }) => {
  const page = readFileSync(join(out, html), 'utf8')
  const title = /<title>([^<]+)<\/title>/.exec(page)?.[1]

  expect(content(page, 'og:title')).toBe(title)
  expect(content(page, 'og:description')?.length).toBeGreaterThan(0)
  expect(content(page, 'og:type')).toBe('website')
  expect(content(page, 'og:url')).toBe(url)
  expect(content(page, 'og:image')).toBe(`${SITE}ogp/${image}.png`)
  expect(content(page, 'twitter:card')).toBe('summary_large_image')
  // The image is published at that address: the build copies it to the same place under the site
  expect(existsSync(join(out, 'ogp', `${image}.png`))).toBe(true)
  // The icon link is relative after the build, so it works under the site's folder
  const icon = /<link rel="icon" type="image\/png" href="([^"]+)"/.exec(page)?.[1] ?? ''
  expect(new URL(icon, url).href).toBe(`${SITE}ogp/icon.png`)
  expect(existsSync(join(out, 'ogp', 'icon.png'))).toBe(true)
})

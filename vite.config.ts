import { globSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    // Every <name>/index.html is a playback page. render.html is for the render script only.
    rolldownOptions: {
      input: globSync('*/index.html', { exclude: ['dist', 'node_modules'] }),
    },
  },
})

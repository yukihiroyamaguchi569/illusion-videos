import { globSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    // The entry page, and every <name>/index.html as a playback page. render.html is for the render script only.
    rolldownOptions: {
      input: globSync(['index.html', '*/index.html'], { exclude: ['dist', 'node_modules'] }),
    },
  },
})

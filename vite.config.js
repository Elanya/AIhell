import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Two pages: the DM's app (index.html) and the standalone voting page (poll.html).
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        poll: fileURLToPath(new URL('./poll.html', import.meta.url)),
      },
    },
  },
})
